package com.facetrack.analytics;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StudentAnalyticsResponse {
    private Long subjectId;
    private String subjectName;
    private int totalSessions;
    private int attendedSessions;
    private double attendancePercentage;
}
