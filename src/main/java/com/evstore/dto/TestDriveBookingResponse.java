
package com.evstore.dto;

import java.time.LocalDate;

import com.evstore.model.TestDriveBooking;

public class TestDriveBookingResponse {

    private Long id;
    private String carModel;
    private LocalDate bookingDate;
    private String timeSlot;
    private String testDriveType;
    private String deliveryAddress;
    private String status;

    public TestDriveBookingResponse(TestDriveBooking booking) {

        this.id = booking.getId();
        this.carModel = booking.getCarModel();
        this.bookingDate = booking.getBookingDate();
        this.timeSlot = booking.getTimeSlot();
        this.testDriveType = booking.getTestDriveType();
        this.deliveryAddress = booking.getDeliveryAddress();
        this.status = booking.getStatus();
    }

    public Long getId() {
        return id;
    }

    public String getCarModel() {
        return carModel;
    }

    public LocalDate getBookingDate() {
        return bookingDate;
    }

    public String getTimeSlot() {
        return timeSlot;
    }

    public String getTestDriveType() {
        return testDriveType;
    }

    public String getDeliveryAddress() {
        return deliveryAddress;
    }

    public String getStatus() {
        return status;
    }
}
