
package com.evstore.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.evstore.model.VehicleReview;

public interface VehicleReviewRepository
        extends JpaRepository<VehicleReview, Long> {

    // Retrieve reviews for a vehicle, newest first.
    List<VehicleReview> findByVehicle_IdOrderByCreatedAtDesc(
            Long vehicleId
    );

    // Find an individual customer's review.
    Optional<VehicleReview> findByCustomer_IdAndVehicle_Id(
            Long customerId,
            Long vehicleId
    );

    // Remove every review of a vehicle (used when the vehicle is deleted).
    void deleteByVehicle_Id(Long vehicleId);

    
    // Check whether the customer has already reviewed this vehicle.
    boolean existsByCustomer_IdAndVehicle_Id(
            Long customerId,
            Long vehicleId
    );
}
