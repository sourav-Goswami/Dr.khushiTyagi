package com.mittimoney.analytics.application;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Analytics settings. {@code geoipDatabase} is the path to a MaxMind-format city database (the free DB-IP "IP to
 * City Lite"); without it visits are still recorded, just without a location.
 */
@ConfigurationProperties("app.analytics")
public record AnalyticsProperties(String geoipDatabase) {
}
