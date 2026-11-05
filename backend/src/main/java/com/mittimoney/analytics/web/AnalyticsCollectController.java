package com.mittimoney.analytics.web;

import com.mittimoney.analytics.application.AnalyticsCollector;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.security.ClientIp;
import com.mittimoney.shared.security.RateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;

/**
 * Where the site's tracker reports, for visitors who accepted the analytics notice. Public (guests are tracked
 * too); a signed-in investor's token, when sent, ties the visit to them. Always answers 204 with no body.
 */
@RestController
@RequestMapping("/api/public/analytics")
@RequiredArgsConstructor
public class AnalyticsCollectController {

    private static final int REQUESTS_PER_MINUTE = 300;

    private final AnalyticsCollector collector;
    private final RateLimiter rateLimiter;

    @PostMapping("/collect")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void collect(@AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody AnalyticsRequests.Collect body,
                        HttpServletRequest request) {
        limit(request);
        collector.collect(user, origin(request), body.visit().toVisit(),
                body.events() == null ? List.of() : body.events().stream().map(AnalyticsRequests.Hit::toHit).toList(),
                body.leaves() == null ? List.of() : body.leaves().stream()
                        .map(l -> new AnalyticsCollector.Leave(l.eventId(), l.durationMs())).toList());
    }

    @PostMapping("/ping")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void ping(@AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody AnalyticsRequests.Visit visit,
                     HttpServletRequest request) {
        limit(request);
        collector.ping(user, origin(request), visit.toVisit());
    }

    /** Sent with navigator.sendBeacon when the tab closes or goes to the background. */
    @PostMapping("/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(@Valid @RequestBody AnalyticsRequests.Visit visit, HttpServletRequest request) {
        limit(request);
        collector.leave(visit.sessionId(), visit.visitorId());
    }

    private void limit(HttpServletRequest request) {
        rateLimiter.check("analytics:" + ClientIp.of(request), REQUESTS_PER_MINUTE, Duration.ofMinutes(1));
    }

    private static AnalyticsCollector.Origin origin(HttpServletRequest request) {
        return new AnalyticsCollector.Origin(ClientIp.of(request), request.getHeader(HttpHeaders.USER_AGENT));
    }
}
