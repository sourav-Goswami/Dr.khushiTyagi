package com.mittimoney.analytics.web;

import com.mittimoney.analytics.domain.AnalyticsFilter;
import com.mittimoney.analytics.domain.Audience;
import com.mittimoney.analytics.domain.DeviceType;
import com.mittimoney.shared.util.IndianTime;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Dashboard query parameters. {@code from} / {@code to} are inclusive calendar days in India time (never past
 * today); without them the window is the last 7 days.
 */
public record AnalyticsParams(@DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                              @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                              UUID propertyId, Audience audience, DeviceType device, String os, String browser,
                              String country, String region, String city, String source, String language) {

    private static final LocalDate EARLIEST = LocalDate.of(2020, 1, 1);

    public AnalyticsFilter toFilter(Clock clock) {
        LocalDate today = IndianTime.today(clock);
        LocalDate last = to == null || to.isAfter(today) ? today : to;
        LocalDate first = from == null ? last.minusDays(6) : from.isBefore(EARLIEST) ? EARLIEST : from;
        if (first.isAfter(last)) {
            LocalDate swap = first;
            first = last;
            last = swap;
        }
        return new AnalyticsFilter(IndianTime.startOf(first), IndianTime.startOf(last.plusDays(1)), propertyId, audience,
                device, os, browser, country, region, city, source, language);
    }
}
