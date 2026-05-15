package com.facetrack.student;

import com.facetrack.student.dto.StudentRegisterRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;
    private final com.facetrack.attendance.AttendanceService attendanceService;

    @org.springframework.web.bind.annotation.GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER')")
    public ResponseEntity<java.util.List<StudentProfile>> getAllStudents() {
        return ResponseEntity.ok(studentService.getAllStudents());
    }

    @PostMapping
    //@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER')")
    public ResponseEntity<?> createStudent(@Valid @RequestBody StudentRegisterRequest request) {
        StudentProfile profile = studentService.createStudentWithoutFace(request);
        return ResponseEntity.ok().body(Map.of("message", "Student created successfully", "id", profile.getId()));
    }

    @PostMapping("/{id}/assign-face")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER')")
    public ResponseEntity<?> assignFace(@org.springframework.web.bind.annotation.PathVariable Long id, @RequestBody Map<String, String> request) {
        String imageBase64 = request.get("imageBase64");
        studentService.assignFaceToStudent(id, imageBase64);
        
        // Optionally mark attendance if sessionId is provided
        if (request.containsKey("sessionId") && request.get("sessionId") != null) {
            Long sessionId = Long.parseLong(String.valueOf(request.get("sessionId")));
            attendanceService.markAttendanceAfterLabeling(id, sessionId);
        }
        
        return ResponseEntity.ok().body(Map.of("message", "Face assigned and attendance marked successfully"));
    }

    @org.springframework.web.bind.annotation.GetMapping("/department/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'TEACHER')")
    public ResponseEntity<java.util.List<StudentProfile>> getStudentsByDepartment(@org.springframework.web.bind.annotation.PathVariable Long id) {
        return ResponseEntity.ok(studentService.getStudentsByDepartment(id));
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(RuntimeException.class)
    public ResponseEntity<?> handleRuntimeException(RuntimeException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
    }
}
