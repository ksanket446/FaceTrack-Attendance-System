package com.facetrack.session;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceSessionRepository extends JpaRepository<AttendanceSession, Long> {
    Optional<AttendanceSession> findByQrCode(String qrCode);
    List<AttendanceSession> findBySubjectIdAndIsActiveTrue(Long subjectId);
    List<AttendanceSession> findByIsActiveTrue();
}
