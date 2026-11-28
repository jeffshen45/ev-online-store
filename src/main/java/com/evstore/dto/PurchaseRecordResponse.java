
package com.evstore.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import com.evstore.model.PurchaseRecord;

public class PurchaseRecordResponse {

    private Long id;

    private String make;
    private String model;
    private int modelYear;
    private int mileage;
    private Long vehicleId;

    private BigDecimal finalPrice;

    private Map<String, String> selections;

    private String paymentType;

    private BigDecimal downPayment;
    private Integer loanMonths;
    private BigDecimal annualRate;
    private BigDecimal monthlyPayment;

    private LocalDateTime purchasedAt;

    public PurchaseRecordResponse(PurchaseRecord record) {

        this.id = record.getId();

        this.make = record.getMake();
        this.model = record.getModel();
        this.modelYear = record.getModelYear();
        this.mileage = record.getMileage();
        this.vehicleId = record.getVehicleId();
        this.finalPrice = record.getFinalPrice();

        this.selections = new HashMap<>(record.getSelections());

        this.paymentType = record.getPaymentType();

        this.downPayment = record.getDownPayment();
        this.loanMonths = record.getLoanMonths();
        this.annualRate = record.getAnnualRate();
        this.monthlyPayment = record.getMonthlyPayment();

        this.purchasedAt = record.getPurchasedAt();
    }

    public Long getId() {
        return id;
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

    public int getMileage() {
        return mileage;
    }

    public BigDecimal getFinalPrice() {
        return finalPrice;
    }

    public Map<String, String> getSelections() {
        return selections;
    }

    public String getPaymentType() {
        return paymentType;
    }

    public BigDecimal getDownPayment() {
        return downPayment;
    }

    public Integer getLoanMonths() {
        return loanMonths;
    }

    public BigDecimal getAnnualRate() {
        return annualRate;
    }

    public BigDecimal getMonthlyPayment() {
        return monthlyPayment;
    }

    public LocalDateTime getPurchasedAt() {
        return purchasedAt;
    }
    public Long getVehicleId() {
        return vehicleId;
    }
}
