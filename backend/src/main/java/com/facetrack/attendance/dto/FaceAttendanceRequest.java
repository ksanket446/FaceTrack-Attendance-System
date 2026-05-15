package com.facetrack.attendance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class FaceAttendanceRequest {
    @NotNull
    private Long sessionId;
    
    @NotBlank
    private String capturedImageBase64;
}
