package com.mittimoney.shared.util;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/** Business days follow the Indian calendar: daily credits, lock-in end dates and the nightly job all use IST. */
public final class IndianTime {

    public static final String ZONE_ID = "Asia/Kolkata";
    public static final ZoneId ZONE = ZoneId.of(ZONE_ID);

    private IndianTime() {
    }

    public static LocalDate today(Clock clock) {
        return LocalDate.now(clock.withZone(ZONE));
    }

    public static LocalDate dateOf(Instant instant) {
        return LocalDate.ofInstant(instant, ZONE);
    }

    public static Instant startOf(LocalDate day) {
        return day.atStartOfDay(ZONE).toInstant();
    }
}
