package com.evstore.dto;

import java.util.ArrayList;
import java.util.List;

//   PB18 - body for POST /api/chat/recommend: the recent chat conversation from the widget
public class RecommendationRequest {

    private List<ChatTurn> messages = new ArrayList<>();

    public RecommendationRequest() {
    }

    public RecommendationRequest(List<ChatTurn> messages) {
        this.messages = messages;
    }

    public List<ChatTurn> getMessages() {
        return messages;
    }

    public void setMessages(List<ChatTurn> messages) {
        this.messages = messages;
    }

    public static class ChatTurn {
        private String role; // "user" or "assistant"
        private String text;

       
        
        public ChatTurn() {
        }

        public ChatTurn(String role, String text) {
            this.role = role;
            this.text = text;
        }

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }

        public String getText() {
            return text;
        }

        public void setText(String text) {
            this.text = text;
        }
    }
}
