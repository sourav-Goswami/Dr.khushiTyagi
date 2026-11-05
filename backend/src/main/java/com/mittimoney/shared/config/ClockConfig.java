package com.mittimoney.shared.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class ClockConfig {

    /** Injected everywhere "now" matters so time-based rules are testable. */
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
