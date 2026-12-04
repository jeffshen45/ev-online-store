package com.evstore.config;
import com.stripe.Stripe;
import jakarta.annotation.PostConstruct;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Configuration

public class ConfigPayment {
	
	private static final Logger log =
	        LoggerFactory.getLogger(ConfigPayment.class);
	
	@Value("${stripe.api.key:}")
	private String stripeApiKey;

	@PostConstruct
	public void init() {
	    if (stripeApiKey == null || stripeApiKey.isBlank()) {
	        log.warn("Stripe API key not configured — payments will fail.");
	        return;
	    }
	    Stripe.apiKey = stripeApiKey;
	}
}
