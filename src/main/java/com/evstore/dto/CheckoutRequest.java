
package com.evstore.dto;

import java.math.BigDecimal;

// Carries payment information from the React checkout form.
public class CheckoutRequest {

    private String paymentType;

    private String paymentIntentId;
    
    private BigDecimal downPercent = new BigDecimal("10");

    private Integer months = 60;

    public CheckoutRequest() {
    }

    public String getPaymentType() {
        return paymentType;
    }

    public void setPaymentType(String paymentType) {
        this.paymentType = paymentType;
    }

    public BigDecimal getDownPercent() {
        return downPercent;
    }

    public void setDownPercent(BigDecimal downPercent) {
        this.downPercent = downPercent;
    }

    public Integer getMonths() {
        return months;
    }

    public void setMonths(Integer months) {
        this.months = months;
    }
    
    public String getPaymentIntentId() { return paymentIntentId; }
    
    public void setPaymentIntentId(String paymentIntentId) { this.paymentIntentId = paymentIntentId; }
}
