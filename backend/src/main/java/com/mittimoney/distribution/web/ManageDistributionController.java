package com.mittimoney.distribution.web;

import com.mittimoney.distribution.application.DistributionService;
import com.mittimoney.distribution.domain.Distribution;
import com.mittimoney.distribution.domain.Payout;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/manage/distributions")
@RequiredArgsConstructor
public class ManageDistributionController {

    private final DistributionService distributionService;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    @GetMapping
    public PageResponse<DistributionResponses.Summary> list(@RequestParam(required = false) UUID propertyId,
                                                            @RequestParam(defaultValue = "0") int page,
                                                            @RequestParam(defaultValue = "20") int size) {
        var distributions = distributionService.list(propertyId, PageRequests.newestFirst(page, size));
        Map<UUID, Property> properties = propertyRepository.findAllById(distributions.map(Distribution::getPropertyId).toSet())
                .stream().collect(Collectors.toMap(Property::getId, Function.identity()));
        return PageResponse.of(distributions, d -> DistributionResponses.Summary.of(d, properties.get(d.getPropertyId())));
    }

    @GetMapping("/{id}")
    public DistributionResponses.Detail get(@PathVariable UUID id) {
        return detail(distributionService.get(id));
    }

    @PostMapping("/exit")
    @ResponseStatus(HttpStatus.CREATED)
    public DistributionResponses.Detail declareExit(@AuthenticationPrincipal AuthenticatedUser actor,
                                                    @Valid @RequestBody DistributionRequests.DeclareExit request) {
        return detail(distributionService.declareExit(actor, request.propertyId(), request.salePrice(),
                request.expenses(), request.note()));
    }

    @PostMapping("/{id}/mark-paid")
    public DistributionResponses.Detail markPaid(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id) {
        return detail(distributionService.markPaid(actor, id));
    }

    private DistributionResponses.Detail detail(Distribution distribution) {
        List<Payout> payouts = distributionService.payoutsOf(distribution.getId());
        Map<UUID, User> investors = userRepository.findAllById(payouts.stream().map(Payout::getInvestorId).toList())
                .stream().collect(Collectors.toMap(User::getId, Function.identity()));
        Property property = propertyRepository.findById(distribution.getPropertyId()).orElse(null);
        return new DistributionResponses.Detail(DistributionResponses.Summary.of(distribution, property),
                payouts.stream().map(p -> DistributionResponses.PayoutLine.of(p, investors.get(p.getInvestorId()))).toList());
    }
}
