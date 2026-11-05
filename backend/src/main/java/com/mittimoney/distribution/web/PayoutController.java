package com.mittimoney.distribution.web;

import com.mittimoney.distribution.application.DistributionService;
import com.mittimoney.distribution.domain.Distribution;
import com.mittimoney.distribution.domain.DistributionRepository;
import com.mittimoney.distribution.domain.Payout;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/payouts")
@PreAuthorize("hasRole('INVESTOR')")
@RequiredArgsConstructor
public class PayoutController {

    private final DistributionService distributionService;
    private final DistributionRepository distributionRepository;
    private final PropertyRepository propertyRepository;

    @GetMapping
    public PageResponse<DistributionResponses.MyPayout> mine(@AuthenticationPrincipal AuthenticatedUser investor,
                                                             @RequestParam(defaultValue = "0") int page,
                                                             @RequestParam(defaultValue = "20") int size) {
        var payouts = distributionService.payoutsForInvestor(investor.id(), PageRequests.newestFirst(page, size));
        Map<UUID, Distribution> distributions = distributionRepository.findAllById(payouts.map(Payout::getDistributionId).toSet())
                .stream().collect(Collectors.toMap(Distribution::getId, Function.identity()));
        Map<UUID, Property> properties = propertyRepository.findAllById(
                        distributions.values().stream().map(Distribution::getPropertyId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Property::getId, Function.identity()));
        return PageResponse.of(payouts, payout -> {
            Distribution d = distributions.get(payout.getDistributionId());
            Property p = properties.get(d.getPropertyId());
            return new DistributionResponses.MyPayout(payout.getId(), p.getId(), p.getName(), p.getSlug(), d.getType(),
                    d.getPeriodLabel(), payout.getUnits(), d.getPerUnitAmount(), payout.getAmount(), payout.getStatus(),
                    d.getCreatedAt(), payout.getPaidAt());
        });
    }
}
