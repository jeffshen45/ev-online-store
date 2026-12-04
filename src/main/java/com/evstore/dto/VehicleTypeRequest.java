package com.evstore.dto;

import java.math.BigDecimal;

// body for POST /api/admin/vehicle-types
public class VehicleTypeRequest {

    private String make;
    private String model;
    private String fuelType;        // ELECTRIC or HYBRID
    private String transmission;    // AUTOMATIC or MANUAL
    private Integer horsepower;
    private Integer seatingCapacity;
    private BigDecimal basePrice;

    public VehicleTypeRequest() {}

    public String getMake() { return make; }
    public void setMake(String make) { this.make = make; }

    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }

    public String getFuelType() { return fuelType; }
    public void setFuelType(String fuelType) { this.fuelType = fuelType; }

    public String getTransmission() { return transmission; }
    public void setTransmission(String transmission) { this.transmission = transmission; }

    public Integer getHorsepower() { return horsepower; }
    public void setHorsepower(Integer horsepower) { this.horsepower = horsepower; }

    public Integer getSeatingCapacity() { return seatingCapacity; }
    public void setSeatingCapacity(Integer seatingCapacity) { this.seatingCapacity = seatingCapacity; }

    public BigDecimal getBasePrice() { return basePrice; }
    public void setBasePrice(BigDecimal basePrice) { this.basePrice = basePrice; }
}
