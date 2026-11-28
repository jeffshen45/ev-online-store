
package com.evstore.dto;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

import com.evstore.model.CartItem;

public class CartItemResponse {

    private Long id;
    private Long vehicleId;
    private String make;
    private String model;
    private int modelYear;
    private Map<String, String> selections;
    private BigDecimal unitPrice;

    public CartItemResponse(CartItem item) {

        this.id = item.getId();

        this.vehicleId = item.getVehicle().getId();
        this.make = item.getVehicle().getMake();
        this.model = item.getVehicle().getModel();
        this.modelYear = item.getVehicle().getModelYear();

        this.selections = new HashMap<>(item.getSelections());

        this.unitPrice = item.getUnitPrice();
    }

    public Long getId() {
        return id;
    }

    public Long getVehicleId() {
        return vehicleId;
    }

    public String getMake() {
        return make;
    }

    public String getModel() {
        return model;
    }

    public int getModelYear() {
        return modelYear;
    }

    public Map<String, String> getSelections() {
        return selections;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }
}
