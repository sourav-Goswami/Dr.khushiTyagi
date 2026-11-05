package com.mittimoney.investment.application;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/** How long units stay reserved for a subscription that hasn't been paid. */
@ConfigurationProperties("app.investments")
public record InvestmentProperties(Duration reservationTtl) {
}
