package com.mittimoney.onboarding.web;

import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.onboarding.domain.InvestorProfile;
import com.mittimoney.onboarding.domain.InvestorProfileRepository;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import com.mittimoney.user.application.UserService;
import com.mittimoney.user.domain.Role;
import com.mittimoney.user.domain.User;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** The investment desk's view of every investor: who they are, what they told us, and what they hold. */
@RestController
@RequestMapping("/api/manage/investors")
@RequiredArgsConstructor
public class ManageInvestorController {

    private final UserService userService;
    private final InvestorProfileRepository profileRepository;
    private final HoldingRepository holdingRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public PageResponse<OnboardingResponses.InvestorRow> list(@RequestParam(required = false) String query,
                                                              @RequestParam(defaultValue = "0") int page,
                                                              @RequestParam(defaultValue = "50") int size) {
        var users = userService.search(Role.INVESTOR, query, PageRequests.newestFirst(page, size));
        var ids = users.map(User::getId).toList();
        Map<UUID, InvestorProfile> profiles = profileRepository.findByUserIdIn(ids).stream()
                .collect(Collectors.toMap(InvestorProfile::getUserId, Function.identity()));
        Map<UUID, BigDecimal> invested = holdingRepository.investedBy(ids).stream()
                .collect(Collectors.toMap(HoldingRepository.InvestorTotal::getInvestorId, HoldingRepository.InvestorTotal::getTotal));
        return PageResponse.of(users, u -> OnboardingResponses.InvestorRow.of(u, profiles.get(u.getId()),
                invested.getOrDefault(u.getId(), BigDecimal.ZERO)));
    }
}
