
package com.evstore.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpSession;

import com.evstore.dto.ReviewRequest;
import com.evstore.dto.ReviewResponse;
import com.evstore.dto.VehicleReviewSummaryResponse;

import com.evstore.model.Customer;

import com.evstore.service.VehicleReviewService;


@RestController
@RequestMapping("/api/vehicles/{vehicleId}/reviews")
public class VehicleReviewController {

    private final VehicleReviewService reviewService;


    public VehicleReviewController(
            VehicleReviewService reviewService) {

        this.reviewService = reviewService;

    }


    // Retrieve reviews for a vehicle.
    // This endpoint is public.
    @GetMapping
    public ResponseEntity<?> getReviews(

            @PathVariable Long vehicleId,

            HttpSession session) {

        Customer customer = (Customer)
                session.getAttribute("LOGGED_IN_CUSTOMER");

        try {

            VehicleReviewSummaryResponse response =
                    reviewService.getReviews(vehicleId, customer);

            return ResponseEntity.ok(response);

        } catch (EntityNotFoundException ex) {

            return error(HttpStatus.NOT_FOUND, ex.getMessage());

        }

    }


    // Create a review.
    @PostMapping
    public ResponseEntity<?> createReview(

            @PathVariable Long vehicleId,

            @RequestBody ReviewRequest request,

            HttpSession session) {

        Customer customer = (Customer)
                session.getAttribute("LOGGED_IN_CUSTOMER");


        if (customer == null) {

            return error(
                    HttpStatus.UNAUTHORIZED,
                    "You must sign in to write a review."
            );

        }


        try {

            ReviewResponse response = reviewService.createReview(

                    customer.getId(),

                    vehicleId,

                    request

            );

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(response);


        } catch (EntityNotFoundException ex) {

            return error(HttpStatus.NOT_FOUND, ex.getMessage());

        } catch (SecurityException ex) {

            return error(HttpStatus.FORBIDDEN, ex.getMessage());

        } catch (IllegalStateException ex) {

            return error(HttpStatus.CONFLICT, ex.getMessage());

        } catch (IllegalArgumentException ex) {

            return error(HttpStatus.BAD_REQUEST, ex.getMessage());

        }

    }


    // Update the current customer's existing review.
    @PutMapping("/my")
    public ResponseEntity<?> updateReview(

            @PathVariable Long vehicleId,

            @RequestBody ReviewRequest request,

            HttpSession session) {

        Customer customer = (Customer)
                session.getAttribute("LOGGED_IN_CUSTOMER");


        if (customer == null) {

            return error(
                    HttpStatus.UNAUTHORIZED,
                    "You must sign in to edit a review."
            );

        }


        try {

            ReviewResponse response = reviewService.updateReview(

                    customer.getId(),

                    vehicleId,

                    request

            );

            return ResponseEntity.ok(response);


        } catch (EntityNotFoundException ex) {

            return error(HttpStatus.NOT_FOUND, ex.getMessage());

        } catch (SecurityException ex) {

            return error(HttpStatus.FORBIDDEN, ex.getMessage());

        } catch (IllegalArgumentException ex) {

            return error(HttpStatus.BAD_REQUEST, ex.getMessage());

        }

    }


    // Standardized JSON error response.
    private ResponseEntity<Map<String, String>> error(

            HttpStatus status,

            String message) {

        Map<String, String> body = new HashMap<>();

        body.put("error", message);

        return ResponseEntity.status(status).body(body);

    }

}
