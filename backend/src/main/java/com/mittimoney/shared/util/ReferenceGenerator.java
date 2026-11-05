package com.mittimoney.shared.util;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Year;

/** Human-friendly, unique references such as {@code MM-INV-2026-001042}. */
@Component
@RequiredArgsConstructor
public class ReferenceGenerator {

    private final JdbcClient jdbcClient;
    private final Clock clock;

    public String next(String prefix) {
        long sequence = jdbcClient.sql("SELECT nextval('reference_seq')").query(Long.class).single();
        return "MM-%s-%d-%06d".formatted(prefix, Year.now(clock).getValue(), sequence);
    }
}
