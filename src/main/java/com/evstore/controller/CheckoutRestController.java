package com.evstore.controller;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import com.evstore.dto.CartItemResponse;
import com.evstore.dto.CheckoutRequest;
import com.evstore.dto.PurchaseRecordResponse;
import com.evstore.event.PurchaseCompletedEvent;             
import com.evstore.model.Customer;
import com.evstore.model.PurchaseRecord;
import com.evstore.repository.PurchaseRecordRepository;
import com.evstore.service.CartService;
import com.evstore.service.CheckoutService;
import com.evstore.service.StripePaymentService;            

import com.stripe.exception.StripeException;                 
import com.stripe.model.PaymentIntent;                      

import jakarta.servlet.http.HttpSession;

@RestController
public class CheckoutRestController {

    private static final BigDecimal LOAN_RATE = new BigDecimal("6.0");

    private final CartService cartService;
    private final CheckoutService checkoutService;
    private final PurchaseRecordRepository purchaseRepo;
    private final StripePaymentService stripePaymentService;   
    private final ApplicationEventPublisher eventPublisher;    
    //EmailService removed — email now handled by the listener

    public CheckoutRestController(
            CartService cartService,
            CheckoutService checkoutService,
            PurchaseRecordRepository purchaseRepo,
            StripePaymentService stripePaymentService,         
            ApplicationEventPublisher eventPublisher) {        

        this.cartService = cartService;
        this.checkoutService = checkoutService;
        this.purchaseRepo = purchaseRepo;
        this.stripePaymentService = stripePaymentService;
        this.eventPublisher = eventPublisher;
    }

    // GET /api/checkout — UNCHANGED
    @GetMapping("/api/checkout")
    public ResponseEntity<?> getCheckout(HttpSession session) {
        Customer customer = (Customer) session.getAttribute("LOGGED_IN_CUSTOMER");
        if (customer == null) {
            return unauthorized("You must sign in before checking out.");
        }
        List<CartItemResponse> items = cartService.getCart(session.getId()).stream()
                .map(CartItemResponse::new)
                .collect(Collectors.toList());
        if (items.isEmpty()) {
            return error(HttpStatus.BAD_REQUEST, "Your cart is empty.");
        }
        Map<String, Object> response = new HashMap<>();
        response.put("items", items);
        response.put("total", cartService.cartTotal(session.getId()));
        return ResponseEntity.ok(response);
    }
    
    // POST /api/checkout/create-payment-intent
    @PostMapping("/api/checkout/create-payment-intent")
    public ResponseEntity<?> createPaymentIntent(
            @RequestBody CheckoutRequest request,
            HttpSession session) {

        Customer customer = (Customer) session.getAttribute("LOGGED_IN_CUSTOMER");
        if (customer == null) {
            return unauthorized("You must sign in before paying.");
        }

        try {
            BigDecimal total = cartService.cartTotal(session.getId());
            if (total == null || total.signum() <= 0) {
                return error(HttpStatus.BAD_REQUEST, "Your cart is empty.");
            }

            // Compute the amount to charge now:
            // FULL  → full total
            // LOAN  → down payment only
            BigDecimal amountToCharge = total;
            if ("LOAN".equalsIgnoreCase(request.getPaymentType())) {
                BigDecimal downPercent = request.getDownPercent() != null
                        ? request.getDownPercent()
                        : new BigDecimal("10");
                amountToCharge = total
                        .multiply(downPercent)
                        .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            }

            String clientSecret =
                    stripePaymentService.createPaymentIntent(amountToCharge, "cad");

            Map<String, Object> response = new HashMap<>();
            response.put("clientSecret", clientSecret);
            response.put("amount", amountToCharge);
            return ResponseEntity.ok(response);

        } catch (StripeException e) {
            return error(HttpStatus.BAD_GATEWAY,
                    "Could not start payment: " + e.getMessage());
        }
    }

    // POST /api/checkout — MODIFIED
    @Transactional
    @PostMapping("/api/checkout")
    public ResponseEntity<?> submitCheckout(
            @RequestBody CheckoutRequest request,
            HttpSession session) {

        Customer customer = (Customer) session.getAttribute("LOGGED_IN_CUSTOMER");
        if (customer == null) {
            return unauthorized("You must sign in before placing an order.");
        }

        try {
            if (request == null || request.getPaymentType() == null) {
                throw new IllegalArgumentException("Please select a payment type.");
            }

            // Require a Stripe PaymentIntent ID from the frontend
            if (request.getPaymentIntentId() == null || request.getPaymentIntentId().isBlank()) {
                throw new IllegalArgumentException("Missing payment information.");
            }

            // Verify the payment succeeded with Stripe BEFORE saving anything
            PaymentIntent intent;
            try {
                intent = stripePaymentService.retrievePaymentIntent(request.getPaymentIntentId());
            } catch (StripeException e) {
                return error(HttpStatus.BAD_GATEWAY, "Could not verify payment: " + e.getMessage());
            }

            if (!"succeeded".equals(intent.getStatus())) {
                return error(HttpStatus.PAYMENT_REQUIRED,
                        "Payment not completed (status: " + intent.getStatus() + ").");
            }

            BigDecimal downPercent = request.getDownPercent() != null
                    ? request.getDownPercent()
                    : new BigDecimal("10");
            int months = request.getMonths() != null ? request.getMonths() : 60;

            List<PurchaseRecord> records = checkoutService.checkout(
                    customer.getId(),
                    session.getId(),
                    request.getPaymentType().toUpperCase(),
                    downPercent,
                    months,
                    LOAN_RATE
            );

            // Publish an event instead of sending the email inline.
            // The listener fires only after the checkout transaction commits.
            System.out.println("Publishing PurchaseCompletedEvent");
            eventPublisher.publishEvent(new PurchaseCompletedEvent(customer, records));

            List<PurchaseRecordResponse> responseRecords = records.stream()
                    .map(PurchaseRecordResponse::new)
                    .collect(Collectors.toList());

            Map<String, Object> response = new HashMap<>();
            response.put("message", "Purchase completed successfully.");
            response.put("purchases", responseRecords);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);

        } catch (IllegalArgumentException | IllegalStateException ex) {
            return error(HttpStatus.BAD_REQUEST, ex.getMessage());
        }
    }

    // GET /api/purchases
    @GetMapping("/api/purchases")
    public ResponseEntity<?> getPurchaseHistory(HttpSession session) {
        Customer customer = (Customer) session.getAttribute("LOGGED_IN_CUSTOMER");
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

    private ResponseEntity<Map<String, String>> unauthorized(String message) {
        return error(HttpStatus.UNAUTHORIZED, message);
    }

    private ResponseEntity<Map<String, String>> error(HttpStatus status, String message) {
        Map<String, String> response = new HashMap<>();
        response.put("error", message);
        return ResponseEntity.status(status).body(response);
    }
}
