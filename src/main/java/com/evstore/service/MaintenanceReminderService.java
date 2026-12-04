package com.evstore.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.evstore.dto.MaintenanceReminderResponse;
import com.evstore.event.MaintenanceReminderEvent;
import com.evstore.model.Customer;
import com.evstore.model.PurchaseRecord;
import com.evstore.repository.CustomerRepository;
import com.evstore.repository.PurchaseRecordRepository;

@Service
public class MaintenanceReminderService {

    private final PurchaseRecordRepository purchaseRepo;
    private final CustomerRepository customerRepo;
    private final ApplicationEventPublisher eventPublisher;

    public MaintenanceReminderService(PurchaseRecordRepository purchaseRepo,
                                      CustomerRepository customerRepo,
                                      ApplicationEventPublisher eventPublisher) {
        this.purchaseRepo = purchaseRepo;
        this.customerRepo = customerRepo;
        this.eventPublisher = eventPublisher;
    }

    // Read-only: compute reminders, never sends email. Used by the UI endpoint.
    public List<MaintenanceReminderResponse> getRemindersForCustomer(Long customerId) {
        List<PurchaseRecord> purchases = purchaseRepo.findByCustomer_IdOrderByPurchasedAtDesc(customerId);
        List<MaintenanceReminderResponse> reminders = new ArrayList<>();

        for (PurchaseRecord record : purchases) {
            String carName = record.getMake() + " " + record.getModel();
            int mileage = record.getMileage();

            if (record.getPurchasedAt() == null) {
                record.setPurchasedAt(LocalDateTime.now());
                purchaseRepo.save(record);
            }

            // DEMO: 30 seconds instead of 1 year. Revert for submission.
            long secondsSincePurchase = ChronoUnit.SECONDS.between(
                    record.getPurchasedAt(), LocalDateTime.now());

            if (secondsSincePurchase >= 30) {
                reminders.add(new MaintenanceReminderResponse(
                    carName, mileage, "Annual EV Service & Inspection", "DUE_NOW",
                    "Your annual EV service is due. Please schedule an appointment."));
            }
            if (mileage >= 10000) {
                reminders.add(new MaintenanceReminderResponse(
                    carName, mileage, "Tire Rotation & Brake Inspection",
                    mileage >= 12000 ? "DUE_NOW" : "UPCOMING",
                    "Recommended every 10,000 km for optimal EV tire wear and brake pad longevity."));
            }
            if (mileage >= 25000) {
                reminders.add(new MaintenanceReminderResponse(
                    carName, mileage, "Cabin Air Filter Replacement",
                    mileage >= 30000 ? "DUE_NOW" : "UPCOMING",
                    "Cabin air filter should be inspected or replaced to maintain optimal HVAC air quality."));
            }
            if (mileage >= 50000) {
                reminders.add(new MaintenanceReminderResponse(
                    carName, mileage, "High-Voltage Battery Diagnostic & Coolant Check",
                    mileage >= 60000 ? "DUE_NOW" : "UPCOMING",
                    "Comprehensive battery pack health check and thermal management coolant inspection."));
            }
            if (mileage < 10000 && secondsSincePurchase < 30) {
                reminders.add(new MaintenanceReminderResponse(
                    carName, mileage, "Initial Multi-Point EV Health Check", "UPCOMING",
                    "Vehicle is in great condition. Next routine inspection at the 1-year mark."));
            }
        }
        return reminders;
    }

    // Used by the scheduler. Sends email if any DUE_NOW, at most once per day.
    @Transactional
    public void checkAndNotify(Long customerId) {
        List<MaintenanceReminderResponse> reminders = getRemindersForCustomer(customerId);

        List<MaintenanceReminderResponse> dueNow = reminders.stream()
                .filter(r -> "DUE_NOW".equals(r.getUrgency()))
                .collect(Collectors.toList());

        if (dueNow.isEmpty()) return;

        Customer customer = customerRepo.findById(customerId)
                .orElseThrow(() -> new IllegalStateException("Customer not found"));

        LocalDateTime last = customer.getLastMaintenanceNotifiedAt();
        if (last == null || last.toLocalDate().isBefore(LocalDate.now())) {
            eventPublisher.publishEvent(new MaintenanceReminderEvent(customer, dueNow));
            customer.setLastMaintenanceNotifiedAt(LocalDateTime.now());
            customerRepo.save(customer);
        }
    }
}