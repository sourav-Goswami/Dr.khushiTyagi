package com.mittimoney.payment.infrastructure;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;

@ConfigurationProperties("app.payments.razorpay")
public record RazorpayProperties(boolean enabled, String keyId, String keySecret, BigDecimal maxAmount) {
}
