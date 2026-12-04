package com.evstore.event;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import com.evstore.service.EmailService;

@Component
public class PurchaseEmailListener {

    private final EmailService emailService;

    public PurchaseEmailListener(EmailService emailService) {
        this.emailService = emailService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onPurchaseCompleted(PurchaseCompletedEvent event) {
    	System.out.println(">>> PurchaseEmailListener fired for " + event.customer().getEmail());
        emailService.sendPurchaseConfirmation(event.customer(), event.records());
    }
    
}
