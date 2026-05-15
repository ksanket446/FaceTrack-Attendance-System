package com.facetrack.attendance;

import com.facetrack.attendance.dto.FaceAttendanceRequest;
import com.facetrack.attendance.dto.FaceVerifyResponse;
import com.facetrack.attendance.dto.QrAttendanceRequest;
import com.facetrack.session.AttendanceSession;
import com.facetrack.session.AttendanceSessionRepository;
import com.facetrack.student.StudentProfile;
import com.facetrack.student.StudentProfileRepository;
import com.facetrack.websocket.AttendanceEvent;
import com.facetrack.websocket.WebSocketService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.nio.ByteBuffer;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRecordRepository recordRepository;
    private final AttendanceSessionRepository sessionRepository;
    private final StudentProfileRepository profileRepository;
    private final CorrectionRequestRepository correctionRequestRepository;
    private final WebSocketService webSocketService;

    @Value("${ai.service.url:http://localhost:8000}")
    private String aiServiceUrl;

    @Transactional
    public void markAttendanceByFace(FaceAttendanceRequest request, String email) {
        StudentProfile profile = getProfileByEmail(email);
        AttendanceSession session = getActiveSession(request.getSessionId());

        checkAlreadyMarked(profile.getId(), session.getId());

        boolean matched = verifyFaceWithAI(profile.getFaceEncoding(), request.getCapturedImageBase64());
        if (!matched) {
            throw new RuntimeException("Face verification failed.");
        }

        saveRecordAndBroadcast(profile, session, AttendanceMethod.FACE);
    }

    @Transactional
    public void markAttendanceByQr(QrAttendanceRequest request, String email) {
        StudentProfile profile = getProfileByEmail(email);
        AttendanceSession session = getActiveSession(request.getSessionId());

        if (!session.getQrCode().equals(request.getQrCode())) {
            throw new RuntimeException("Invalid QR Code.");
        }

        checkAlreadyMarked(profile.getId(), session.getId());

        saveRecordAndBroadcast(profile, session, AttendanceMethod.QR);
    }

    @Transactional
    public void markAttendanceManual(com.facetrack.attendance.dto.ManualAttendanceRequest request) {
        StudentProfile profile = profileRepository.findByRollNumber(request.getRollNumber())
                .orElseThrow(() -> new RuntimeException("Student not found with roll number: " + request.getRollNumber()));
        AttendanceSession session = getActiveSession(request.getSessionId());

        checkAlreadyMarked(profile.getId(), session.getId());

        saveRecordAndBroadcast(profile, session, AttendanceMethod.MANUAL);
    }

    @Transactional
    public void identifyAndMarkKiosk(Long sessionId, String imageBase64) {
        System.out.println("[KIOSK] identifyAndMarkKiosk called for sessionId: " + sessionId);
        AttendanceSession session = getActiveSession(sessionId);
        Long deptId = session.getSubject().getDepartment().getId();
        System.out.println("[KIOSK] Session Subject Department ID: " + deptId);
        
        java.util.List<StudentProfile> students = profileRepository.findByDepartmentId(deptId);
        System.out.println("[KIOSK] Found " + students.size() + " students for department " + deptId);
        
        for (StudentProfile student : students) {
            if (student.getFaceEncoding() == null) {
                // System.out.println("[KIOSK] Student " + student.getRollNumber() + " has no face encoding, skipping...");
                continue;
            }
            
            try {
                if (verifyFaceWithAI(student.getFaceEncoding(), imageBase64)) {
                    System.out.println("[KIOSK] Match found for student: " + student.getRollNumber());
                    // Check if already marked to avoid redundant broadcasts
                    if (recordRepository.findByStudentIdAndSessionId(student.getId(), session.getId()).isEmpty()) {
                        saveRecordAndBroadcast(student, session, AttendanceMethod.FACE);
                    }
                    return; // Exit on first match
                }
            } catch (Exception e) {
                // Log and continue to next student
                System.err.println("[KIOSK] Verification failed for student " + student.getRollNumber() + ": " + e.getMessage());
            }
        }
        
        // If we reach here, no match was found
        System.out.println("[KIOSK] No match found. Broadcasting UNKNOWN face to sessionId: " + sessionId);
        webSocketService.broadcastUnknownFace(sessionId, imageBase64);
    }

    public void markAttendanceAfterLabeling(Long studentId, Long sessionId) {
        StudentProfile profile = profileRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));
        AttendanceSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));
        
        // Check if already marked
        if (recordRepository.findByStudentIdAndSessionId(studentId, sessionId).isEmpty()) {
            saveRecordAndBroadcast(profile, session, AttendanceMethod.FACE);
        }
    }

    public void saveRecordAndBroadcast(StudentProfile profile, AttendanceSession session, AttendanceMethod method) {
        AttendanceRecord record = AttendanceRecord.builder()
                .student(profile)
                .session(session)
                .status(AttendanceStatus.PRESENT)
                .markedAt(LocalDateTime.now())
                .method(method)
                .build();

        recordRepository.save(record);

        AttendanceEvent event = AttendanceEvent.builder()
                .studentName(profile.getUser().getName())
                .rollNo(profile.getRollNumber())
                .subject(session.getSubject().getName())
                .time(record.getMarkedAt())
                .method(method.name())
                .status("PRESENT")
                .build();

        webSocketService.broadcastAttendance(session.getId(), event);
    }

    @Transactional
    public void raiseCorrectionRequest(Long sessionId, String email, String reason) {
        StudentProfile profile = getProfileByEmail(email);
        AttendanceSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));
        
        CorrectionRequest request = CorrectionRequest.builder()
                .student(profile)
                .session(session)
                .reason(reason)
                .status(CorrectionRequest.RequestStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .build();
        
        correctionRequestRepository.save(request);
    }

    public List<CorrectionRequest> getCorrectionRequests(Long sessionId) {
        return correctionRequestRepository.findBySessionId(sessionId);
    }

    @Transactional
    public void resolveCorrectionRequest(Long requestId, boolean approve) {
        CorrectionRequest request = correctionRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Request not found"));
        
        if (approve) {
            request.setStatus(CorrectionRequest.RequestStatus.APPROVED);
            // Mark attendance if approved
            markAttendanceManual(new com.facetrack.attendance.dto.ManualAttendanceRequest() {{
                setSessionId(request.getSession().getId());
                setRollNumber(request.getStudent().getRollNumber());
            }});
        } else {
            request.setStatus(CorrectionRequest.RequestStatus.REJECTED);
        }
        correctionRequestRepository.save(request);
    }

    private StudentProfile getProfileByEmail(String email) {
        return profileRepository.findAll().stream()
                .filter(p -> p.getUser().getEmail().equals(email))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Student profile not found"));
    }

    private AttendanceSession getActiveSession(Long sessionId) {
        AttendanceSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));
        if (!session.isActive()) {
            throw new RuntimeException("Session is not active");
        }
        return session;
    }

    private void checkAlreadyMarked(Long studentId, Long sessionId) {
        if (recordRepository.findByStudentIdAndSessionId(studentId, sessionId).isPresent()) {
            throw new RuntimeException("Attendance already marked for this session");
        }
    }

    private boolean verifyFaceWithAI(byte[] storedEncoding, String capturedImageBase64) {
        String cleanBase64 = stripBase64Prefix(capturedImageBase64);
        List<Float> encodingList = byteArrayToFloatList(storedEncoding);
        
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> body = new HashMap<>();
        body.put("stored_encoding", encodingList);
        body.put("captured_image_base64", cleanBase64);

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        try {
            FaceVerifyResponse response = restTemplate.postForObject(
                    aiServiceUrl + "/verify", request, FaceVerifyResponse.class);
            return response != null && response.isMatched();
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("AI verification failed: " + e.getMessage());
        }
    }

    private String stripBase64Prefix(String base64) {
        if (base64 != null && base64.contains(",")) {
            return base64.substring(base64.indexOf(",") + 1);
        }
        return base64;
    }

    private List<Float> byteArrayToFloatList(byte[] bytes) {
        ByteBuffer buffer = ByteBuffer.wrap(bytes);
        List<Float> floatList = new ArrayList<>();
        while (buffer.hasRemaining()) {
            floatList.add(buffer.getFloat());
        }
        return floatList;
    }
}
