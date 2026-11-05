package com.mittimoney.exchange.web;

import com.mittimoney.exchange.domain.Listing;
import com.mittimoney.exchange.domain.Trade;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
@Transactional(readOnly = true)
@RequiredArgsConstructor
class ExchangeViews {

    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    List<ExchangeResponses.ListingView> listings(Collection<Listing> listings, UUID viewerId) {
        Map<UUID, Property> properties = properties(listings.stream().map(Listing::getPropertyId).collect(Collectors.toSet()));
        return listings.stream().map(l -> ExchangeResponses.ListingView.of(l, properties.get(l.getPropertyId()), viewerId)).toList();
    }

    List<ExchangeResponses.TradeView> trades(Collection<Trade> trades, UUID viewerId, boolean includeParties) {
        Map<UUID, Property> properties = properties(trades.stream().map(Trade::getPropertyId).collect(Collectors.toSet()));
        Map<UUID, User> users = Map.of();
        if (includeParties) {
            Set<UUID> ids = new HashSet<>();
            trades.forEach(t -> {
                ids.add(t.getBuyerId());
                ids.add(t.getSellerId());
            });
            users = userRepository.findAllById(ids).stream().collect(Collectors.toMap(User::getId, Function.identity()));
        }
        Map<UUID, User> parties = users;
        return trades.stream().map(t -> ExchangeResponses.TradeView.of(t, properties.get(t.getPropertyId()), viewerId,
                parties.get(t.getBuyerId()), parties.get(t.getSellerId()))).toList();
    }

    private Map<UUID, Property> properties(Set<UUID> ids) {
        return propertyRepository.findAllById(ids).stream().collect(Collectors.toMap(Property::getId, Function.identity()));
    }
}
