
package com.evstore.controller;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.evstore.dto.CartItemResponse;
import com.evstore.dto.CheckoutRequest;
import com.evstore.dto.PurchaseRecordResponse;

import com.evstore.model.Customer;
import com.evstore.model.CartItem;
import com.evstore.model.PurchaseRecord;

import com.evstore.repository.PurchaseRecordRepository;

import com.evstore.service.CartService;
import com.evstore.service.CheckoutService;
import com.evstore.service.EmailService;

import jakarta.servlet.http.HttpSession;

@RestController
public class CheckoutRestController {

    private static final BigDecimal LOAN_RATE =
            new BigDecimal("6.0");

    private final CartService cartService;
    private final CheckoutService checkoutService;
    private final EmailService emailService;
    private final PurchaseRecordRepository purchaseRepo;

    public CheckoutRestController(
            CartService cartService,
            CheckoutService checkoutService,
            EmailService emailService,
            PurchaseRecordRepository purchaseRepo) {

        this.cartService = cartService;
        this.checkoutService = checkoutService;
        this.emailService = emailService;
        this.purchaseRepo = purchaseRepo;
    }


    // Retrieve the current customer's checkout information.
    @GetMapping("/api/checkout")
    public ResponseEntity<?> getCheckout(HttpSession session) {

        Customer customer =
                (Customer) session.getAttribute("LOGGED_IN_CUSTOMER");

        if (customer == null) {
            return unauthorized("You must sign in before checking out.");
        }

        List<CartItemResponse> items = cartService
                .getCart(session.getId())
                .stream()
                .map(CartItemResponse::new)
                .collect(Collectors.toList());

        if (items.isEmpty()) {
            return error(
                    HttpStatus.BAD_REQUEST,
                    "Your cart is empty."
            );
        }

        Map<String, Object> response = new HashMap<>();

        response.put("items", items);
        response.put("total", cartService.cartTotal(session.getId()));

        return ResponseEntity.ok(response);
    }


    // Process checkout and create purchase records.
    @PostMapping("/api/checkout")
    public ResponseEntity<?> submitCheckout(
            @RequestBody CheckoutRequest request,
            HttpSession session) {

        Customer customer =
                (Customer) session.getAttribute("LOGGED_IN_CUSTOMER");

        if (customer == null) {
            return unauthorized("You must sign in before placing an order.");
        }

        try {

            if (request == null || request.getPaymentType() == null) {
                throw new IllegalArgumentException(
                        "Please select a payment type."
                );
            }

            BigDecimal downPercent = request.getDownPercent() != null
                    ? request.getDownPercent()
                    : new BigDecimal("10");

            int months = request.getMonths() != null
                    ? request.getMonths()
                    : 60;

            List<PurchaseRecord> records = checkoutService.checkout(
                    customer.getId(),
                    session.getId(),
                    request.getPaymentType().toUpperCase(),
                    downPercent,
                    months,
                    LOAN_RATE
            );

            // Send purchase confirmation email.
            emailService.sendPurchaseConfirmation(customer, records);

            List<PurchaseRecordResponse> responseRecords = records
                    .stream()
                    .map(PurchaseRecordResponse::new)
                    .collect(Collectors.toList());

            Map<String, Object> response = new HashMap<>();

            response.put("message", "Purchase completed successfully.");
            response.put("purchases", responseRecords);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(response);

        } catch (IllegalArgumentException | IllegalStateException ex) {

            return error(HttpStatus.BAD_REQUEST, ex.getMessage());

        }
    }


    // Retrieve the currently logged-in customer's purchase history.
    @GetMapping("/api/purchases")
    public ResponseEntity<?> getPurchaseHistory(HttpSession session) {

        Customer customer =
                (Customer) session.getAttribute("LOGGED_IN_CUSTOMER");

        if (customer == null) {
            return unauthorized("You must sign in to view your purchases.");
        }

        List<PurchaseRecordResponse> purchases = purchaseRepo
                .findByCustomer_IdOrderByPurchasedAtDesc(customer.getId())
                .stream()
                .map(PurchaseRecordResponse::new)
                .collect(Collectors.toList());

        return ResponseEntity.ok(purchases);
    }


    // Helper method for unauthorized responses.
    private ResponseEntity<Map<String, String>> unauthorized(String message) {

        return error(HttpStatus.UNAUTHORIZED, message);

    }


    // Helper method for error responses.
    private ResponseEntity<Map<String, String>> error(
            HttpStatus status,
            String message) {

        Map<String, String> response = new HashMap<>();

        response.put("error", message);

        return ResponseEntity.status(status).body(response);

    }
}
