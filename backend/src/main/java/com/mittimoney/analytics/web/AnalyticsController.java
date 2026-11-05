package com.mittimoney.analytics.web;

import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.user.domain.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

/**
 * Analytics for the investment desk (managers) and admins: who is online and what they are looking at, how each
 * offering performs, and which investors are showing interest. Admins get the same endpoints with full detail.
 */
@RestController
@RequestMapping("/api/manage/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsViews views;
    private final Clock clock;

    @GetMapping("/live")
    public AnalyticsResponses.Live live(@AuthenticationPrincipal AuthenticatedUser user) {
        return views.live(isAdmin(user));
    }

    @GetMapping("/properties")
    public AnalyticsResponses.Properties properties(@ModelAttribute AnalyticsParams params) {
        return views.properties(params.toFilter(clock));
    }

    @GetMapping("/investors")
    public List<AnalyticsResponses.InvestorStats> investors(@ModelAttribute AnalyticsParams params) {
        return views.investors(params.toFilter(clock));
    }

    @GetMapping("/investors/{userId}")
    public AnalyticsResponses.InvestorDetail investor(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID userId,
                                                      @ModelAttribute AnalyticsParams params) {
        return views.investor(userId, params.toFilter(clock), isAdmin(user));
    }

    static boolean isAdmin(AuthenticatedUser user) {
        return user != null && user.role() == Role.ADMIN;
    }
}
