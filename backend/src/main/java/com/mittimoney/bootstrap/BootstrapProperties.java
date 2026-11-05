package com.mittimoney.bootstrap;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * First-run settings. The admin is created only if no admin exists yet; demo data is seeded only into an
 * empty catalogue, and demo login accounts only when {@code demoPassword} is set.
 */
@ConfigurationProperties("app.bootstrap")
public record BootstrapProperties(String adminEmail, String adminPassword, String adminName, boolean seedDemoData,
                                  String demoPassword) {
}
