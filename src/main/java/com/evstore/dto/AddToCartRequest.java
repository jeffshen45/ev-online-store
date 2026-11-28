
package com.evstore.dto;

import java.util.HashMap;
import java.util.Map;

public class AddToCartRequest {

    private Long vehicleId;

    private Map<String, String> selections = new HashMap<>();

    public AddToCartRequest() {
    }

    public Long getVehicleId() {
        return vehicleId;
    }

    public void setVehicleId(Long vehicleId) {
        this.vehicleId = vehicleId;
    }

    public Map<String, String> getSelections() {
        return selections;
    }

    public void setSelections(Map<String, String> selections) {
        this.selections = selections;
    }
}
