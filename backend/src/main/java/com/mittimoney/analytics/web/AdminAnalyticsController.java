package com.mittimoney.analytics.web;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;
import java.util.UUID;

/** Admin-only analytics: traffic over time, audience and acquisition breakdowns, every session. */
@RestController
@RequestMapping("/api/admin/analytics")
@RequiredArgsConstructor
public class AdminAnalyticsController {

    private final AnalyticsViews views;
    private final Clock clock;

    @GetMapping("/overview")
    public AnalyticsResponses.Overview overview(@ModelAttribute AnalyticsParams params) {
        return views.overview(params.toFilter(clock));
    }

    /** {@code dimension}: device, os, browser, country, region, city, source, language, landing, campaign or page. */
    @GetMapping("/breakdown/{dimension}")
    public AnalyticsResponses.Breakdown breakdown(@PathVariable String dimension, @ModelAttribute AnalyticsParams params) {
        return views.breakdown(dimension, params.toFilter(clock));
    }

    @GetMapping("/sessions")
    public AnalyticsResponses.SessionPage sessions(@ModelAttribute AnalyticsParams params,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "25") int size) {
        return views.sessions(params.toFilter(clock), page, size);
    }

    @GetMapping("/sessions/{id}")
    public AnalyticsResponses.SessionDetail session(@PathVariable UUID id) {
        return views.session(id);
    }

    @GetMapping("/options")
    public AnalyticsResponses.FilterOptions options(@ModelAttribute AnalyticsParams params) {
        return views.options(params.toFilter(clock));
    }
}
