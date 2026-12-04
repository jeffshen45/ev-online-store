package com.evstore.service;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import com.evstore.dto.MaintenanceReminderResponse;
import com.evstore.model.Customer;
import com.evstore.model.PurchaseRecord;
import com.evstore.model.TestDriveBooking;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private final JavaMailSender mailSender;   // null until spring.mail.host is set

    // Ensures no two emails are sent within this many milliseconds of each other.
    private static volatile long lastSendAt = 0;
    private static final long MIN_GAP_MS = 12000;

    public EmailService(ObjectProvider<JavaMailSender> provider) {
        this.mailSender = provider.getIfAvailable();
    }

    private synchronized void sendThrottled(SimpleMailMessage msg) {
        long now = System.currentTimeMillis();
        long elapsed = now - lastSendAt;
        if (elapsed < MIN_GAP_MS) {
            try {
                Thread.sleep(MIN_GAP_MS - elapsed);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        mailSender.send(msg);
        lastSendAt = System.currentTimeMillis();
    }

    public void sendPurchaseConfirmation(Customer customer, List<PurchaseRecord> records) {
        StringBuilder body = new StringBuilder("Hi " + customer.getUsername() + ",\n\nThanks for your purchase:\n\n");
        for (PurchaseRecord r : records) {
            body.append("- ").append(r.getModelYear()).append(' ').append(r.getMake()).append(' ')
                .append(r.getModel()).append(": ").append(r.getFinalPrice());
            if ("LOAN".equals(r.getPaymentType())) {
                body.append(" (").append(r.getMonthlyPayment()).append("/month for ")
                    .append(r.getLoanMonths()).append(" months)");
            }
            body.append('\n');
        }

        if (mailSender == null) {
            log.info("Mail not configured, confirmation not sent to {}:\n{}", customer.getEmail(), body);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(customer.getEmail());
            msg.setSubject("EV Store purchase confirmation");
            msg.setText(body.toString());
            sendThrottled(msg);
        } catch (Exception e) {
            log.warn("Could not send confirmation email", e);
        }
    }

    public void sendTestDriveConfirmation(Customer customer, TestDriveBooking booking) {
        StringBuilder body = new StringBuilder()
            .append("Hi ").append(customer.getUsername()).append(",\n\n")
            .append("Your test drive is confirmed:\n\n")
            .append("- Vehicle: ").append(booking.getCarModel()).append('\n')
            .append("- Date: ").append(booking.getBookingDate()).append('\n')
            .append("- Time: ").append(booking.getTimeSlot()).append('\n')
            .append("- Type: ").append(booking.getTestDriveType()).append('\n');

        if ("HOME".equals(booking.getTestDriveType()) && booking.getDeliveryAddress() != null) {
            body.append("- Address: ").append(booking.getDeliveryAddress()).append('\n');
        }

        body.append("\nBooking #").append(booking.getId()).append('\n');

        if (mailSender == null) {
            log.info("Mail not configured, test drive confirmation not sent to {}:\n{}",
                    customer.getEmail(), body);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(customer.getEmail());
            msg.setSubject("EV Store test drive confirmation");
            msg.setText(body.toString());
            sendThrottled(msg);
        } catch (Exception e) {
            log.warn("Could not send test drive confirmation email", e);
        }
    }

    public void sendMaintenanceReminder(Customer customer, List<MaintenanceReminderResponse> reminders) {
        StringBuilder body = new StringBuilder()
            .append("Hi ").append(customer.getUsername()).append(",\n\n")
            .append("Your vehicle is due for the following service:\n\n");

        for (MaintenanceReminderResponse r : reminders) {
            body.append("- ").append(r.getVehicleName())
                .append(" (").append(r.getCurrentMileage()).append(" km): ")
                .append(r.getServiceType()).append('\n')
                .append("  ").append(r.getRecommendation()).append('\n');
        }

        body.append("\nPlease contact the EV Store service department to schedule an appointment.\n");

        if (mailSender == null) {
            log.info("Mail not configured, maintenance reminder not sent to {}:\n{}",
                    customer.getEmail(), body);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(customer.getEmail());
            msg.setSubject("EV Store service reminder");
            msg.setText(body.toString());
            sendThrottled(msg);
        } catch (Exception e) {
            log.warn("Could not send maintenance reminder email", e);
        }
    }
}