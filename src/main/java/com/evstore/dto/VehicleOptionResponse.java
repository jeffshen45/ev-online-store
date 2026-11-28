
package com.evstore.dto;

import java.math.BigDecimal;

public class VehicleOptionResponse {

    private String name;
    private BigDecimal priceDelta;

    public VehicleOptionResponse() {
    }

    public VehicleOptionResponse(String name, BigDecimal priceDelta) {
        this.name = name;
        this.priceDelta = priceDelta;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public BigDecimal getPriceDelta() {
        return priceDelta;
    }

    public void setPriceDelta(BigDecimal priceDelta) {
        this.priceDelta = priceDelta;
    }
}
