package com.evstore.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.evstore.dto.ChatRequest;
import com.evstore.dto.ChatResponse;
import com.evstore.service.GeminiChatService;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final GeminiChatService chatService;
    public ChatController(GeminiChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ResponseEntity<ChatResponse> chat(@RequestBody ChatRequest request) {
        String message = "";
        if (request != null && request.getMessage() != null) {
            message = request.getMessage();
        }
        
        String reply = chatService.generateResponse(message);
        return ResponseEntity.ok(new ChatResponse(reply));
    }

    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Chat service is running!");
    }
}

