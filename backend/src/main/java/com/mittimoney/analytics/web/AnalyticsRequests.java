package com.mittimoney.analytics.web;

import com.mittimoney.analytics.application.AnalyticsCollector;
import com.mittimoney.analytics.domain.EventType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/** What the browser's tracker sends. Lengths are checked here and capped again when stored. */
public final class AnalyticsRequests {

    private AnalyticsRequests() {
    }

    public record Visit(@NotNull UUID visitorId, @NotNull UUID sessionId, @Size(max = 512) String path,
                        @Size(max = 120) String propertySlug, @Size(max = 5) String language,
                        @Size(max = 40) String browserLanguage, @Size(max = 20) String screen, boolean touch,
                        @Size(max = 255) String referrerHost, @Size(max = 200) String utmSource,
                        @Size(max = 200) String utmMedium, @Size(max = 200) String utmCampaign,
                        @Size(max = 512) String landingPath) {

        AnalyticsCollector.Visit toVisit() {
            return new AnalyticsCollector.Visit(visitorId, sessionId, path, propertySlug, language, browserLanguage, screen,
                    touch, referrerHost, utmSource, utmMedium, utmCampaign, landingPath);
        }
    }

    /** {@code type} is free text so one unknown event never rejects the whole batch; unknown types are dropped. */
    public record Hit(UUID id, @Size(max = 40) String type, @Size(max = 512) String path,
                      @Size(max = 120) String propertySlug, long ageMs) {

        AnalyticsCollector.Hit toHit() {
            EventType known = Arrays.stream(EventType.values()).filter(t -> t.name().equals(type)).findFirst().orElse(null);
            return new AnalyticsCollector.Hit(id, known, path, propertySlug, ageMs);
        }
    }

    public record Leave(UUID eventId, int durationMs) {
    }

    public record Collect(@NotNull @Valid Visit visit, @Size(max = 100) List<@Valid Hit> events,
                          @Size(max = 100) List<Leave> leaves) {
    }
}
