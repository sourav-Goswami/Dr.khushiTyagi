package com.mittimoney.shared.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The escrow account investors transfer funds to. Public contact details live in the admin-edited site content
 * ({@code site} module), not here.
 */
@ConfigurationProperties("app.company")
public record CompanyProperties(String bankAccountName, String bankAccountNumber, String bankIfsc, String bankName) {
}
