
package com.evstore.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.evstore.dto.AddToCartRequest;
import com.evstore.model.CartItem;
import com.evstore.service.CartService;

import jakarta.servlet.http.HttpSession;
import com.evstore.dto.CartItemResponse;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cart")
public class CartRestController {

    private final CartService cartService;

    public CartRestController(CartService cartService) {
        this.cartService = cartService;
    }

    // Retrieve all items in the current session's cart
    @GetMapping
    public ResponseEntity<?> getCart(HttpSession session) {

        List<CartItemResponse> items = cartService
                .getCart(session.getId())
                .stream()
                .map(CartItemResponse::new)
                .collect(Collectors.toList());

        Map<String, Object> response = new HashMap<>();

        response.put("items", items);
        response.put("total", cartService.cartTotal(session.getId()));

        return ResponseEntity.ok(response);
    }

    // Add a configured vehicle to the cart
    @PostMapping("/items")
    public ResponseEntity<?> addToCart(
            @RequestBody AddToCartRequest request,
            HttpSession session) {

        try {

            if (request.getVehicleId() == null) {
                throw new IllegalArgumentException(
                        "Vehicle ID is required.");
            }

            Map<String, String> selections =
                    request.getSelections() != null
                    ? request.getSelections()
                    : new HashMap<>();

            CartItem item = cartService.addToCart(
                    session.getId(),
                    request.getVehicleId(),
                    selections
            );

            Map<String, Object> response = new HashMap<>();

            response.put("message", "Vehicle added to cart.");
            response.put("itemId", item.getId());
            response.put("unitPrice", item.getUnitPrice());

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(response);

        } catch (IllegalArgumentException ex) {

            Map<String, String> error = new HashMap<>();
            error.put("error", ex.getMessage());

            return ResponseEntity.badRequest().body(error);
        }
    }

    // Remove an item from the current session's cart
    @DeleteMapping("/items/{id}")
    public ResponseEntity<?> removeFromCart(
            @PathVariable Long id,
            HttpSession session) {

        cartService.remove(session.getId(), id);

        return ResponseEntity.noContent().build();
    }
}
