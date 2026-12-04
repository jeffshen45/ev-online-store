package com.evstore.event;

import java.util.List;
import com.evstore.model.Customer;
import com.evstore.dto.MaintenanceReminderResponse;

public record MaintenanceReminderEvent(
        Customer customer,
        List<MaintenanceReminderResponse> dueReminders) {}
