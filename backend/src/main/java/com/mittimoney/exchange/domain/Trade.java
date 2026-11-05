package com.mittimoney.exchange.domain;

import com.mittimoney.shared.domain.BaseEntity;
import com.mittimoney.shared.error.BusinessRuleException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Getter
@Entity
@Table(name = "exchange_trades")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Trade extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String reference;

    @Column(name = "listing_id", nullable = false)
    private UUID listingId;

    @Column(name = "buyer_id", nullable = false)
    private UUID buyerId;

    @Column(name = "seller_id", nullable = false)
    private UUID sellerId;

    @Column(name = "property_id", nullable = false)
    private UUID propertyId;

    @Column(nullable = false)
    private int units;

    @Column(name = "price_per_unit", nullable = false)
    private BigDecimal pricePerUnit;

    @Column(nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TradeStatus status;

    @Column(name = "payment_reference")
    private String paymentReference;

    @Column(name = "settled_at")
    private Instant settledAt;

    @Column(name = "settled_by")
    private UUID settledBy;

    public Trade(String reference, Listing listing, UUID buyerId, int units, BigDecimal amount, String paymentReference) {
        this.reference = reference;
        this.listingId = listing.getId();
        this.sellerId = listing.getSellerId();
        this.propertyId = listing.getPropertyId();
        this.pricePerUnit = listing.getPricePerUnit();
        this.buyerId = buyerId;
        this.units = units;
        this.amount = amount;
        this.paymentReference = paymentReference;
        this.status = TradeStatus.PENDING_SETTLEMENT;
    }

    public void settle(UUID by, Instant at) {
        requirePending();
        this.status = TradeStatus.SETTLED;
        this.settledBy = by;
        this.settledAt = at;
    }

    public void cancel(UUID by, Instant at) {
        requirePending();
        this.status = TradeStatus.CANCELLED;
        this.settledBy = by;
        this.settledAt = at;
    }

    private void requirePending() {
        if (status != TradeStatus.PENDING_SETTLEMENT) {
            throw new BusinessRuleException("TRADE_NOT_PENDING", "This trade is already " + status.name().toLowerCase());
        }
    }
}
