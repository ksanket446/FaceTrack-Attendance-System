package com.facetrack.analytics;

import com.facetrack.attendance.AttendanceRecord;
import com.facetrack.attendance.AttendanceRecordRepository;
import com.facetrack.attendance.AttendanceStatus;
import com.facetrack.session.AttendanceSession;
import com.facetrack.session.AttendanceSessionRepository;
import com.facetrack.student.StudentProfile;
import com.facetrack.student.StudentProfileRepository;
import com.facetrack.subject.Subject;
import com.facetrack.subject.SubjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final AttendanceRecordRepository recordRepository;
    private final AttendanceSessionRepository sessionRepository;
    private final StudentProfileRepository profileRepository;
    private final SubjectRepository subjectRepository;

    public List<StudentAnalyticsResponse> getStudentAnalytics(Long studentId) {
        StudentProfile profile = profileRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        List<Subject> subjects = subjectRepository.findAll(); // simplified: all subjects
        List<StudentAnalyticsResponse> responses = new ArrayList<>();

        for (Subject subject : subjects) {
            List<AttendanceSession> sessions = sessionRepository.findAll().stream()
                    .filter(s -> s.getSubject().getId().equals(subject.getId()))
                    .collect(Collectors.toList());

            if (sessions.isEmpty()) continue;

            int totalSessions = sessions.size();
            long attendedSessions = sessions.stream()
                    .filter(s -> recordRepository.findByStudentIdAndSessionId(studentId, s.getId())
                            .map(r -> r.getStatus() == AttendanceStatus.PRESENT)
                            .orElse(false))
                    .count();

            double percentage = ((double) attendedSessions / totalSessions) * 100.0;

            responses.add(StudentAnalyticsResponse.builder()
                    .subjectId(subject.getId())
                    .subjectName(subject.getName())
                    .totalSessions(totalSessions)
                    .attendedSessions((int) attendedSessions)
                    .attendancePercentage(percentage)
                    .build());
        }

        return responses;
    }
}
