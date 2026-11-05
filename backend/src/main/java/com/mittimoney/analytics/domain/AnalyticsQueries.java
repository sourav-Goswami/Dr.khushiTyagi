package com.mittimoney.analytics.domain;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Read side of analytics. Every query filters events {@code e} joined to their sessions {@code s} through
 * {@link AnalyticsFilter#where()}; offering subscriptions come from {@code investments} for the same window.
 */
@Repository
@RequiredArgsConstructor
public class AnalyticsQueries {

    private static final String EVENTS = "analytics_events e JOIN analytics_sessions s ON s.id = e.session_id";
    private static final String COVER_IMAGE =
            "(SELECT i.url FROM property_images i WHERE i.property_id = p.id ORDER BY i.sort_order, i.created_at LIMIT 1)";

    /** Breakdown dimensions an admin can group by, and the column each one reads. */
    private static final Map<String, String> DIMENSIONS = Map.ofEntries(
            Map.entry("device", "s.device_type"), Map.entry("os", "s.os"), Map.entry("browser", "s.browser"),
            Map.entry("country", "s.country"), Map.entry("region", "s.region"), Map.entry("city", "s.city"),
            Map.entry("source", "s.source"), Map.entry("language", "s.language"), Map.entry("landing", "s.landing_path"),
            Map.entry("campaign", "s.utm_campaign"), Map.entry("page", "e.path"));

    private final JdbcClient jdbc;

    public static boolean isDimension(String name) {
        return DIMENSIONS.containsKey(name);
    }

    // ------------------------------------------------------------------ totals & trend

    public record Totals(long visitors, long sessions, long pageViews, long investors, long propertyViews,
                         long investStarts, long calculatorUses, long leads, long signUps, double avgPageSeconds,
                         double avgSessionSeconds, double bounceRate) {
    }

    public Totals totals(AnalyticsFilter filter) {
        var where = filter.where();
        var counts = jdbc.sql("""
                        SELECT COUNT(DISTINCT e.visitor_id) visitors, COUNT(DISTINCT e.session_id) sessions,
                               COUNT(*) FILTER (WHERE e.type = 'PAGE_VIEW') page_views,
                               COUNT(DISTINCT e.user_id) investors,
                               COUNT(*) FILTER (WHERE e.type = 'PAGE_VIEW' AND e.property_id IS NOT NULL) property_views,
                               COUNT(*) FILTER (WHERE e.type = 'INVEST_START') invest_starts,
                               COUNT(*) FILTER (WHERE e.type = 'CALCULATOR_USED') calculator_uses,
                               COUNT(*) FILTER (WHERE e.type = 'LEAD_SUBMITTED') leads,
                               COUNT(*) FILTER (WHERE e.type = 'SIGN_UP') sign_ups,
                               COALESCE(AVG(e.duration_ms) FILTER (WHERE e.type = 'PAGE_VIEW'), 0) / 1000.0 avg_page_seconds
                        FROM %s WHERE %s
                        """.formatted(EVENTS, where.sql()))
                .params(where.params())
                .query((rs, i) -> new long[]{rs.getLong("visitors"), rs.getLong("sessions"), rs.getLong("page_views"),
                        rs.getLong("investors"), rs.getLong("property_views"), rs.getLong("invest_starts"),
                        rs.getLong("calculator_uses"), rs.getLong("leads"), rs.getLong("sign_ups"),
                        Double.doubleToLongBits(rs.getDouble("avg_page_seconds"))})
                .single();
        var sessions = jdbc.sql("""
                        SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (ss.last_seen_at - ss.started_at))), 0) avg_seconds,
                               COALESCE(AVG(CASE WHEN ss.page_views <= 1 THEN 1.0 ELSE 0.0 END), 0) bounce
                        FROM analytics_sessions ss
                        WHERE ss.id IN (SELECT e.session_id FROM %s WHERE %s)
                        """.formatted(EVENTS, where.sql()))
                .params(where.params())
                .query((rs, i) -> new double[]{rs.getDouble("avg_seconds"), rs.getDouble("bounce")})
                .single();
        return new Totals(counts[0], counts[1], counts[2], counts[3], counts[4], counts[5], counts[6], counts[7], counts[8],
                Double.longBitsToDouble(counts[9]), sessions[0], sessions[1]);
    }

    public record Point(LocalDateTime bucket, long visitors, long pageViews, long investors) {
    }

    /** Visitors / page views / investors per {@code unit} (hour, day, week, month) in India time, gaps filled. */
    public List<Point> series(AnalyticsFilter filter, String unit) {
        var where = filter.where();
        Map<String, Object> params = new HashMap<>(where.params());
        params.put("unit", unit);
        return jdbc.sql("""
                        WITH buckets AS (
                            SELECT generate_series(
                                date_trunc(:unit, CAST(:from AS timestamptz) AT TIME ZONE 'Asia/Kolkata'),
                                date_trunc(:unit, (CAST(:to AS timestamptz) - INTERVAL '1 second') AT TIME ZONE 'Asia/Kolkata'),
                                CAST('1 ' || :unit AS interval)) AS bucket),
                        counts AS (
                            SELECT date_trunc(:unit, e.occurred_at AT TIME ZONE 'Asia/Kolkata') bucket,
                                   COUNT(DISTINCT e.visitor_id) visitors,
                                   COUNT(*) FILTER (WHERE e.type = 'PAGE_VIEW') page_views,
                                   COUNT(DISTINCT e.user_id) investors
                            FROM %s WHERE %s GROUP BY 1)
                        SELECT b.bucket, COALESCE(c.visitors, 0) visitors, COALESCE(c.page_views, 0) page_views,
                               COALESCE(c.investors, 0) investors
                        FROM buckets b LEFT JOIN counts c ON c.bucket = b.bucket
                        ORDER BY b.bucket
                        """.formatted(EVENTS, where.sql()))
                .params(params)
                .query((rs, i) -> new Point(rs.getTimestamp("bucket").toLocalDateTime(), rs.getLong("visitors"),
                        rs.getLong("page_views"), rs.getLong("investors")))
                .list();
    }

    // ------------------------------------------------------------------ offerings

    public record PropertyRow(UUID id, String name, String slug, String status, String locality, String city,
                              String imageUrl, long views, long visitors, long investors, double avgSeconds,
                              long investStarts, long calculatorUses, long subscriptions, long confirmed,
                              BigDecimal confirmedAmount) {
    }

    /** Every offering that is public or was looked at, with its interest and subscriptions in the window. */
    public List<PropertyRow> properties(AnalyticsFilter filter) {
        var where = filter.where();
        String onlyOne = filter.propertyId() == null ? "" : " AND p.id = :propertyId";
        return jdbc.sql("""
                        SELECT p.id, p.name, p.slug, p.status, p.locality, p.city, %s image_url,
                               COALESCE(v.views, 0) views, COALESCE(v.visitors, 0) visitors, COALESCE(v.investors, 0) investors,
                               COALESCE(v.avg_seconds, 0) avg_seconds, COALESCE(v.invest_starts, 0) invest_starts,
                               COALESCE(v.calculator_uses, 0) calculator_uses, COALESCE(i.subs, 0) subs,
                               COALESCE(i.confirmed, 0) confirmed, COALESCE(i.confirmed_amount, 0) confirmed_amount
                        FROM properties p
                        LEFT JOIN (
                            SELECT e.property_id,
                                   COUNT(*) FILTER (WHERE e.type = 'PAGE_VIEW') views,
                                   COUNT(DISTINCT e.visitor_id) FILTER (WHERE e.type = 'PAGE_VIEW') visitors,
                                   COUNT(DISTINCT e.user_id) FILTER (WHERE e.type = 'PAGE_VIEW') investors,
                                   AVG(e.duration_ms) FILTER (WHERE e.type = 'PAGE_VIEW') / 1000.0 avg_seconds,
                                   COUNT(*) FILTER (WHERE e.type = 'INVEST_START') invest_starts,
                                   COUNT(*) FILTER (WHERE e.type = 'CALCULATOR_USED') calculator_uses
                            FROM %s WHERE %s AND e.property_id IS NOT NULL
                            GROUP BY e.property_id) v ON v.property_id = p.id
                        LEFT JOIN (
                            SELECT property_id, COUNT(*) subs, COUNT(*) FILTER (WHERE status = 'CONFIRMED') confirmed,
                                   SUM(amount) FILTER (WHERE status = 'CONFIRMED') confirmed_amount
                            FROM investments WHERE created_at >= :from AND created_at < :to
                            GROUP BY property_id) i ON i.property_id = p.id
                        WHERE (p.status <> 'DRAFT' OR v.views IS NOT NULL)%s
                        ORDER BY views DESC, p.name
                        """.formatted(COVER_IMAGE, EVENTS, where.sql(), onlyOne))
                .params(where.params())
                .query((rs, i) -> new PropertyRow(rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("slug"),
                        rs.getString("status"), rs.getString("locality"), rs.getString("city"), rs.getString("image_url"),
                        rs.getLong("views"), rs.getLong("visitors"), rs.getLong("investors"), rs.getDouble("avg_seconds"),
                        rs.getLong("invest_starts"), rs.getLong("calculator_uses"), rs.getLong("subs"),
                        rs.getLong("confirmed"), rs.getBigDecimal("confirmed_amount")))
                .list();
    }

    /** Page views of each offering across {@code points} equal slices of the window, for sparklines. */
    public Map<UUID, long[]> propertyTrends(AnalyticsFilter filter, int points) {
        var where = filter.where();
        Map<String, Object> params = new HashMap<>(where.params());
        params.put("points", points);
        params.put("step", Math.max(1.0, filter.length().toSeconds() / (double) points));
        Map<UUID, long[]> trends = new HashMap<>();
        jdbc.sql("""
                        SELECT e.property_id,
                               LEAST(:points - 1, FLOOR(EXTRACT(EPOCH FROM (e.occurred_at - CAST(:from AS timestamptz))) / :step))::int slot,
                               COUNT(*) views
                        FROM %s WHERE %s AND e.type = 'PAGE_VIEW' AND e.property_id IS NOT NULL
                        GROUP BY 1, 2
                        """.formatted(EVENTS, where.sql()))
                .params(params)
                .query((ResultSet rs) -> {
                    trends.computeIfAbsent(rs.getObject("property_id", UUID.class), k -> new long[points])
                            [Math.max(0, rs.getInt("slot"))] += rs.getLong("views");
                });
        return trends;
    }

    // ------------------------------------------------------------------ funnel

    /** People at each step, plus the subscriptions behind the last two (all of them, drafts included). */
    public record Funnel(long visitors, long propertyViewers, long investStarters, long subscribers, long confirmedInvestors,
                         long subscriptions, long confirmedSubscriptions, BigDecimal confirmedAmount) {
    }

    public Funnel funnel(AnalyticsFilter filter) {
        var where = filter.where();
        long[] visits = jdbc.sql("""
                        SELECT COUNT(DISTINCT e.visitor_id) FILTER (WHERE e.type = 'PAGE_VIEW') visitors,
                               COUNT(DISTINCT e.visitor_id) FILTER (WHERE e.type = 'PAGE_VIEW' AND e.property_id IS NOT NULL) viewers,
                               COUNT(DISTINCT e.visitor_id) FILTER (WHERE e.type = 'INVEST_START') starters
                        FROM %s WHERE %s
                        """.formatted(EVENTS, where.sql()))
                .params(where.params())
                .query((rs, i) -> new long[]{rs.getLong("visitors"), rs.getLong("viewers"), rs.getLong("starters")})
                .single();
        String onlyOne = filter.propertyId() == null ? "" : " AND property_id = :propertyId";
        return jdbc.sql("""
                        SELECT COUNT(DISTINCT investor_id) subscribers,
                               COUNT(DISTINCT investor_id) FILTER (WHERE status = 'CONFIRMED') confirmed_investors,
                               COUNT(*) subscriptions, COUNT(*) FILTER (WHERE status = 'CONFIRMED') confirmed,
                               COALESCE(SUM(amount) FILTER (WHERE status = 'CONFIRMED'), 0) confirmed_amount
                        FROM investments WHERE created_at >= :from AND created_at < :to%s
                        """.formatted(onlyOne))
                .params(where.params())
                .query((rs, i) -> new Funnel(visits[0], visits[1], visits[2], rs.getLong("subscribers"),
                        rs.getLong("confirmed_investors"), rs.getLong("subscriptions"), rs.getLong("confirmed"),
                        rs.getBigDecimal("confirmed_amount")))
                .single();
    }

    // ------------------------------------------------------------------ investors

    public record InvestorRow(UUID userId, String name, String email, String phone, long sessions, long pageViews,
                              long propertyViews, long properties, long investStarts, long calculatorUses,
                              double propertySeconds, Instant lastSeen, UUID topPropertyId, String topPropertyName,
                              long topPropertyViews, boolean invested) {
    }

    /** Signed-in investors active in the window, with how much interest they showed and in what. */
    public List<InvestorRow> investors(AnalyticsFilter filter) {
        var where = filter.where();
        return jdbc.sql("""
                        WITH ev AS (SELECT e.* FROM %s WHERE %s AND e.user_id IS NOT NULL),
                        agg AS (
                            SELECT user_id, COUNT(DISTINCT session_id) sessions,
                                   COUNT(*) FILTER (WHERE type = 'PAGE_VIEW') page_views,
                                   COUNT(*) FILTER (WHERE type = 'PAGE_VIEW' AND property_id IS NOT NULL) property_views,
                                   COUNT(DISTINCT property_id) properties,
                                   COUNT(*) FILTER (WHERE type = 'INVEST_START') invest_starts,
                                   COUNT(*) FILTER (WHERE type = 'CALCULATOR_USED') calculator_uses,
                                   COALESCE(SUM(duration_ms) FILTER (WHERE property_id IS NOT NULL), 0) / 1000.0 property_seconds,
                                   MAX(occurred_at) last_seen
                            FROM ev GROUP BY user_id),
                        top AS (
                            SELECT DISTINCT ON (user_id) user_id, property_id, COUNT(*) n
                            FROM ev WHERE property_id IS NOT NULL
                            GROUP BY user_id, property_id ORDER BY user_id, n DESC)
                        SELECT a.*, u.full_name, u.email, u.phone, t.property_id top_property_id, p.name top_property_name,
                               COALESCE(t.n, 0) top_views,
                               EXISTS (SELECT 1 FROM investments i WHERE i.investor_id = a.user_id AND i.status = 'CONFIRMED') invested
                        FROM agg a
                        JOIN users u ON u.id = a.user_id
                        LEFT JOIN top t ON t.user_id = a.user_id
                        LEFT JOIN properties p ON p.id = t.property_id
                        ORDER BY a.last_seen DESC
                        """.formatted(EVENTS, where.sql()))
                .params(where.params())
                .query((rs, i) -> new InvestorRow(rs.getObject("user_id", UUID.class), rs.getString("full_name"),
                        rs.getString("email"), rs.getString("phone"), rs.getLong("sessions"), rs.getLong("page_views"),
                        rs.getLong("property_views"), rs.getLong("properties"), rs.getLong("invest_starts"),
                        rs.getLong("calculator_uses"), rs.getDouble("property_seconds"), instant(rs, "last_seen"),
                        rs.getObject("top_property_id", UUID.class), rs.getString("top_property_name"),
                        rs.getLong("top_views"), rs.getBoolean("invested")))
                .list();
    }

    public record Person(UUID id, String name, String email, String phone, String role, Instant joinedAt,
                         Instant lastLoginAt) {
    }

    public Optional<Person> person(UUID userId) {
        return jdbc.sql("SELECT id, full_name, email, phone, role, created_at, last_login_at FROM users WHERE id = ?")
                .param(userId)
                .query((rs, i) -> new Person(rs.getObject("id", UUID.class), rs.getString("full_name"), rs.getString("email"),
                        rs.getString("phone"), rs.getString("role"), instant(rs, "created_at"), instant(rs, "last_login_at")))
                .optional();
    }

    public record Interest(UUID propertyId, String name, String slug, String imageUrl, long views, double seconds,
                           Instant lastAt, long investStarts, long calculatorUses, BigDecimal invested) {
    }

    /** What one investor looked at in the window, with what they have actually invested in each (all time). */
    public List<Interest> interests(UUID userId, Instant from, Instant to) {
        return jdbc.sql("""
                        SELECT p.id, p.name, p.slug, %s image_url,
                               COUNT(*) FILTER (WHERE e.type = 'PAGE_VIEW') views,
                               COALESCE(SUM(e.duration_ms), 0) / 1000.0 seconds, MAX(e.occurred_at) last_at,
                               COUNT(*) FILTER (WHERE e.type = 'INVEST_START') invest_starts,
                               COUNT(*) FILTER (WHERE e.type = 'CALCULATOR_USED') calculator_uses,
                               (SELECT COALESCE(SUM(i.amount), 0) FROM investments i
                                WHERE i.investor_id = :userId AND i.property_id = p.id AND i.status = 'CONFIRMED') invested
                        FROM analytics_events e JOIN properties p ON p.id = e.property_id
                        WHERE e.user_id = :userId AND e.occurred_at >= :from AND e.occurred_at < :to
                        GROUP BY p.id
                        ORDER BY views DESC, last_at DESC
                        """.formatted(COVER_IMAGE))
                .param("userId", userId).param("from", Timestamp.from(from)).param("to", Timestamp.from(to))
                .query((rs, i) -> new Interest(rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("slug"),
                        rs.getString("image_url"), rs.getLong("views"), rs.getDouble("seconds"), instant(rs, "last_at"),
                        rs.getLong("invest_starts"), rs.getLong("calculator_uses"), rs.getBigDecimal("invested")))
                .list();
    }

    // ------------------------------------------------------------------ sessions & events

    public record SessionRow(UUID id, UUID visitorId, UUID userId, String userName, Instant startedAt, Instant lastSeenAt,
                             int pageViews, String deviceType, String deviceModel, String os, String osVersion,
                             String browser, String browserVersion, String country, String region, String city,
                             String language, String screen, String source, String referrerHost, String utmCampaign,
                             String landingPath) {
    }

    private static final String SESSION_COLUMNS = """
            ss.id, ss.visitor_id, ss.user_id, u.full_name, ss.started_at, ss.last_seen_at, ss.page_views, ss.device_type,
            ss.device_model, ss.os, ss.os_version, ss.browser, ss.browser_version, ss.country, ss.region, ss.city,
            ss.language, ss.screen, ss.source, ss.referrer_host, ss.utm_campaign, ss.landing_path""";

    private static SessionRow session(ResultSet rs, int i) throws SQLException {
        return new SessionRow(rs.getObject("id", UUID.class), rs.getObject("visitor_id", UUID.class),
                rs.getObject("user_id", UUID.class), rs.getString("full_name"), instant(rs, "started_at"),
                instant(rs, "last_seen_at"), rs.getInt("page_views"), rs.getString("device_type"), rs.getString("device_model"),
                rs.getString("os"), rs.getString("os_version"), rs.getString("browser"), rs.getString("browser_version"),
                rs.getString("country"), rs.getString("region"), rs.getString("city"), rs.getString("language"),
                rs.getString("screen"), rs.getString("source"), rs.getString("referrer_host"), rs.getString("utm_campaign"),
                rs.getString("landing_path"));
    }

    /** Sessions with activity matching the filter, newest first. */
    public List<SessionRow> sessions(AnalyticsFilter filter, int limit, int offset) {
        var where = filter.where();
        Map<String, Object> params = new HashMap<>(where.params());
        params.put("limit", limit);
        params.put("offset", offset);
        return jdbc.sql("""
                        SELECT %s FROM analytics_sessions ss LEFT JOIN users u ON u.id = ss.user_id
                        WHERE ss.id IN (SELECT e.session_id FROM %s WHERE %s)
                        ORDER BY ss.started_at DESC LIMIT :limit OFFSET :offset
                        """.formatted(SESSION_COLUMNS, EVENTS, where.sql()))
                .params(params).query(AnalyticsQueries::session).list();
    }

    public long countSessions(AnalyticsFilter filter) {
        var where = filter.where();
        return jdbc.sql("SELECT COUNT(DISTINCT e.session_id) FROM %s WHERE %s".formatted(EVENTS, where.sql()))
                .params(where.params()).query(Long.class).single();
    }

    /** One investor's sessions that overlap the window, newest first. */
    public List<SessionRow> sessionsOf(UUID userId, Instant from, Instant to, int limit) {
        return jdbc.sql("""
                        SELECT %s FROM analytics_sessions ss LEFT JOIN users u ON u.id = ss.user_id
                        WHERE ss.user_id = :userId AND ss.started_at < :to AND ss.last_seen_at >= :from
                        ORDER BY ss.started_at DESC LIMIT :limit
                        """.formatted(SESSION_COLUMNS))
                .param("userId", userId).param("from", Timestamp.from(from)).param("to", Timestamp.from(to))
                .param("limit", limit)
                .query(AnalyticsQueries::session).list();
    }

    public Optional<SessionRow> session(UUID id) {
        return jdbc.sql("SELECT %s FROM analytics_sessions ss LEFT JOIN users u ON u.id = ss.user_id WHERE ss.id = ?"
                        .formatted(SESSION_COLUMNS))
                .param(id).query(AnalyticsQueries::session).optional();
    }

    public record EventRow(UUID id, UUID sessionId, String type, String path, UUID propertyId, String propertyName,
                           Instant at, Integer durationMs) {
    }

    private static final String EVENT_COLUMNS =
            "x.id, x.session_id, x.type, x.path, x.property_id, p.name property_name, x.occurred_at, x.duration_ms";

    private static EventRow event(ResultSet rs, int i) throws SQLException {
        int duration = rs.getInt("duration_ms");
        return new EventRow(rs.getObject("id", UUID.class), rs.getObject("session_id", UUID.class), rs.getString("type"),
                rs.getString("path"), rs.getObject("property_id", UUID.class), rs.getString("property_name"),
                instant(rs, "occurred_at"), rs.wasNull() ? null : duration);
    }

    public List<EventRow> eventsOfSession(UUID sessionId) {
        return jdbc.sql("""
                        SELECT %s FROM analytics_events x LEFT JOIN properties p ON p.id = x.property_id
                        WHERE x.session_id = ? ORDER BY x.occurred_at
                        """.formatted(EVENT_COLUMNS))
                .param(sessionId).query(AnalyticsQueries::event).list();
    }

    /** One investor's latest activity in the window. */
    public List<EventRow> eventsOfUser(UUID userId, Instant from, Instant to, int limit) {
        return jdbc.sql("""
                        SELECT %s FROM analytics_events x LEFT JOIN properties p ON p.id = x.property_id
                        WHERE x.user_id = :userId AND x.occurred_at >= :from AND x.occurred_at < :to
                        ORDER BY x.occurred_at DESC LIMIT :limit
                        """.formatted(EVENT_COLUMNS))
                .param("userId", userId).param("from", Timestamp.from(from)).param("to", Timestamp.from(to))
                .param("limit", limit)
                .query(AnalyticsQueries::event).list();
    }

    // ------------------------------------------------------------------ breakdowns & filter options

    public record Slice(String value, long visitors, long sessions, long pageViews) {
    }

    /** Visitors grouped by one dimension (see {@link #DIMENSIONS}), largest first. */
    public List<Slice> breakdown(String dimension, AnalyticsFilter filter, int limit) {
        String column = DIMENSIONS.get(dimension);
        if (column == null) {
            throw new IllegalArgumentException("Unknown dimension " + dimension);
        }
        var where = filter.where();
        Map<String, Object> params = new HashMap<>(where.params());
        params.put("limit", limit);
        String pageViewsOnly = "page".equals(dimension) ? " AND e.type = 'PAGE_VIEW'" : "";
        return jdbc.sql("""
                        SELECT COALESCE(%s, '') AS value, COUNT(DISTINCT e.visitor_id) visitors,
                               COUNT(DISTINCT e.session_id) sessions, COUNT(*) FILTER (WHERE e.type = 'PAGE_VIEW') page_views
                        FROM %s WHERE %s%s
                        GROUP BY 1 ORDER BY visitors DESC, page_views DESC LIMIT :limit
                        """.formatted(column, EVENTS, where.sql(), pageViewsOnly))
                .params(params)
                .query((rs, i) -> new Slice(rs.getString("value"), rs.getLong("visitors"), rs.getLong("sessions"),
                        rs.getLong("page_views")))
                .list();
    }

    /** The values seen for each filterable dimension, for the dashboard's filter menus. */
    public Map<String, List<String>> filterOptions() {
        Map<String, List<String>> options = new HashMap<>();
        for (String column : List.of("os", "browser", "country", "region", "city", "source", "language")) {
            options.put(column, jdbc.sql("""
                            SELECT %1$s FROM analytics_sessions WHERE %1$s IS NOT NULL AND %1$s <> ''
                            GROUP BY %1$s ORDER BY COUNT(*) DESC LIMIT 100
                            """.formatted(column))
                    .query(String.class).list());
        }
        return options;
    }

    // ------------------------------------------------------------------ live

    public record Minute(LocalDateTime minute, long pageViews, long visitors) {
    }

    /** Activity per minute since {@code from} (India time), gaps filled — the live view's pulse. */
    public List<Minute> minutes(Instant from, Instant to) {
        return jdbc.sql("""
                        WITH buckets AS (
                            SELECT generate_series(date_trunc('minute', CAST(:from AS timestamptz) AT TIME ZONE 'Asia/Kolkata'),
                                                   date_trunc('minute', CAST(:to AS timestamptz) AT TIME ZONE 'Asia/Kolkata'),
                                                   INTERVAL '1 minute') AS minute),
                        counts AS (
                            SELECT date_trunc('minute', occurred_at AT TIME ZONE 'Asia/Kolkata') AS minute,
                                   COUNT(*) FILTER (WHERE type = 'PAGE_VIEW') page_views, COUNT(DISTINCT visitor_id) visitors
                            FROM analytics_events WHERE occurred_at >= :from AND occurred_at <= :to GROUP BY 1)
                        SELECT b.minute, COALESCE(c.page_views, 0) page_views, COALESCE(c.visitors, 0) visitors
                        FROM buckets b LEFT JOIN counts c ON c.minute = b.minute ORDER BY b.minute
                        """)
                .param("from", Timestamp.from(from)).param("to", Timestamp.from(to))
                .query((rs, i) -> new Minute(rs.getTimestamp("minute").toLocalDateTime(), rs.getLong("page_views"),
                        rs.getLong("visitors")))
                .list();
    }

    public Map<UUID, String> userNames(Collection<UUID> ids) {
        return names("SELECT id, full_name AS name FROM users WHERE id IN (:ids)", ids);
    }

    public Map<UUID, String> propertyNames(Collection<UUID> ids) {
        return names("SELECT id, name FROM properties WHERE id IN (:ids)", ids);
    }

    private Map<UUID, String> names(String sql, Collection<UUID> ids) {
        Map<UUID, String> names = new HashMap<>();
        if (!ids.isEmpty()) {
            jdbc.sql(sql).param("ids", Set.copyOf(ids))
                    .query((ResultSet rs) -> {
                        names.put(rs.getObject("id", UUID.class), rs.getString("name"));
                    });
        }
        return names;
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }
}
