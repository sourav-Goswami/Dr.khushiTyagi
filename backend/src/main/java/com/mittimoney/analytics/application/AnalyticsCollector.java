package com.mittimoney.analytics.application;

import com.mittimoney.analytics.application.UserAgentClassifier.Environment;
import com.mittimoney.analytics.domain.AnalyticsStore;
import com.mittimoney.analytics.domain.EventType;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.security.AuthenticatedUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * Records what visitors who accepted the analytics notice do. Staff are never recorded, nor are bots. Everything the
 * browser sends is treated as untrusted: unknown event types are dropped, text is length-capped, an offering is
 * resolved from its slug here, and a batch that claims another visitor's session is ignored.
 */
@Service
@RequiredArgsConstructor
public class AnalyticsCollector {

    private static final int MAX_EVENTS_PER_BATCH = 50;
    private static final long MAX_EVENT_AGE_MS = 3_600_000;
    private static final int MAX_DURATION_MS = 6 * 3_600_000;
    private static final Pattern SCREEN = Pattern.compile("^\\d{2,5}x\\d{2,5}$");
    private static final Pattern HOST = Pattern.compile("^[a-z0-9.-]{1,255}$");
    private static final Pattern SLUG = Pattern.compile("^[a-z0-9-]{1,120}$");
    private static final int SLUG_CACHE_SIZE = 5_000;

    /** Where a request came from; the IP is only used to look up a location and is not kept. */
    public record Origin(String ip, String userAgent) {
    }

    /** What the browser knows about the visit, sent with every batch. */
    public record Visit(UUID visitorId, UUID sessionId, String path, String propertySlug, String language,
                        String browserLanguage, String screen, boolean touch, String referrerHost, String utmSource,
                        String utmMedium, String utmCampaign, String landingPath) {
    }

    public record Hit(UUID id, EventType type, String path, String propertySlug, long ageMs) {
    }

    public record Leave(UUID eventId, int durationMs) {
    }

    private final AnalyticsStore store;
    private final PresenceRegistry presence;
    private final UserAgentClassifier classifier;
    private final GeoLocator geo;
    private final PropertyRepository properties;
    private final Clock clock;
    private final Map<String, UUID> propertyBySlug = new ConcurrentHashMap<>();

    /** A batch of events and page-leave timings, plus the session's details. */
    @Transactional
    public void collect(AuthenticatedUser user, Origin origin, Visit visit, List<Hit> hits, List<Leave> leaves) {
        if (isStaff(user)) {
            return;
        }
        Environment env = classifier.classify(origin.userAgent(), visit.touch());
        if (env.bot()) {
            return;
        }
        Instant now = clock.instant();
        GeoLocator.Location location = geo.locate(origin.ip());
        UUID userId = user == null ? null : user.id();
        String referrer = host(visit.referrerHost());
        String utmSource = cap(visit.utmSource(), 120);
        Optional<UUID> owner = store.upsertSession(new AnalyticsStore.NewSession(visit.sessionId(), visit.visitorId(), userId,
                now, env.deviceType(), env.deviceModel(), env.os(), env.osVersion(), env.browser(), env.browserVersion(),
                location.countryCode(), location.country(), location.region(), location.city(), language(visit.language()),
                cap(visit.browserLanguage(), 20), screen(visit.screen()), TrafficSources.classify(utmSource, referrer),
                referrer, utmSource, cap(visit.utmMedium(), 120), cap(visit.utmCampaign(), 120), path(visit.landingPath())));
        if (owner.isEmpty() || !owner.get().equals(visit.visitorId())) {
            return;
        }

        int pageViews = 0;
        for (Hit hit : hits.stream().limit(MAX_EVENTS_PER_BATCH).toList()) {
            if (hit.id() == null || hit.type() == null) {
                continue;
            }
            Instant at = now.minusMillis(Math.clamp(hit.ageMs(), 0, MAX_EVENT_AGE_MS));
            boolean added = store.insertEvent(hit.id(), visit.sessionId(), visit.visitorId(), userId, hit.type(),
                    path(hit.path()), property(hit.propertySlug()), at);
            if (added && hit.type() == EventType.PAGE_VIEW) {
                pageViews++;
            }
        }
        store.addPageViews(visit.sessionId(), pageViews);
        for (Leave leave : leaves.stream().limit(MAX_EVENTS_PER_BATCH).toList()) {
            if (leave.eventId() != null) {
                store.recordDuration(leave.eventId(), visit.sessionId(), Math.clamp(leave.durationMs(), 0, MAX_DURATION_MS));
            }
        }
        markOnline(userId, visit, env, location, referrer, utmSource, now);
    }

    /** The "still here" signal an open tab sends every 30 s. */
    @Transactional
    public void ping(AuthenticatedUser user, Origin origin, Visit visit) {
        if (isStaff(user)) {
            return;
        }
        Environment env = classifier.classify(origin.userAgent(), visit.touch());
        if (env.bot()) {
            return;
        }
        Instant now = clock.instant();
        store.touchSession(visit.sessionId(), visit.visitorId(), now);
        String referrer = host(visit.referrerHost());
        markOnline(user == null ? null : user.id(), visit, env, geo.locate(origin.ip()), referrer, cap(visit.utmSource(), 120), now);
    }

    /** The tab was closed or hidden: drop off the live view straight away. */
    public void leave(UUID sessionId, UUID visitorId) {
        presence.left(sessionId, visitorId);
    }

    private void markOnline(UUID userId, Visit visit, Environment env, GeoLocator.Location location, String referrer,
                            String utmSource, Instant now) {
        presence.seen(new PresenceRegistry.Presence(visit.sessionId(), visit.visitorId(), userId, path(visit.path()),
                property(visit.propertySlug()), now, now, env.deviceType(), env.deviceModel(), env.os(), env.browser(),
                location.country(), location.region(), location.city(), language(visit.language()),
                TrafficSources.classify(utmSource, referrer)));
    }

    /** The offering a page is about, from its slug. Found slugs are cached; a miss is looked up again next time. */
    private UUID property(String slug) {
        if (slug == null || !SLUG.matcher(slug).matches()) {
            return null;
        }
        UUID cached = propertyBySlug.get(slug);
        if (cached != null) {
            return cached;
        }
        if (propertyBySlug.size() > SLUG_CACHE_SIZE) {
            propertyBySlug.clear();
        }
        Optional<UUID> found = properties.findBySlug(slug).map(Property::getId);
        found.ifPresent(id -> propertyBySlug.put(slug, id));
        return found.orElse(null);
    }

    private static boolean isStaff(AuthenticatedUser user) {
        return user != null && user.isStaff();
    }

    private static String path(String path) {
        if (path == null || !path.startsWith("/")) {
            return "/";
        }
        String clean = path.split("[?#]", 2)[0];
        return clean.length() > 255 ? clean.substring(0, 255) : clean;
    }

    private static String language(String language) {
        return "hi".equals(language) || "en".equals(language) ? language : null;
    }

    private static String screen(String screen) {
        return screen != null && SCREEN.matcher(screen).matches() ? screen : null;
    }

    private static String host(String host) {
        if (host == null) {
            return null;
        }
        String clean = host.trim().toLowerCase(Locale.ROOT);
        return HOST.matcher(clean).matches() ? clean : null;
    }

    private static String cap(String value, int max) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.length() > max ? trimmed.substring(0, max) : trimmed;
    }
}
