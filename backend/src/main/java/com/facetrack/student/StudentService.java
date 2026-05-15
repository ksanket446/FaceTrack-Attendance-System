package com.facetrack.student;

import com.facetrack.student.dto.FaceEncodingResponse;
import com.facetrack.student.dto.StudentRegisterRequest;
import com.facetrack.subject.Department;
import com.facetrack.subject.DepartmentRepository;
import com.facetrack.user.Role;
import com.facetrack.user.User;
import com.facetrack.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.nio.ByteBuffer;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class StudentService {

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${ai.service.url:http://localhost:8000}")
    private String aiServiceUrl;

    @Transactional
    public StudentProfile registerStudent(StudentRegisterRequest request) {
        // Keeping for backward compatibility or refactoring later
        return createStudentWithFace(request);
    }

    @Transactional
    public StudentProfile createStudentWithoutFace(StudentRegisterRequest request) {
        return createStudentInternal(request, null);
    }

    @Transactional
    public StudentProfile createStudentWithFace(StudentRegisterRequest request) {
        byte[] encodingBytes = null;
        if (request.getFaceImageBase64() != null && !request.getFaceImageBase64().isEmpty()) {
            List<Float> encodingList = getFaceEncodingFromAI(request.getFaceImageBase64());
            encodingBytes = floatListToByteArray(encodingList);
        }
        return createStudentInternal(request, encodingBytes);
    }

    private StudentProfile createStudentInternal(StudentRegisterRequest request, byte[] faceEncoding) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new RuntimeException("Email already in use");
        }
        if (studentProfileRepository.findByRollNumber(request.getRollNumber()).isPresent()) {
            throw new RuntimeException("Roll number already in use");
        }

        com.facetrack.subject.Department dept = departmentRepository.findById(request.getDepartmentId())
                .orElseGet(() -> departmentRepository.findAll().stream().findFirst()
                        .orElseThrow(() -> new RuntimeException("No departments available in the system")));

        com.facetrack.user.User user = com.facetrack.user.User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(com.facetrack.user.Role.STUDENT)
                .phone(request.getPhone())
                .build();
        userRepository.save(user);

        StudentProfile profile = StudentProfile.builder()
                .user(user)
                .rollNumber(request.getRollNumber())
                .department(dept)
                .faceEncoding(faceEncoding)
                .build();

        return studentProfileRepository.save(profile);
    }

    @Transactional
    public void assignFaceToStudent(Long studentId, String imageBase64) {
        StudentProfile profile = studentProfileRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));
        
        List<Float> encodingList = getFaceEncodingFromAI(imageBase64);
        byte[] encodingBytes = floatListToByteArray(encodingList);
        
        profile.setFaceEncoding(encodingBytes);
        studentProfileRepository.save(profile);
    }

    public java.util.List<StudentProfile> getAllStudents() {
        return studentProfileRepository.findAll();
    }

    public java.util.List<StudentProfile> getStudentsByDepartment(Long deptId) {
        return studentProfileRepository.findByDepartmentId(deptId);
    }

    private List<Float> getFaceEncodingFromAI(String base64Image) {
        String cleanBase64 = stripBase64Prefix(base64Image);
        
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, String> body = new HashMap<>();
        body.put("image_base64", cleanBase64);

        HttpEntity<Map<String, String>> request = new HttpEntity<>(body, headers);
        try {
            FaceEncodingResponse response = restTemplate.postForObject(
                    aiServiceUrl + "/encode", request, FaceEncodingResponse.class);
            if (response == null || response.getEncoding() == null) {
                throw new RuntimeException("Failed to get encoding from AI service");
            }
            return response.getEncoding();
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("AI Service Error: " + e.getMessage());
        }
    }

    private String stripBase64Prefix(String base64) {
        if (base64 != null && base64.contains(",")) {
            return base64.substring(base64.indexOf(",") + 1);
        }
        return base64;
    }

    private byte[] floatListToByteArray(List<Float> floatList) {
        ByteBuffer buffer = ByteBuffer.allocate(floatList.size() * 4);
        for (Float f : floatList) {
            buffer.putFloat(f != null ? f : 0.0f);
        }
        return buffer.array();
    }
}
