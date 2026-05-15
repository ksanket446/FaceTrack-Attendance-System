package com.facetrack.student.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.List;

@Data
public class FaceEncodingResponse {
    @JsonProperty("encoding")
    private List<Float> encoding;
}
