package com.evstore.model;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;


//	Change vehicles to having a type for their make and model

@Entity
@Table(name = "vehicle_type",
       uniqueConstraints = @UniqueConstraint(columnNames = {"make", "model"}))
public class VehicleType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String make;

    @Column(nullable = false)
    private String model;

    @Enumerated(EnumType.STRING)
    private Vehicle.FuelType fuelType;

    @Enumerated(EnumType.STRING)
    private Vehicle.Transmission transmission;

    private Integer horsepower;
    private Integer seatingCapacity;

    // suggested price used to pre-fill the "add stock" form
    private BigDecimal basePrice;

    public VehicleType() {}

    public VehicleType(String make, String model, Vehicle.FuelType fuelType,
                       Vehicle.Transmission transmission, Integer horsepower,
                       Integer seatingCapacity, BigDecimal basePrice) {
        this.make = make;
        this.model = model;
        this.fuelType = fuelType;
        this.transmission = transmission;
        this.horsepower = horsepower;
        this.seatingCapacity = seatingCapacity;
        this.basePrice = basePrice;
    }

    public Long getId() { return id; }

    public String getMake() { return make; }
    public void setMake(String make) { this.make = make; }

    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }

    public Vehicle.FuelType getFuelType() { return fuelType; }
    public void setFuelType(Vehicle.FuelType fuelType) { this.fuelType = fuelType; }

    public Vehicle.Transmission getTransmission() { return transmission; }
    public void setTransmission(Vehicle.Transmission transmission) { this.transmission = transmission; }

    public Integer getHorsepower() { return horsepower; }
    public void setHorsepower(Integer horsepower) { this.horsepower = horsepower; }

    public Integer getSeatingCapacity() { return seatingCapacity; }
    public void setSeatingCapacity(Integer seatingCapacity) { this.seatingCapacity = seatingCapacity; }

    public BigDecimal getBasePrice() { return basePrice; }
    public void setBasePrice(BigDecimal basePrice) { this.basePrice = basePrice; }
}
