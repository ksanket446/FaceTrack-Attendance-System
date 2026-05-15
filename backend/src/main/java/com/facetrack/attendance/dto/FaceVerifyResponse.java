package com.facetrack.attendance.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
public class FaceVerifyResponse {
    @JsonProperty("matched")
    private boolean matched;
    
    @JsonProperty("confidence")
    private double confidence;
}
