package com.evstore.dto;

import java.math.BigDecimal;

// body for POST /api/admin/vehicle-types/{id}/stock
// adds `quantity` identical cars of the given type; they always start as AVAILABLE
public class AddStockRequest {

    private Integer quantity;
    private Integer modelYear;
    private BigDecimal price;
    private Integer mileage;
    private String condition;   // FACTORY_NEW, LIGHTLY_USED or USED
    private String colour;

    public AddStockRequest() {}

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }

    public Integer getModelYear() { return modelYear; }
    public void setModelYear(Integer modelYear) { this.modelYear = modelYear; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public Integer getMileage() { return mileage; }
    public void setMileage(Integer mileage) { this.mileage = mileage; }

    public String getCondition() { return condition; }
    public void setCondition(String condition) { this.condition = condition; }

    public String getColour() { return colour; }
    public void setColour(String colour) { this.colour = colour; }
}
