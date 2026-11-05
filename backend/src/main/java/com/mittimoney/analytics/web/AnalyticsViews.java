package com.mittimoney.analytics.web;

import com.mittimoney.analytics.application.PresenceRegistry;
import com.mittimoney.analytics.domain.AnalyticsFilter;
import com.mittimoney.analytics.domain.AnalyticsQueries;
import com.mittimoney.analytics.web.AnalyticsResponses.InvestorStats;
import com.mittimoney.analytics.web.AnalyticsResponses.SessionView;
import com.mittimoney.analytics.web.AnalyticsResponses.Signal;
import com.mittimoney.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Builds the analytics dashboards. {@code full} is true for admins; for managers the technical and marketing
 * details (browser, OS, region, country, source, campaign, guest identities) are left out — see
 * {@link AnalyticsResponses}.
 */
@Component
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AnalyticsViews {

    private static final int TREND_POINTS = 24;
    private static final Duration PULSE = Duration.ofMinutes(30);
    private static final DateTimeFormatter MINUTE = DateTimeFormatter.ofPattern("HH:mm");

    private final AnalyticsQueries queries;
    private final PresenceRegistry presence;
    private final Clock clock;

    // ------------------------------------------------------------------ live

    public AnalyticsResponses.Live live(boolean full) {
        var online = presence.online();
        Set<UUID> userIds = new HashSet<>();
        Set<UUID> propertyIds = new HashSet<>();
        online.forEach(p -> {
            if (p.userId() != null) {
                userIds.add(p.userId());
            }
            if (p.propertyId() != null) {
                propertyIds.add(p.propertyId());
            }
        });
        Map<UUID, String> users = queries.userNames(userIds);
        Map<UUID, String> properties = queries.propertyNames(propertyIds);

        List<AnalyticsResponses.LiveVisitor> visitors = online.stream().map(p -> new AnalyticsResponses.LiveVisitor(
                p.sessionId(), p.userId() != null, p.userId(), users.get(p.userId()), p.path(), p.propertyId(),
                properties.get(p.propertyId()), p.pageSince(), p.lastSeen(), p.deviceType().name(), p.city(), p.language(),
                full ? p.deviceModel() : null, full ? p.os() : null, full ? p.browser() : null, full ? p.region() : null,
                full ? p.country() : null, full ? p.source() : null)).toList();

        Map<String, int[]> byPage = new LinkedHashMap<>();
        Map<String, UUID> pageProperty = new LinkedHashMap<>();
        for (var p : online) {
            String key = p.propertyId() != null ? p.propertyId().toString() : p.path();
            int[] counts = byPage.computeIfAbsent(key, k -> new int[2]);
            counts[0]++;
            if (p.userId() != null) {
                counts[1]++;
            }
            if (!pageProperty.containsKey(key)) {
                pageProperty.put(key, p.propertyId());
            }
        }
        Map<String, String> pagePath = online.stream().collect(Collectors.toMap(
                p -> p.propertyId() != null ? p.propertyId().toString() : p.path(), PresenceRegistry.Presence::path, (a, b) -> a));
        List<AnalyticsResponses.LivePage> pages = byPage.entrySet().stream()
                .map(e -> new AnalyticsResponses.LivePage(pagePath.get(e.getKey()), pageProperty.get(e.getKey()),
                        properties.get(pageProperty.get(e.getKey())), e.getValue()[0], e.getValue()[1]))
                .sorted(Comparator.comparingInt(AnalyticsResponses.LivePage::viewers).reversed())
                .toList();

        Instant now = clock.instant();
        List<AnalyticsResponses.Pulse> pulse = queries.minutes(now.minus(PULSE), now).stream()
                .map(m -> new AnalyticsResponses.Pulse(m.minute().format(MINUTE), m.pageViews(), m.visitors())).toList();
        int investors = (int) online.stream().filter(p -> p.userId() != null).count();
        return new AnalyticsResponses.Live(online.size(), investors, online.size() - investors, visitors, pages, pulse, now);
    }

    // ------------------------------------------------------------------ overview (admin)

    public AnalyticsResponses.Overview overview(AnalyticsFilter filter) {
        String unit = unit(filter);
        DateTimeFormatter label = switch (unit) {
            case "hour" -> DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:00");
            default -> DateTimeFormatter.ISO_LOCAL_DATE;
        };
        var series = queries.series(filter, unit).stream()
                .map(p -> new AnalyticsResponses.Point(p.bucket().format(label), p.visitors(), p.pageViews(), p.investors()))
                .toList();
        var funnel = queries.funnel(filter);
        return new AnalyticsResponses.Overview(queries.totals(filter), queries.totals(filter.previous()), unit, series, funnel,
                new AnalyticsResponses.Subscriptions(funnel.subscriptions(), funnel.confirmedSubscriptions(), funnel.confirmedAmount()));
    }

    /** Chart granularity that keeps a window readable: hours for a day or two, then days, weeks, months. */
    private static String unit(AnalyticsFilter filter) {
        long days = filter.length().toDays();
        return days <= 2 ? "hour" : days <= 120 ? "day" : days <= 730 ? "week" : "month";
    }

    // ------------------------------------------------------------------ offerings

    public AnalyticsResponses.Properties properties(AnalyticsFilter filter) {
        Map<UUID, long[]> trends = queries.propertyTrends(filter, TREND_POINTS);
        var rows = queries.properties(filter).stream().map(p -> new AnalyticsResponses.PropertyStats(p.id(), p.name(),
                p.slug(), p.status(), p.locality(), p.city(), p.imageUrl(), p.views(), p.visitors(), p.investors(),
                p.avgSeconds(), p.investStarts(), p.calculatorUses(), p.subscriptions(), p.confirmed(), p.confirmedAmount(),
                p.visitors() == 0 ? 0 : Math.min(1.0, (double) p.subscriptions() / p.visitors()),
                trends.getOrDefault(p.id(), new long[TREND_POINTS]))).toList();
        return new AnalyticsResponses.Properties(rows, queries.funnel(filter));
    }

    // ------------------------------------------------------------------ investors

    public List<InvestorStats> investors(AnalyticsFilter filter) {
        Set<UUID> online = onlineUsers();
        return queries.investors(filter).stream()
                .map(row -> stats(row, online.contains(row.userId())))
                .sorted(Comparator.comparingInt(InvestorStats::score).reversed().thenComparing(InvestorStats::lastSeen,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    public AnalyticsResponses.InvestorDetail investor(UUID userId, AnalyticsFilter window, boolean full) {
        var person = queries.person(userId).filter(p -> "INVESTOR".equals(p.role()))
                .orElseThrow(() -> new NotFoundException("Investor"));
        AnalyticsFilter mine = AnalyticsFilter.between(window.from(), window.to());
        var row = queries.investors(mine).stream().filter(r -> r.userId().equals(userId)).findFirst().orElse(null);
        var live = presence.online().stream().filter(p -> userId.equals(p.userId())).findFirst();
        InvestorStats stats = row == null ? null : stats(row, live.isPresent());
        var sessions = queries.sessionsOf(userId, window.from(), window.to(), 50).stream().map(s -> session(s, full)).toList();
        var timeline = queries.eventsOfUser(userId, window.from(), window.to(), 300).stream().map(AnalyticsViews::item).toList();
        return new AnalyticsResponses.InvestorDetail(person, stats, queries.interests(userId, window.from(), window.to()),
                sessions, timeline, live.isPresent(), live.map(PresenceRegistry.Presence::path).orElse(null));
    }

    /**
     * Interest score: each offering view counts 1, a calculator run 2, opening the invest flow 4, plus a point per
     * minute spent on offering pages (up to 30). Hot from 12, warm from 5.
     */
    private static InvestorStats stats(AnalyticsQueries.InvestorRow r, boolean online) {
        int score = (int) Math.min(Integer.MAX_VALUE, r.propertyViews() + 2 * r.calculatorUses() + 4 * r.investStarts()
                + Math.min(30, (long) (r.propertySeconds() / 60)));
        Signal signal = score >= 12 ? Signal.HOT : score >= 5 ? Signal.WARM : Signal.BROWSING;
        return new InvestorStats(r.userId(), r.name(), r.email(), r.phone(), r.sessions(), r.pageViews(), r.propertyViews(),
                r.properties(), r.investStarts(), r.calculatorUses(), r.propertySeconds(), r.lastSeen(), r.topPropertyId(),
                r.topPropertyName(), r.topPropertyViews(), r.invested(), score, signal, online);
    }

    private Set<UUID> onlineUsers() {
        return presence.online().stream().map(PresenceRegistry.Presence::userId).filter(Objects::nonNull)
                .collect(Collectors.toSet());
    }

    // ------------------------------------------------------------------ admin: audience, sessions, options

    public AnalyticsResponses.Breakdown breakdown(String dimension, AnalyticsFilter filter) {
        if (!AnalyticsQueries.isDimension(dimension)) {
            throw new NotFoundException("Dimension");
        }
        return new AnalyticsResponses.Breakdown(dimension, queries.breakdown(dimension, filter, 50));
    }

    public AnalyticsResponses.SessionPage sessions(AnalyticsFilter filter, int page, int size) {
        int safeSize = Math.clamp(size, 1, 100);
        int safePage = Math.max(0, page);
        long total = queries.countSessions(filter);
        var content = queries.sessions(filter, safeSize, safePage * safeSize).stream().map(s -> session(s, true)).toList();
        return new AnalyticsResponses.SessionPage(content, safePage, safeSize, total, (int) Math.ceil(total / (double) safeSize));
    }

    public AnalyticsResponses.SessionDetail session(UUID id) {
        var session = queries.session(id).orElseThrow(() -> new NotFoundException("Session"));
        return new AnalyticsResponses.SessionDetail(session(session, true),
                queries.eventsOfSession(id).stream().map(AnalyticsViews::item).toList());
    }

    public AnalyticsResponses.FilterOptions options(AnalyticsFilter filter) {
        var properties = queries.properties(AnalyticsFilter.between(filter.from(), filter.to())).stream()
                .map(p -> new AnalyticsResponses.PropertyOption(p.id(), p.name()))
                .sorted(Comparator.comparing(AnalyticsResponses.PropertyOption::name)).toList();
        return new AnalyticsResponses.FilterOptions(queries.filterOptions(), new ArrayList<>(properties));
    }

    // ------------------------------------------------------------------ mapping

    private static SessionView session(AnalyticsQueries.SessionRow s, boolean full) {
        if (!full) {
            return new SessionView(s.id(), s.startedAt(), s.lastSeenAt(), s.pageViews(), s.deviceType(), s.city(), null, null,
                    null, null, null, null, null, null, null, null, null, null, null, null, null, null);
        }
        return new SessionView(s.id(), s.startedAt(), s.lastSeenAt(), s.pageViews(), s.deviceType(), s.city(), s.visitorId(),
                s.userId(), s.userName(), s.deviceModel(), s.os(), s.osVersion(), s.browser(), s.browserVersion(), s.country(),
                s.region(), s.language(), s.screen(), s.source(), s.referrerHost(), s.utmCampaign(), s.landingPath());
    }

    private static AnalyticsResponses.TimelineItem item(AnalyticsQueries.EventRow e) {
        return new AnalyticsResponses.TimelineItem(e.id(), e.sessionId(), e.type(), e.path(), e.propertyId(), e.propertyName(),
                e.at(), e.durationMs());
    }
}
