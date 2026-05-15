package com.facetrack.attendance;

import com.facetrack.attendance.dto.FaceAttendanceRequest;
import com.facetrack.attendance.dto.QrAttendanceRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;

    @PostMapping("/mark/face")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> markAttendanceFace(
            @Valid @RequestBody FaceAttendanceRequest request,
            Authentication authentication) {
        attendanceService.markAttendanceByFace(request, authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Attendance marked successfully via Face"));
    }

    @PostMapping("/mark/qr")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> markAttendanceQr(
            @Valid @RequestBody QrAttendanceRequest request,
            Authentication authentication) {
        attendanceService.markAttendanceByQr(request, authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Attendance marked successfully via QR"));
    }

    @PostMapping("/kiosk/identify")
    public ResponseEntity<?> markAttendanceKiosk(@RequestBody Map<String, String> request) {
        System.out.println("[CONTROLLER] markAttendanceKiosk hit for sessionId: " + request.get("sessionId"));
        Long sessionId = Long.parseLong(request.get("sessionId"));
        String imageBase64 = request.get("imageBase64");
        attendanceService.identifyAndMarkKiosk(sessionId, imageBase64);
        return ResponseEntity.ok(Map.of("message", "Identification processed"));
    }

    @PostMapping("/mark/manual")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER')")
    public ResponseEntity<?> markAttendanceManual(
            @Valid @RequestBody com.facetrack.attendance.dto.ManualAttendanceRequest request) {
        attendanceService.markAttendanceManual(request);
        return ResponseEntity.ok(Map.of("message", "Attendance marked successfully manually"));
    }

    @PostMapping("/raise-concern")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> raiseConcern(@RequestBody Map<String, String> request, Authentication auth) {
        Long sessionId = Long.parseLong(request.get("sessionId"));
        String reason = request.get("reason");
        attendanceService.raiseCorrectionRequest(sessionId, auth.getName(), reason);
        return ResponseEntity.ok(Map.of("message", "Correction request submitted successfully"));
    }

    @GetMapping("/concerns/{sessionId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER')")
    public ResponseEntity<?> getConcerns(@PathVariable Long sessionId) {
        return ResponseEntity.ok(attendanceService.getCorrectionRequests(sessionId));
    }

    @PostMapping("/concerns/{requestId}/resolve")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER')")
    public ResponseEntity<?> resolveConcern(@PathVariable Long requestId, @RequestBody Map<String, String> request) {
        boolean approve = Boolean.parseBoolean(request.get("approve"));
        attendanceService.resolveCorrectionRequest(requestId, approve);
        return ResponseEntity.ok(Map.of("message", "Request resolved successfully"));
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleException(Exception e) {
        e.printStackTrace();
        return ResponseEntity.status(500).body(Map.of("message", e.getMessage() != null ? e.getMessage() : e.getClass().getName()));
    }
}
