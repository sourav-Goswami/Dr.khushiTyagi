package com.mittimoney.shared.security;

import com.mittimoney.shared.error.TooManyRequestsException;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Small in-memory sliding-window limiter for abuse-prone public endpoints (login, sign-up, lead forms).
 * Good enough for a single instance; swap for a shared store if the API is ever scaled out.
 */
@Component
public class RateLimiter {

    private static final int MAX_TRACKED_KEYS = 50_000;

    private final Map<String, Deque<Instant>> attempts = new ConcurrentHashMap<>();
    private final Clock clock;

    public RateLimiter(Clock clock) {
        this.clock = clock;
    }

    public void check(String key, int maxAttempts, Duration window) {
        if (attempts.size() > MAX_TRACKED_KEYS) {
            attempts.clear();
        }
        Instant now = clock.instant();
        Deque<Instant> timestamps = attempts.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(now.minus(window))) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxAttempts) {
                throw new TooManyRequestsException();
            }
            timestamps.addLast(now);
        }
    }

    public void reset(String key) {
        attempts.remove(key);
    }
}
