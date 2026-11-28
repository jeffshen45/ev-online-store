package com.evstore.service;

import java.util.List;
import java.util.stream.Collectors;

import jakarta.persistence.EntityNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.evstore.dto.ReviewResponse;
import com.evstore.dto.ReviewRequest;
import com.evstore.dto.VehicleReviewSummaryResponse;

import com.evstore.model.Customer;
import com.evstore.model.Vehicle;
import com.evstore.model.VehicleReview;

import com.evstore.repository.CustomerRepository;
import com.evstore.repository.PurchaseRecordRepository;
import com.evstore.repository.VehicleRepository;
import com.evstore.repository.VehicleReviewRepository;

@Service
public class VehicleReviewService {

    private final VehicleRepository vehicleRepo;
    private final CustomerRepository customerRepo;
    private final PurchaseRecordRepository purchaseRepo;
    private final VehicleReviewRepository reviewRepo;

    public VehicleReviewService(
            VehicleRepository vehicleRepo,
            CustomerRepository customerRepo,
            PurchaseRecordRepository purchaseRepo,
            VehicleReviewRepository reviewRepo) {

        this.vehicleRepo = vehicleRepo;
        this.customerRepo = customerRepo;
        this.purchaseRepo = purchaseRepo;
        this.reviewRepo = reviewRepo;
    }

    // Retrieve all reviews and the overall rating for a vehicle.
    @Transactional(readOnly = true)
    public VehicleReviewSummaryResponse getReviews(
            Long vehicleId,
            Customer currentCustomer) {

        Vehicle vehicle = vehicleRepo.findById(vehicleId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Vehicle not found."
                ));

        List<VehicleReview> reviews =
                reviewRepo.findByVehicle_IdOrderByCreatedAtDesc(vehicleId);

        double averageRating = reviews.stream()
                .mapToInt(VehicleReview::getRating)
                .average()
                .orElse(0.0);

        boolean loggedIn = currentCustomer != null;

        boolean canReview = loggedIn &&
                purchaseRepo.existsByCustomer_IdAndVehicleId(
                        currentCustomer.getId(),
                        vehicleId
                );

        VehicleReview currentReview = loggedIn
                ? reviewRepo.findByCustomer_IdAndVehicle_Id(
                        currentCustomer.getId(),
                        vehicleId
                  ).orElse(null)
                : null;

        List<ReviewResponse> reviewResponses = reviews.stream()
                .map(ReviewResponse::new)
                .collect(Collectors.toList());

        ReviewResponse currentReviewResponse = currentReview != null
                ? new ReviewResponse(currentReview)
                : null;

        return new VehicleReviewSummaryResponse(
                averageRating,
                reviews.size(),
                loggedIn,
                canReview,
                currentReviewResponse,
                reviewResponses
        );
    }

    // Create a new review.
    @Transactional
    public ReviewResponse createReview(
            Long customerId,
            Long vehicleId,
            ReviewRequest request) {

        validateRequest(request);

        Vehicle vehicle = vehicleRepo.findById(vehicleId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Vehicle not found."
                ));

        if (!purchaseRepo.existsByCustomer_IdAndVehicleId(
                customerId,
                vehicleId)) {

            throw new SecurityException(
                    "You can only review vehicles you have purchased."
            );
        }

        if (reviewRepo.existsByCustomer_IdAndVehicle_Id(
                customerId,
                vehicleId)) {

            throw new IllegalStateException(
                    "You have already reviewed this vehicle. "
                    + "You can edit your existing review."
            );
        }

        Customer customer = customerRepo.findById(customerId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Customer not found."
                ));

        VehicleReview review = new VehicleReview(
                customer,
                vehicle,
                request.getDisplayName().trim(),
                request.getRating(),
                request.getComment().trim()
        );

        return new ReviewResponse(reviewRepo.save(review));
    }

    // Update an existing review belonging to the current customer.
    @Transactional
    public ReviewResponse updateReview(
            Long customerId,
            Long vehicleId,
            ReviewRequest request) {

        validateRequest(request);

        if (!purchaseRepo.existsByCustomer_IdAndVehicleId(
                customerId,
                vehicleId)) {

            throw new SecurityException(
                    "You can only review vehicles you have purchased."
            );
        }

        VehicleReview review = reviewRepo
                .findByCustomer_IdAndVehicle_Id(
                        customerId,
                        vehicleId
                )
                .orElseThrow(() -> new EntityNotFoundException(
                        "You have not reviewed this vehicle yet."
                ));

        review.setDisplayName(request.getDisplayName().trim());
        review.setRating(request.getRating());
        review.setComment(request.getComment().trim());

        return new ReviewResponse(reviewRepo.save(review));
    }

    // Validate the display name, rating, and written review.
    private void validateRequest(ReviewRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Review information is required."
            );
        }

        if (request.getDisplayName() == null ||
                request.getDisplayName().isBlank()) {

            throw new IllegalArgumentException(
                    "Please enter a display name."
            );
        }

        if (request.getDisplayName().trim().length() > 40) {
            throw new IllegalArgumentException(
                    "Display names cannot exceed 40 characters."
            );
        }

        if (request.getRating() == null ||
                request.getRating() < 1 ||
                request.getRating() > 5) {

            throw new IllegalArgumentException(
                    "Rating must be between 1 and 5 stars."
            );
        }

        if (request.getComment() == null ||
                request.getComment().isBlank()) {

            throw new IllegalArgumentException(
                    "Please enter a written review."
            );
        }

        if (request.getComment().trim().length() > 2000) {
            throw new IllegalArgumentException(
                    "Reviews cannot exceed 2000 characters."
            );
        }
    }
}