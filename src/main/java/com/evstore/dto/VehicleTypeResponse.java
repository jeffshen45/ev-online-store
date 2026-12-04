package com.evstore.dto;

import java.math.BigDecimal;

import com.evstore.model.VehicleType;

// a vehicle type plus how many cars of it are in each status
public class VehicleTypeResponse {

    private final Long id;
    private final String make;
    private final String model;
    private final String fuelType;
    private final String transmission;
    private final Integer horsepower;
    private final Integer seatingCapacity;
    private final BigDecimal basePrice;
    private final long available;
    private final long reserved;
    private final long sold;

    public VehicleTypeResponse(VehicleType t, long available, long reserved, long sold) {
        this.id = t.getId();
        this.make = t.getMake();
        this.model = t.getModel();
        this.fuelType = t.getFuelType() != null ? t.getFuelType().name() : null;
        this.transmission = t.getTransmission() != null ? t.getTransmission().name() : null;
        this.horsepower = t.getHorsepower();
        this.seatingCapacity = t.getSeatingCapacity();
        this.basePrice = t.getBasePrice();
        this.available = available;
        this.reserved = reserved;
        this.sold = sold;
    }

    public Long getId() { return id; }
    public String getMake() { return make; }
    public String getModel() { return model; }
    public String getFuelType() { return fuelType; }
    public String getTransmission() { return transmission; }
    public Integer getHorsepower() { return horsepower; }
    public Integer getSeatingCapacity() { return seatingCapacity; }
    public BigDecimal getBasePrice() { return basePrice; }
    public long getAvailable() { return available; }
    public long getReserved() { return reserved; }
    public long getSold() { return sold; }
    public long getTotal() { return available + reserved + sold; }
}
