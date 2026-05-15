package com.facetrack.websocket;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AttendanceEvent {
    private String studentName;
    private String rollNo;
    private String subject;
    private LocalDateTime time;
    private String method;
    private String status;
}
