package com.evstore.repository;

import java.util.List;


import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.evstore.model.Vehicle;



public interface VehicleRepository
        extends JpaRepository<Vehicle, Long>,
                JpaSpecificationExecutor<Vehicle> {

    List<Vehicle> findByVehicleTypeId(Long vehicleTypeId);

    List<Vehicle> findByVehicleTypeIdIsNull();

    long countByVehicleTypeIdAndAvailability(Long vehicleTypeId, Vehicle.AvailabilityStatus availability);
}
