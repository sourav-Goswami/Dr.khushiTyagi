package com.mittimoney.investment.web;

import com.mittimoney.investment.domain.Investment;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.web.PageResponse;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Batch-loads related properties/investors so list endpoints issue a constant number of queries. */
@Component
@Transactional(readOnly = true)
@RequiredArgsConstructor
class InvestmentViews {

    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    PageResponse<InvestmentResponse> page(Page<Investment> page, boolean includeInvestor) {
        Map<UUID, Property> properties = propertyRepository.findAllById(page.map(Investment::getPropertyId).toSet())
                .stream().collect(Collectors.toMap(Property::getId, Function.identity()));
        Map<UUID, User> investors = includeInvestor
                ? userRepository.findAllById(page.map(Investment::getInvestorId).toSet()).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()))
                : Map.of();
        return PageResponse.of(page, i -> InvestmentResponse.of(i, properties.get(i.getPropertyId()), investors.get(i.getInvestorId())));
    }

    InvestmentResponse one(Investment investment, boolean includeInvestor) {
        Property property = propertyRepository.findById(investment.getPropertyId()).orElse(null);
        User investor = includeInvestor ? userRepository.findById(investment.getInvestorId()).orElse(null) : null;
        return InvestmentResponse.of(investment, property, investor);
    }
}
