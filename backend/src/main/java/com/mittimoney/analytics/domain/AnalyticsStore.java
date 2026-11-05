package com.mittimoney.analytics.domain;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Writes visits. Every write is idempotent, so a browser re-sending a batch never double counts. */
@Repository
@RequiredArgsConstructor
public class AnalyticsStore {

    private final JdbcClient jdbc;

    /** Everything known about a session when it starts: who, on what, from where, arriving how. */
    public record NewSession(UUID id, UUID visitorId, UUID userId, Instant at, DeviceType deviceType, String deviceModel,
                             String os, String osVersion, String browser, String browserVersion, String countryCode,
                             String country, String region, String city, String language, String browserLanguage,
                             String screen, String source, String referrerHost, String utmSource, String utmMedium,
                             String utmCampaign, String landingPath) {
    }

    /**
     * Creates the session, or refreshes when it was last seen, who it belongs to once they sign in, and the site
     * language. Returns the visitor the session belongs to, so a caller can refuse batches that claim someone
     * else's session.
     */
    public Optional<UUID> upsertSession(NewSession s) {
        jdbc.sql("""
                        INSERT INTO analytics_sessions (id, visitor_id, user_id, started_at, last_seen_at, device_type, device_model,
                            os, os_version, browser, browser_version, country_code, country, region, city, language,
                            browser_language, screen, source, referrer_host, utm_source, utm_medium, utm_campaign, landing_path)
                        VALUES (:id, :visitorId, :userId, :at, :at, :deviceType, :deviceModel, :os, :osVersion, :browser,
                            :browserVersion, :countryCode, :country, :region, :city, :language, :browserLanguage, :screen,
                            :source, :referrerHost, :utmSource, :utmMedium, :utmCampaign, :landingPath)
                        ON CONFLICT (id) DO UPDATE SET
                            last_seen_at = GREATEST(analytics_sessions.last_seen_at, EXCLUDED.last_seen_at),
                            user_id      = COALESCE(EXCLUDED.user_id, analytics_sessions.user_id),
                            language     = COALESCE(EXCLUDED.language, analytics_sessions.language)
                        WHERE analytics_sessions.visitor_id = EXCLUDED.visitor_id
                        """)
                .param("id", s.id()).param("visitorId", s.visitorId()).param("userId", s.userId())
                .param("at", Timestamp.from(s.at())).param("deviceType", s.deviceType().name())
                .param("deviceModel", s.deviceModel()).param("os", s.os()).param("osVersion", s.osVersion())
                .param("browser", s.browser()).param("browserVersion", s.browserVersion())
                .param("countryCode", s.countryCode()).param("country", s.country()).param("region", s.region())
                .param("city", s.city()).param("language", s.language()).param("browserLanguage", s.browserLanguage())
                .param("screen", s.screen()).param("source", s.source()).param("referrerHost", s.referrerHost())
                .param("utmSource", s.utmSource()).param("utmMedium", s.utmMedium()).param("utmCampaign", s.utmCampaign())
                .param("landingPath", s.landingPath())
                .update();
        return jdbc.sql("SELECT visitor_id FROM analytics_sessions WHERE id = ?").param(s.id()).query(UUID.class).optional();
    }

    /** Records an event once; returns whether it was new. */
    public boolean insertEvent(UUID id, UUID sessionId, UUID visitorId, UUID userId, EventType type, String path,
                               UUID propertyId, Instant at) {
        return jdbc.sql("""
                        INSERT INTO analytics_events (id, session_id, visitor_id, user_id, type, path, property_id, occurred_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT (id) DO NOTHING
                        """)
                .params(id, sessionId, visitorId, userId, type.name(), path, propertyId, Timestamp.from(at))
                .update() == 1;
    }

    public void addPageViews(UUID sessionId, int count) {
        if (count > 0) {
            jdbc.sql("UPDATE analytics_sessions SET page_views = page_views + ? WHERE id = ?").params(count, sessionId).update();
        }
    }

    /** Time spent on a page, reported when the visitor leaves it; only the longest report counts. */
    public void recordDuration(UUID eventId, UUID sessionId, int durationMs) {
        jdbc.sql("""
                        UPDATE analytics_events SET duration_ms = GREATEST(COALESCE(duration_ms, 0), ?)
                        WHERE id = ? AND session_id = ? AND type = 'PAGE_VIEW'
                        """)
                .params(durationMs, eventId, sessionId).update();
    }

    /** Keeps a session's "last seen" current while its tab stays open. */
    public void touchSession(UUID sessionId, UUID visitorId, Instant at) {
        jdbc.sql("UPDATE analytics_sessions SET last_seen_at = GREATEST(last_seen_at, ?) WHERE id = ? AND visitor_id = ?")
                .params(Timestamp.from(at), sessionId, visitorId).update();
    }
}
