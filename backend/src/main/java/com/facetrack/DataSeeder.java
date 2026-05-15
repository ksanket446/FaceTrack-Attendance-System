package com.facetrack;

import com.facetrack.subject.Department;
import com.facetrack.subject.DepartmentRepository;
import com.facetrack.subject.Subject;
import com.facetrack.subject.SubjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.Arrays;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final DepartmentRepository departmentRepository;
    private final SubjectRepository subjectRepository;
    private final com.facetrack.user.UserRepository userRepository;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    private final com.facetrack.student.StudentProfileRepository studentProfileRepository;

    @Override
    public void run(String... args) throws Exception {
        if (departmentRepository.count() == 0) {
            Department dept = Department.builder()
                    .name("Computer Science")
                    .build();
            departmentRepository.save(dept);

            Subject cn = Subject.builder().name("Computer Networks (CN)").department(dept).build();
            Subject dbms = Subject.builder().name("Database Systems (DBMS)").department(dept).build();
            Subject dsa = Subject.builder().name("Data Structures & Algorithms (DSA)").department(dept).build();
            
            subjectRepository.saveAll(Arrays.asList(cn, dbms, dsa));
            
            System.out.println("Seeded default Department & 3 Subjects (CN, DBMS, DSA).");
        }

        if (userRepository.count() == 0) {
            com.facetrack.user.User teacher = com.facetrack.user.User.builder()
                    .name("Main Teacher")
                    .email("teacher@test.com")
                    .password(passwordEncoder.encode("admin123"))
                    .role(com.facetrack.user.Role.TEACHER)
                    .build();
            userRepository.save(teacher);
            System.out.println("Seeded default teacher: teacher@test.com / admin123");
        }

        if (studentProfileRepository.count() == 0) {
            Department dept = departmentRepository.findAll().stream().findFirst().orElse(null);
            if (dept != null) {
                String[] names = {"Student A", "Student B", "Student C"};
                String[] rolls = {"ROLL-A", "ROLL-B", "ROLL-C"};
                
                for (int i = 0; i < 3; i++) {
                    com.facetrack.user.User user = com.facetrack.user.User.builder()
                            .name(names[i])
                            .email("student" + (i+1) + "@test.com")
                            .password(passwordEncoder.encode("student123"))
                            .role(com.facetrack.user.Role.STUDENT)
                            .build();
                    userRepository.save(user);

                    com.facetrack.student.StudentProfile profile = com.facetrack.student.StudentProfile.builder()
                            .user(user)
                            .rollNumber(rolls[i])
                            .department(dept)
                            .build();
                    studentProfileRepository.save(profile);
                }
                System.out.println("Seeded 3 dummy students (A, B, C).");
            }
        }
    }
}
