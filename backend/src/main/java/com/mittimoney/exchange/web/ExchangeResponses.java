package com.mittimoney.exchange.web;

import com.mittimoney.exchange.domain.Listing;
import com.mittimoney.exchange.domain.ListingStatus;
import com.mittimoney.exchange.domain.Trade;
import com.mittimoney.exchange.domain.TradeStatus;
import com.mittimoney.property.domain.Property;
import com.mittimoney.shared.util.Money;
import com.mittimoney.user.domain.User;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class ExchangeResponses {

    private ExchangeResponses() {
    }

    public record PropertyRef(UUID id, String slug, String name, String locality, String imageUrl, BigDecimal unitValue,
                              BigDecimal promisedReturn) {

        static PropertyRef of(Property p) {
            return p == null ? null : new PropertyRef(p.getId(), p.getSlug(), p.getName(), p.getLocality(), p.coverImageUrl(),
                    p.unitValue(), p.getPromisedReturn());
        }
    }

    public record ListingView(UUID id, PropertyRef property, int units, int unitsRemaining, BigDecimal pricePerUnit,
                              BigDecimal premiumPercent, ListingStatus status, boolean mine, Instant createdAt) {

        static ListingView of(Listing listing, Property property, UUID viewerId) {
            BigDecimal premium = property == null ? null
                    : Money.percent(listing.getPricePerUnit().subtract(property.unitValue()), property.unitValue());
            return new ListingView(listing.getId(), PropertyRef.of(property), listing.getUnits(), listing.getUnitsRemaining(),
                    listing.getPricePerUnit(), premium, listing.getStatus(), listing.getSellerId().equals(viewerId),
                    listing.getCreatedAt());
        }
    }

    public enum Side { BUY, SELL }

    public record TradeView(UUID id, String reference, PropertyRef property, Side side, int units, BigDecimal pricePerUnit,
                            BigDecimal amount, TradeStatus status, String paymentReference, String buyerName,
                            String sellerName, Instant createdAt, Instant settledAt) {

        static TradeView of(Trade trade, Property property, UUID viewerId, User buyer, User seller) {
            Side side = trade.getSellerId().equals(viewerId) ? Side.SELL : Side.BUY;
            return new TradeView(trade.getId(), trade.getReference(), PropertyRef.of(property), side, trade.getUnits(),
                    trade.getPricePerUnit(), trade.getAmount(), trade.getStatus(), trade.getPaymentReference(),
                    buyer == null ? null : buyer.getFullName(), seller == null ? null : seller.getFullName(),
                    trade.getCreatedAt(), trade.getSettledAt());
        }
    }
}
