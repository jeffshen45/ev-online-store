package com.evstore.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.evstore.model.VehicleType;


public interface VehicleTypeRepository extends JpaRepository<VehicleType, Long> {

    Optional<VehicleType> findByMakeIgnoreCaseAndModelIgnoreCase(String make, String model);

    boolean existsByMakeIgnoreCaseAndModelIgnoreCase(String make, String model);
}
