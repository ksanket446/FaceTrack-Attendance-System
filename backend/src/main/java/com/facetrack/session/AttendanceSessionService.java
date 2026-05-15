package com.facetrack.session;

import com.facetrack.session.dto.SessionResponse;
import com.facetrack.session.dto.StartSessionRequest;
import com.facetrack.subject.Subject;
import com.facetrack.subject.SubjectRepository;
import com.facetrack.user.User;
import com.facetrack.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceSessionService {

    private final AttendanceSessionRepository sessionRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final com.facetrack.student.StudentProfileRepository studentProfileRepository;
    private final com.facetrack.websocket.WebSocketService webSocketService;

    @Transactional
    public SessionResponse startSession(StartSessionRequest request, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Subject subject = subjectRepository.findById(request.getSubjectId())
                .orElseThrow(() -> new RuntimeException("Subject not found"));

        // Close any active sessions for this subject
        List<AttendanceSession> activeSessions = sessionRepository.findBySubjectIdAndIsActiveTrue(subject.getId());
        for (AttendanceSession s : activeSessions) {
            s.setActive(false);
            s.setEndTime(LocalDateTime.now());
            sessionRepository.save(s);
        }

        AttendanceSession newSession = AttendanceSession.builder()
                .subject(subject)
                .startedBy(user)
                .startTime(LocalDateTime.now())
                .qrCode(UUID.randomUUID().toString()) // Random QR token
                .isActive(true)
                .build();

        sessionRepository.save(newSession);
        return mapToResponse(newSession);
    }

    @Transactional
    public SessionResponse stopSession(Long sessionId) {
        AttendanceSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));
        
        session.setActive(false);
        session.setEndTime(LocalDateTime.now());
        sessionRepository.save(session);
        return mapToResponse(session);
    }

    public List<SessionResponse> getActiveSessions(Long subjectId) {
        return sessionRepository.findBySubjectIdAndIsActiveTrue(subjectId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<SessionResponse> getAllActiveSessions() {
        return sessionRepository.findByIsActiveTrue()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public void joinSession(Long sessionId, String email) {
        AttendanceSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));
        
        com.facetrack.student.StudentProfile profile = studentProfileRepository.findAll().stream()
                .filter(p -> p.getUser().getEmail().equals(email))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Student profile not found"));

        com.facetrack.websocket.AttendanceEvent event = com.facetrack.websocket.AttendanceEvent.builder()
                .studentName(profile.getUser().getName())
                .rollNo(profile.getRollNumber())
                .subject(session.getSubject().getName())
                .time(java.time.LocalDateTime.now())
                .status("JOINED")
                .build();
        
        webSocketService.broadcastAttendance(session.getId(), event);
    }

    private SessionResponse mapToResponse(AttendanceSession session) {
        return SessionResponse.builder()
                .sessionId(session.getId())
                .subjectId(session.getSubject().getId())
                .subjectName(session.getSubject().getName())
                .startedBy(session.getStartedBy().getName())
                .startTime(session.getStartTime())
                .endTime(session.getEndTime())
                .qrCode(session.getQrCode())
                .isActive(session.isActive())
                .build();
    }
}
