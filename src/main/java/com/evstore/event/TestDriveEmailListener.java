package com.evstore.event;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import com.evstore.service.EmailService;

@Component
public class TestDriveEmailListener {

    private final EmailService emailService;

    public TestDriveEmailListener(EmailService emailService) {
        this.emailService = emailService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onTestDriveBooked(TestDriveBookedEvent event) {
        emailService.sendTestDriveConfirmation(event.customer(), event.booking());
    }
}
