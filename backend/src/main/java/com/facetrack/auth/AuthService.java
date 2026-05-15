package com.facetrack.auth;

import com.facetrack.auth.dto.AuthResponse;
import com.facetrack.auth.dto.LoginRequest;
import com.facetrack.auth.dto.RegisterRequest;
import com.facetrack.security.CustomUserDetails;
import com.facetrack.security.JwtService;
import com.facetrack.user.User;
import com.facetrack.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final com.facetrack.student.StudentProfileRepository studentProfileRepository;
    private final com.facetrack.subject.DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    @org.springframework.transaction.annotation.Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new RuntimeException("Email already in use");
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .phone(request.getPhone())
                .build();

        userRepository.save(user);

        Long profileId = null;
        String rollNumber = null;

        if (request.getRole() == com.facetrack.user.Role.STUDENT) {
            com.facetrack.subject.Department dept = departmentRepository.findById(1L)
                    .orElseThrow(() -> new RuntimeException("Default department not found"));
            
            com.facetrack.student.StudentProfile profile = com.facetrack.student.StudentProfile.builder()
                    .user(user)
                    .rollNumber(request.getRollNumber())
                    .department(dept)
                    .build();
            studentProfileRepository.save(profile);
            profileId = profile.getId();
            rollNumber = profile.getRollNumber();
        }
        
        CustomUserDetails userDetails = new CustomUserDetails(user);
        String jwtToken = jwtService.generateToken(userDetails);
        
        return AuthResponse.builder()
                .token(jwtToken)
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .profileId(profileId)
                .rollNumber(rollNumber)
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        Long profileId = null;
        String rollNumber = null;

        if (user.getRole() == com.facetrack.user.Role.STUDENT) {
            com.facetrack.student.StudentProfile profile = studentProfileRepository.findAll().stream()
                    .filter(p -> p.getUser().getId().equals(user.getId()))
                    .findFirst()
                    .orElse(null);
            if (profile != null) {
                profileId = profile.getId();
                rollNumber = profile.getRollNumber();
            }
        }
                
        CustomUserDetails userDetails = new CustomUserDetails(user);
        String jwtToken = jwtService.generateToken(userDetails);
        
        return AuthResponse.builder()
                .token(jwtToken)
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .profileId(profileId)
                .rollNumber(rollNumber)
                .build();
    }
}
