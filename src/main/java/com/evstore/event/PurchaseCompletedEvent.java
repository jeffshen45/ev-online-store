package com.evstore.event;

import java.util.List;
import com.evstore.model.Customer;
import com.evstore.model.PurchaseRecord;

public record PurchaseCompletedEvent(Customer customer, List<PurchaseRecord> records) {}
