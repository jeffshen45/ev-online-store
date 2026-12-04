package com.evstore.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.evstore.repository.CustomerRepository;

@Component
public class MaintenanceReminderScheduler {

    private final CustomerRepository customerRepo;
    private final MaintenanceReminderService reminderService;

    public MaintenanceReminderScheduler(CustomerRepository customerRepo,
                                        MaintenanceReminderService reminderService) {
        this.customerRepo = customerRepo;
        this.reminderService = reminderService;
    }

    // Runs every 10 seconds — checks every customer.
    @Scheduled(fixedDelay = 5000)
    public void checkReminders() {
    	System.out.println(">>> Scheduler tick: checking " + customerRepo.count() + " customers");
    	 customerRepo.findAll().forEach(c ->
         reminderService.checkAndNotify(c.getId()));
    }
}
