package com.facetrack.attendance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ManualAttendanceRequest {
    @NotNull
    private Long sessionId;
    
    @NotBlank
    private String rollNumber;
}
