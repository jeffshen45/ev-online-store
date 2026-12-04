package com.evstore.event;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import com.evstore.service.EmailService;

@Component
public class MaintenanceReminderEmailListener {

    private final EmailService emailService;

    public MaintenanceReminderEmailListener(EmailService emailService) {
        this.emailService = emailService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onMaintenanceReminders(MaintenanceReminderEvent event) {
        emailService.sendMaintenanceReminder(event.customer(), event.dueReminders());
    }
}
