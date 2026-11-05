package com.mittimoney.analytics.application;

import com.mittimoney.analytics.domain.DeviceType;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Who has the site open right now. Each open tab reports in every 30 s; a session not heard from for
 * {@link #ONLINE_WINDOW} has left. Kept in memory — fine for one API instance, and it simply refills after a restart.
 */
@Component
public class PresenceRegistry {

    public static final Duration ONLINE_WINDOW = Duration.ofSeconds(90);
    private static final int MAX_SESSIONS = 20_000;

    /** One open session: who, where they are on the site, since when, and on what. */
    public record Presence(UUID sessionId, UUID visitorId, UUID userId, String path, UUID propertyId, Instant pageSince,
                           Instant lastSeen, DeviceType deviceType, String deviceModel, String os, String browser,
                           String country, String region, String city, String language, String source) {
    }

    private final Map<UUID, Presence> sessions = new ConcurrentHashMap<>();
    private final Clock clock;

    public PresenceRegistry(Clock clock) {
        this.clock = clock;
    }

    /** Records a sign of life; the time on the current page restarts only when the page changes. */
    public void seen(Presence update) {
        if (sessions.size() > MAX_SESSIONS) {
            prune();
        }
        sessions.merge(update.sessionId(), update, (old, now) -> old.visitorId().equals(now.visitorId())
                ? withPageSince(now, old.path().equals(now.path()) ? old.pageSince() : now.pageSince())
                : old);
    }

    public void left(UUID sessionId, UUID visitorId) {
        sessions.computeIfPresent(sessionId, (id, p) -> p.visitorId().equals(visitorId) ? null : p);
    }

    /** Everyone online, most recently arrived on their page first. */
    public List<Presence> online() {
        prune();
        return sessions.values().stream().sorted(Comparator.comparing(Presence::pageSince).reversed()).toList();
    }

    private void prune() {
        Instant cutoff = clock.instant().minus(ONLINE_WINDOW);
        sessions.values().removeIf(p -> p.lastSeen().isBefore(cutoff));
    }

    private static Presence withPageSince(Presence p, Instant pageSince) {
        return new Presence(p.sessionId(), p.visitorId(), p.userId(), p.path(), p.propertyId(), pageSince, p.lastSeen(),
                p.deviceType(), p.deviceModel(), p.os(), p.browser(), p.country(), p.region(), p.city(), p.language(), p.source());
    }
}
