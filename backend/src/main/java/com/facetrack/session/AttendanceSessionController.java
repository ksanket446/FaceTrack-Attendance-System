package com.facetrack.session;

import com.facetrack.session.dto.SessionResponse;
import com.facetrack.session.dto.StartSessionRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class AttendanceSessionController {

    private final AttendanceSessionService sessionService;

    @PostMapping("/start")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER')")
    public ResponseEntity<SessionResponse> startSession(
            @Valid @RequestBody StartSessionRequest request,
            Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(sessionService.startSession(request, email));
    }

    @PostMapping("/{sessionId}/stop")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER')")
    public ResponseEntity<SessionResponse> stopSession(@PathVariable Long sessionId) {
        return ResponseEntity.ok(sessionService.stopSession(sessionId));
    }

    @GetMapping("/active/{subjectId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT')")
    public ResponseEntity<List<SessionResponse>> getActiveSessionsBySubject(@PathVariable Long subjectId) {
        return ResponseEntity.ok(sessionService.getActiveSessions(subjectId));
    }

    @GetMapping("/active")
    // @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT')")
    public ResponseEntity<List<SessionResponse>> getAllActiveSessions() {
        return ResponseEntity.ok(sessionService.getAllActiveSessions());
    }

    @PostMapping("/{sessionId}/join")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> joinSession(@PathVariable Long sessionId, Authentication auth) {
        sessionService.joinSession(sessionId, auth.getName());
        return ResponseEntity.ok(Map.of("message", "Joined session successfully"));
    }
}
