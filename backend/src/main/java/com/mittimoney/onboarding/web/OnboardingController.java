package com.mittimoney.onboarding.web;

import com.mittimoney.onboarding.application.OnboardingService;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.user.application.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/onboarding")
@PreAuthorize("hasRole('INVESTOR')")
@RequiredArgsConstructor
public class OnboardingController {

    private final OnboardingService onboardingService;
    private final UserService userService;

    @GetMapping
    public OnboardingResponses.Profile mine(@AuthenticationPrincipal AuthenticatedUser user) {
        return OnboardingResponses.Profile.of(userService.get(user.id()), onboardingService.profileOf(user.id()).orElse(null));
    }

    @PutMapping
    public OnboardingResponses.Profile complete(@AuthenticationPrincipal AuthenticatedUser user,
                                                @Valid @RequestBody OnboardingRequests.Complete request) {
        var profile = onboardingService.complete(user.id(), request.formattedMobile(), request.toAnswers());
        return OnboardingResponses.Profile.of(userService.get(user.id()), profile);
    }
}
