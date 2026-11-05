package com.mittimoney.exchange.application;

import com.mittimoney.distribution.application.PropertyExitedEvent;
import com.mittimoney.exchange.domain.Listing;
import com.mittimoney.exchange.domain.ListingRepository;
import com.mittimoney.exchange.domain.ListingStatus;
import com.mittimoney.exchange.domain.Trade;
import com.mittimoney.exchange.domain.TradeRepository;
import com.mittimoney.exchange.domain.TradeStatus;
import com.mittimoney.investment.application.HoldingLedger;
import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.InvestmentClosingEvent;
import com.mittimoney.onboarding.application.OnboardingService;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.ForbiddenException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.util.Money;
import com.mittimoney.shared.util.ReferenceGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Peer-to-peer secondary market for units of fully funded properties.
 *
 * <ol>
 *   <li>Seller lists units at a price within ±{@value #PRICE_BAND_PERCENT}% of the latest unit valuation; units are locked.</li>
 *   <li>Buyer takes some/all units and wires funds with a reference → trade PENDING_SETTLEMENT.</li>
 *   <li>A manager confirms funds → units move to the buyer at the traded price (buyer's cost basis).</li>
 * </ol>
 * All mutations lock the property row first, matching the lock order used by subscriptions.
 */
@Service
@RequiredArgsConstructor
public class ExchangeService {

    static final int PRICE_BAND_PERCENT = 25;

    private final ListingRepository listingRepository;
    private final TradeRepository tradeRepository;
    private final PropertyRepository propertyRepository;
    private final HoldingLedger holdingLedger;
    private final OnboardingService onboardingService;
    private final ReferenceGenerator referenceGenerator;
    private final AuditService auditService;
    private final Clock clock;

    @Transactional
    public Listing list(AuthenticatedUser seller, UUID propertyId, int units, BigDecimal pricePerUnit) {
        onboardingService.requireCompleted(seller.id());
        Property property = lockProperty(propertyId);
        property.requireTradable();
        requireWithinPriceBand(property, pricePerUnit);
        holdingLedger.lockedHolding(seller.id(), propertyId).lock(units);
        Listing listing = listingRepository.save(new Listing(seller.id(), propertyId, units, Money.rupees(pricePerUnit)));
        auditService.record(seller, "LISTING_CREATED", "Listing", listing.getId(),
                "%d units of %s at ₹%s".formatted(units, property.getName(), pricePerUnit.toPlainString()));
        return listing;
    }

    @Transactional
    public Listing cancelListing(AuthenticatedUser seller, UUID listingId) {
        Listing listing = getListing(listingId);
        if (!listing.getSellerId().equals(seller.id())) {
            throw new ForbiddenException("This listing belongs to another investor");
        }
        lockProperty(listing.getPropertyId());
        int released = listing.cancel();
        if (released > 0) {
            holdingLedger.lockedHolding(seller.id(), listing.getPropertyId()).unlock(released);
        }
        return listing;
    }

    @Transactional
    public Trade buy(AuthenticatedUser buyer, UUID listingId, int units, String paymentReference) {
        onboardingService.requireCompleted(buyer.id());
        Listing listing = getListing(listingId);
        if (listing.getSellerId().equals(buyer.id())) {
            throw new BusinessRuleException("OWN_LISTING", "You cannot buy your own listing");
        }
        Property property = lockProperty(listing.getPropertyId());
        property.requireTradable();
        listing.take(units);
        Trade trade = tradeRepository.save(new Trade(referenceGenerator.next("TRD"), listing, buyer.id(), units,
                Money.times(listing.getPricePerUnit(), units), paymentReference.trim()));
        auditService.record(buyer, "TRADE_CREATED", "Trade", trade.getId(), trade.getReference());
        return trade;
    }

    @Transactional
    public Trade settle(AuthenticatedUser manager, UUID tradeId) {
        Trade trade = getTrade(tradeId);
        Property property = lockProperty(trade.getPropertyId());
        Instant now = clock.instant();
        trade.settle(manager.id(), now);
        Holding seller = holdingLedger.lockedHolding(trade.getSellerId(), trade.getPropertyId());
        seller.transferOutLocked(trade.getUnits());
        holdingLedger.credit(trade.getBuyerId(), property, trade.getUnits(), trade.getAmount(), now);
        auditService.record(manager, "TRADE_SETTLED", "Trade", tradeId, trade.getReference());
        return trade;
    }

    @Transactional
    public Trade cancelTrade(AuthenticatedUser actor, UUID tradeId) {
        Trade trade = getTrade(tradeId);
        if (!actor.isStaff() && !trade.getBuyerId().equals(actor.id())) {
            throw new ForbiddenException("You cannot cancel this trade");
        }
        lockProperty(trade.getPropertyId());
        releaseTrade(trade, actor.id(), clock.instant());
        auditService.record(actor, "TRADE_CANCELLED", "Trade", tradeId, trade.getReference());
        return trade;
    }

    /** When an SPV exits, its market closes: open trades are cancelled and listed units unlocked. */
    @EventListener
    @Transactional
    public void onPropertyExited(PropertyExitedEvent event) {
        Instant now = clock.instant();
        tradeRepository.findByPropertyIdAndStatus(event.propertyId(), TradeStatus.PENDING_SETTLEMENT)
                .forEach(trade -> releaseTrade(trade, null, now));
        listingRepository.findByPropertyIdAndStatusIn(event.propertyId(), List.of(ListingStatus.ACTIVE, ListingStatus.FILLED))
                .forEach(listing -> {
                    int released = listing.getStatus() == ListingStatus.ACTIVE ? listing.cancel() : 0;
                    if (released > 0) {
                        holdingLedger.lockedHolding(listing.getSellerId(), listing.getPropertyId()).unlock(released);
                    }
                });
    }

    /** An investment is closing: unsettled sales of its units are cancelled and its listings withdrawn. */
    @EventListener
    @Transactional(propagation = Propagation.MANDATORY)
    public void onInvestmentClosing(InvestmentClosingEvent event) {
        Instant now = clock.instant();
        tradeRepository.findByPropertyIdAndSellerIdAndStatus(event.propertyId(), event.investorId(), TradeStatus.PENDING_SETTLEMENT)
                .forEach(trade -> releaseTrade(trade, null, now));
        listingRepository.findByPropertyIdAndSellerIdAndStatus(event.propertyId(), event.investorId(), ListingStatus.ACTIVE)
                .forEach(listing -> {
                    int released = listing.cancel();
                    if (released > 0) {
                        holdingLedger.lockedHolding(listing.getSellerId(), listing.getPropertyId()).unlock(released);
                    }
                });
    }

    @Transactional(readOnly = true)
    public Page<Listing> activeListings(UUID propertyId, Pageable pageable) {
        return propertyId == null ? listingRepository.findByStatus(ListingStatus.ACTIVE, pageable)
                : listingRepository.findByStatusAndPropertyId(ListingStatus.ACTIVE, propertyId, pageable);
    }

    @Transactional(readOnly = true)
    public List<Listing> listingsOf(UUID sellerId) {
        return listingRepository.findBySellerIdOrderByCreatedAtDesc(sellerId);
    }

    @Transactional(readOnly = true)
    public List<Trade> tradesOf(UUID userId) {
        return tradeRepository.findInvolving(userId);
    }

    @Transactional(readOnly = true)
    public Page<Trade> trades(TradeStatus status, Pageable pageable) {
        return status == null ? tradeRepository.findAllBy(pageable) : tradeRepository.findByStatus(status, pageable);
    }

    private void releaseTrade(Trade trade, UUID by, Instant at) {
        trade.cancel(by, at);
        Listing listing = getListing(trade.getListingId());
        if (!listing.restore(trade.getUnits())) {
            holdingLedger.lockedHolding(trade.getSellerId(), trade.getPropertyId()).unlock(trade.getUnits());
        }
    }

    private void requireWithinPriceBand(Property property, BigDecimal price) {
        BigDecimal reference = property.unitValue();
        BigDecimal band = reference.multiply(BigDecimal.valueOf(PRICE_BAND_PERCENT)).movePointLeft(2);
        if (price.compareTo(reference.subtract(band)) < 0 || price.compareTo(reference.add(band)) > 0) {
            throw new BusinessRuleException("PRICE_OUT_OF_BAND",
                    "Price must be within %d%% of the latest unit value (₹%s)".formatted(PRICE_BAND_PERCENT, reference.toPlainString()));
        }
    }

    private Listing getListing(UUID id) {
        return listingRepository.findById(id).orElseThrow(() -> new NotFoundException("Listing"));
    }

    private Trade getTrade(UUID id) {
        return tradeRepository.findById(id).orElseThrow(() -> new NotFoundException("Trade"));
    }

    private Property lockProperty(UUID propertyId) {
        return propertyRepository.findByIdForUpdate(propertyId).orElseThrow(() -> new NotFoundException("Property"));
    }
}
