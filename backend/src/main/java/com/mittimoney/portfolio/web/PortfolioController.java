package com.mittimoney.portfolio.web;

import com.mittimoney.portfolio.application.ActivityService;
import com.mittimoney.portfolio.application.PortfolioService;
import com.mittimoney.shared.security.AuthenticatedUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('INVESTOR')")
@RequiredArgsConstructor
public class PortfolioController {

    private final PortfolioService portfolioService;
    private final ActivityService activityService;

    @GetMapping("/portfolio")
    public PortfolioService.Portfolio portfolio(@AuthenticationPrincipal AuthenticatedUser investor) {
        return portfolioService.portfolioOf(investor.id());
    }

    @GetMapping("/activity")
    public List<ActivityService.ActivityItem> activity(@AuthenticationPrincipal AuthenticatedUser investor) {
        return activityService.activityOf(investor.id());
    }
}
