package com.mittimoney.analytics.domain;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * What a dashboard query looks at: a time window plus optional narrowing by offering, audience and the visitor's
 * device, location, language or traffic source. {@link #where} turns it into SQL over events {@code e} joined to
 * their sessions {@code s}; values always travel as bind parameters.
 */
public record AnalyticsFilter(Instant from, Instant to, UUID propertyId, Audience audience, DeviceType deviceType,
                              String os, String browser, String country, String region, String city, String source,
                              String language) {

    public AnalyticsFilter {
        audience = audience == null ? Audience.ALL : audience;
    }

    public static AnalyticsFilter between(Instant from, Instant to) {
        return new AnalyticsFilter(from, to, null, null, null, null, null, null, null, null, null, null);
    }

    public Duration length() {
        return Duration.between(from, to);
    }

    /** The same filter over the window of equal length just before this one (for "vs previous period"). */
    public AnalyticsFilter previous() {
        return new AnalyticsFilter(from.minus(length()), from, propertyId, audience, deviceType, os, browser, country,
                region, city, source, language);
    }

    public AnalyticsFilter withWindow(Instant newFrom, Instant newTo) {
        return new AnalyticsFilter(newFrom, newTo, propertyId, audience, deviceType, os, browser, country, region,
                city, source, language);
    }

    /** SQL conditions (without {@code WHERE}) and the parameters they bind. */
    public Clause where() {
        Map<String, Object> params = new HashMap<>();
        StringBuilder sql = new StringBuilder("e.occurred_at >= :from AND e.occurred_at < :to");
        params.put("from", Timestamp.from(from));
        params.put("to", Timestamp.from(to));
        if (propertyId != null) {
            sql.append(" AND e.property_id = :propertyId");
            params.put("propertyId", propertyId);
        }
        if (audience == Audience.INVESTORS) {
            sql.append(" AND e.user_id IS NOT NULL");
        } else if (audience == Audience.GUESTS) {
            sql.append(" AND e.user_id IS NULL");
        }
        if (deviceType != null) {
            sql.append(" AND s.device_type = :deviceType");
            params.put("deviceType", deviceType.name());
        }
        equal(sql, params, "s.os", "os", os);
        equal(sql, params, "s.browser", "browser", browser);
        equal(sql, params, "s.country", "country", country);
        equal(sql, params, "s.region", "region", region);
        equal(sql, params, "s.city", "city", city);
        equal(sql, params, "s.source", "source", source);
        equal(sql, params, "s.language", "language", language);
        return new Clause(sql.toString(), params);
    }

    private static void equal(StringBuilder sql, Map<String, Object> params, String column, String name, String value) {
        if (value != null && !value.isBlank()) {
            sql.append(" AND ").append(column).append(" = :").append(name);
            params.put(name, value);
        }
    }

    public record Clause(String sql, Map<String, Object> params) {
    }
}
