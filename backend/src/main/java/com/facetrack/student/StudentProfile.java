package com.facetrack.student;

import com.facetrack.subject.Department;
import com.facetrack.user.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "student_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER, cascade = CascadeType.ALL)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false, unique = true)
    private String rollNumber;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    // We store the 512-dim array from FaceNet as bytea. Alternatively, a float[] can be mapped. 
    // byte[] is typical for BLOB/BYTEA.
    @Lob
    @Column(name = "face_encoding")
    private byte[] faceEncoding;
}
