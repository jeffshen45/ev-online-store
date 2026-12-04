package com.evstore.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.evstore.dto.ChatRequest;
import com.evstore.dto.ChatResponse;
import com.evstore.dto.RecommendationRequest;
import com.evstore.dto.RecommendationResponse;
import com.evstore.model.Customer;
import com.evstore.model.PurchaseRecord;
import com.evstore.repository.PurchaseRecordRepository;
import com.evstore.service.GeminiChatService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final GeminiChatService chatService;
    private final PurchaseRecordRepository purchaseRecordRepository;

    public ChatController(GeminiChatService chatService, PurchaseRecordRepository purchaseRecordRepository) {
        this.chatService = chatService;
        this.purchaseRecordRepository = purchaseRecordRepository;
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

    // PB18 - personalised recommendations. Must be logged in.
    // The customer comes from the server session, never from the request body,
    // so one user can't ask for another user's purchase history.
    @PostMapping("/recommend")
    public ResponseEntity<?> recommend(@RequestBody(required = false) RecommendationRequest request, HttpSession session) {
        Customer customer = (Customer) session.getAttribute("LOGGED_IN_CUSTOMER");
        if (customer == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Please sign in to get personalised recommendations."));
        }

        List<PurchaseRecord> purchases = purchaseRecordRepository.findByCustomer_IdOrderByPurchasedAtDesc(customer.getId());
        List<RecommendationRequest.ChatTurn> conversation = request != null ? request.getMessages() : List.of();

        RecommendationResponse response = chatService.recommendVehicles(purchases, conversation);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Chat service is running!");
    }
}
