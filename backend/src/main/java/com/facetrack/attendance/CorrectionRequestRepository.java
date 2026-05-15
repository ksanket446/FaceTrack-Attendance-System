package com.facetrack.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CorrectionRequestRepository extends JpaRepository<CorrectionRequest, Long> {
    List<CorrectionRequest> findBySessionId(Long sessionId);
    List<CorrectionRequest> findByStudentId(Long studentId);
}
