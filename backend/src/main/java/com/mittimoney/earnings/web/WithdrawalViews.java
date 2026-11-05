package com.mittimoney.earnings.web;

import com.mittimoney.earnings.domain.Withdrawal;
import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.web.PageResponse;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Batch-loads the investment (property name) and investor behind each withdrawal. */
@Component
@Transactional(readOnly = true)
@RequiredArgsConstructor
class WithdrawalViews {

    private final HoldingRepository holdingRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    PageResponse<WithdrawalResponse> forInvestor(Page<Withdrawal> page) {
        Map<UUID, String> names = propertyNames(page.getContent());
        return PageResponse.of(page, w -> WithdrawalResponse.forInvestor(w, names.get(w.getHoldingId())));
    }

    WithdrawalResponse forInvestor(Withdrawal withdrawal) {
        return WithdrawalResponse.forInvestor(withdrawal, propertyName(withdrawal));
    }

    PageResponse<WithdrawalResponse> forManager(Page<Withdrawal> page) {
        Map<UUID, String> names = propertyNames(page.getContent());
        Map<UUID, User> investors = userRepository.findAllById(page.map(Withdrawal::getInvestorId).toSet()).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return PageResponse.of(page, w -> WithdrawalResponse.forManager(w, names.get(w.getHoldingId()), investors.get(w.getInvestorId())));
    }

    WithdrawalResponse forManager(Withdrawal withdrawal) {
        return WithdrawalResponse.forManager(withdrawal, propertyName(withdrawal),
                userRepository.findById(withdrawal.getInvestorId()).orElse(null));
    }

    private String propertyName(Withdrawal withdrawal) {
        return withdrawal.getHoldingId() == null ? null : propertyNames(List.of(withdrawal)).get(withdrawal.getHoldingId());
    }

    /** Holding id → property name, for early exits (a mutable map, so lookups by a null id are safe). */
    private Map<UUID, String> propertyNames(Collection<Withdrawal> withdrawals) {
        List<UUID> holdingIds = withdrawals.stream().map(Withdrawal::getHoldingId).filter(Objects::nonNull).distinct().toList();
        if (holdingIds.isEmpty()) {
            return new HashMap<>();
        }
        List<Holding> holdings = holdingRepository.findAllById(holdingIds);
        Map<UUID, String> propertyNames = propertyRepository.findAllById(holdings.stream().map(Holding::getPropertyId).toList())
                .stream().collect(Collectors.toMap(Property::getId, Property::getName));
        return holdings.stream().collect(Collectors.toMap(Holding::getId, h -> propertyNames.get(h.getPropertyId())));
    }
}
