package com.facetrack.session.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class SessionResponse {
    private Long sessionId;
    private Long subjectId;
    private String subjectName;
    private String startedBy;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String qrCode;
    private boolean isActive;
}
