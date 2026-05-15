package com.facetrack.subject;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/subjects")
@RequiredArgsConstructor
public class SubjectController {

    private final SubjectRepository subjectRepository;
    private final DepartmentRepository departmentRepository;

    @GetMapping
    public ResponseEntity<List<Subject>> getAllSubjects() {
        return ResponseEntity.ok(subjectRepository.findAll());
    }

    @PostMapping
    public ResponseEntity<?> createSubject(@RequestBody Map<String, String> request) {
        String name = request.get("name");
        if (name == null || name.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Subject name is required"));
        }

        Department defaultDept = departmentRepository.findById(1L)
                .orElseGet(() -> {
                    Department newDept = Department.builder().name("Computer Science").build();
                    return departmentRepository.save(newDept);
                });

        Subject subject = Subject.builder()
                .name(name)
                .department(defaultDept)
                .build();
        
        subjectRepository.save(subject);
        return ResponseEntity.ok(subject);
    }
}
