package com.evstore.event;

import com.evstore.model.Customer;
import com.evstore.model.TestDriveBooking;

public record TestDriveBookedEvent(Customer customer, TestDriveBooking booking) {}
