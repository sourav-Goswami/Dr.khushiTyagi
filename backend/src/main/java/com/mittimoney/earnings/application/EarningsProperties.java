package com.mittimoney.earnings.application;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;

/**
 * @param maxCatchUpDays how far back the job fills missed days after downtime
 * @param minWithdrawal smallest amount an investor may withdraw
 */
@ConfigurationProperties("app.earnings")
public record EarningsProperties(int maxCatchUpDays, BigDecimal minWithdrawal) {
}
