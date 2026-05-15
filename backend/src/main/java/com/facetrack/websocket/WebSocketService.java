package com.facetrack.websocket;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class WebSocketService {

    private final SimpMessagingTemplate messagingTemplate;

    public void broadcastAttendance(Long sessionId, AttendanceEvent event) {
        String topic = "/topic/attendance/" + sessionId;
        messagingTemplate.convertAndSend(topic, event);
    }

    public void broadcastUnknownFace(Long sessionId, String imageBase64) {
        String topic = "/topic/attendance/" + sessionId;
        messagingTemplate.convertAndSend(topic, java.util.Map.of("status", "UNKNOWN", "image", imageBase64));
    }
}
