package com.mittimoney.backup.application;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.EnumSet;
import java.util.Set;

/**
 * When backups run and where they go. {@code bucket} null means the bucket the site's files use; {@code prefix} is
 * the folder inside it ("backups/"); {@code keep} is how many backups stay there — older ones are deleted after each
 * successful backup.
 */
public record BackupSettings(boolean enabled, LocalTime runAt, Set<DayOfWeek> days, String bucket, String prefix, int keep) {

    static int mask(Set<DayOfWeek> days) {
        return days.stream().mapToInt(d -> 1 << (d.getValue() - 1)).reduce(0, (a, b) -> a | b);
    }

    static Set<DayOfWeek> days(int mask) {
        Set<DayOfWeek> days = EnumSet.noneOf(DayOfWeek.class);
        for (DayOfWeek day : DayOfWeek.values()) {
            if ((mask & (1 << (day.getValue() - 1))) != 0) {
                days.add(day);
            }
        }
        return days;
    }
}
