package com.mittimoney.analytics.web;

import com.mittimoney.analytics.domain.AnalyticsQueries;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Dashboard payloads. Fields marked "admin" are null for managers: managers see who is interested in what (people,
 * offerings, device type and city); admins also see browsers, systems, regions, traffic sources and campaigns.
 */
public final class AnalyticsResponses {

    private AnalyticsResponses() {
    }

    // ------------------------------------------------------------------ live

    public record LiveVisitor(UUID sessionId, boolean investor, UUID userId, String name, String path, UUID propertyId,
                              String propertyName, Instant pageSince, Instant lastSeen, String deviceType, String city,
                              String language, /* admin */ String deviceModel, String os, String browser, String region,
                              String country, String source) {
    }

    public record LivePage(String path, UUID propertyId, String propertyName, int viewers, int investors) {
    }

    public record Pulse(String minute, long pageViews, long visitors) {
    }

    public record Live(int online, int investors, int guests, List<LiveVisitor> visitors, List<LivePage> pages,
                       List<Pulse> pulse, Instant at) {
    }

    // ------------------------------------------------------------------ overview & funnel

    public record Point(String bucket, long visitors, long pageViews, long investors) {
    }

    public record Overview(AnalyticsQueries.Totals current, AnalyticsQueries.Totals previous, String unit,
                           List<Point> series, AnalyticsQueries.Funnel funnel, Subscriptions subscriptions) {
    }

    public record Subscriptions(long count, long confirmed, BigDecimal confirmedAmount) {
    }

    // ------------------------------------------------------------------ offerings

    public record PropertyStats(UUID id, String name, String slug, String status, String locality, String city,
                                String imageUrl, long views, long visitors, long investors, double avgSeconds,
                                long investStarts, long calculatorUses, long subscriptions, long confirmed,
                                BigDecimal confirmedAmount, double conversion, long[] trend) {
    }

    public record Properties(List<PropertyStats> properties, AnalyticsQueries.Funnel funnel) {
    }

    // ------------------------------------------------------------------ investors

    /** How warm an investor's interest is, from views, calculator use and opening the invest flow. */
    public enum Signal {
        HOT, WARM, BROWSING
    }

    public record InvestorStats(UUID userId, String name, String email, String phone, long sessions, long pageViews,
                                long propertyViews, long properties, long investStarts, long calculatorUses,
                                double propertySeconds, Instant lastSeen, UUID topPropertyId, String topPropertyName,
                                long topPropertyViews, boolean invested, int score, Signal signal, boolean online) {
    }

    public record SessionView(UUID id, Instant startedAt, Instant lastSeenAt, int pageViews, String deviceType, String city,
                              /* admin */ UUID visitorId, UUID userId, String userName, String deviceModel, String os,
                              String osVersion, String browser, String browserVersion, String country, String region,
                              String language, String screen, String source, String referrerHost, String utmCampaign,
                              String landingPath) {
    }

    public record TimelineItem(UUID id, UUID sessionId, String type, String path, UUID propertyId, String propertyName,
                               Instant at, Integer durationMs) {
    }

    public record InvestorDetail(AnalyticsQueries.Person person, InvestorStats stats, List<AnalyticsQueries.Interest> interests,
                                 List<SessionView> sessions, List<TimelineItem> timeline, boolean online,
                                 String currentPath) {
    }

    // ------------------------------------------------------------------ admin: audience, sessions

    public record Breakdown(String dimension, List<AnalyticsQueries.Slice> slices) {
    }

    public record SessionPage(List<SessionView> content, int page, int size, long totalElements, int totalPages) {
    }

    public record SessionDetail(SessionView session, List<TimelineItem> events) {
    }

    public record FilterOptions(Map<String, List<String>> values, List<PropertyOption> properties) {
    }

    public record PropertyOption(UUID id, String name) {
    }

}
