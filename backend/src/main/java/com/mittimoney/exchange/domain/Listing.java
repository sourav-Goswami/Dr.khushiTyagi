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
import java.util.UUID;

/**
 * A sell order on the private exchange. The seller's listed units are locked in their holding;
 * {@code unitsRemaining} is what buyers can still take.
 */
@Getter
@Entity
@Table(name = "exchange_listings")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Listing extends BaseEntity {

    @Column(name = "seller_id", nullable = false)
    private UUID sellerId;

    @Column(name = "property_id", nullable = false)
    private UUID propertyId;

    @Column(nullable = false)
    private int units;

    @Column(name = "units_remaining", nullable = false)
    private int unitsRemaining;

    @Column(name = "price_per_unit", nullable = false)
    private BigDecimal pricePerUnit;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ListingStatus status;

    public Listing(UUID sellerId, UUID propertyId, int units, BigDecimal pricePerUnit) {
        this.sellerId = sellerId;
        this.propertyId = propertyId;
        this.units = units;
        this.unitsRemaining = units;
        this.pricePerUnit = pricePerUnit;
        this.status = ListingStatus.ACTIVE;
    }

    public void take(int requested) {
        if (status != ListingStatus.ACTIVE) {
            throw new BusinessRuleException("LISTING_UNAVAILABLE", "This listing is no longer available");
        }
        if (requested > unitsRemaining) {
            throw new BusinessRuleException("INSUFFICIENT_UNITS", "Only %d units are left on this listing".formatted(unitsRemaining));
        }
        unitsRemaining -= requested;
        if (unitsRemaining == 0) {
            status = ListingStatus.FILLED;
        }
    }

    /** Puts units back after a pending trade is cancelled. Returns false if the listing itself was cancelled. */
    public boolean restore(int returned) {
        if (status == ListingStatus.CANCELLED) {
            return false;
        }
        unitsRemaining += returned;
        status = ListingStatus.ACTIVE;
        return true;
    }

    /** Cancels the listing and returns how many units should be unlocked for the seller. */
    public int cancel() {
        if (status == ListingStatus.CANCELLED) {
            throw new BusinessRuleException("LISTING_CANCELLED", "This listing is already cancelled");
        }
        int released = unitsRemaining;
        unitsRemaining = 0;
        status = ListingStatus.CANCELLED;
        return released;
    }
}
