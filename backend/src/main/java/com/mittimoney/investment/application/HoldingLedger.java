package com.mittimoney.investment.application;

import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.investment.domain.HoldingStatus;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.property.domain.Property;
import com.mittimoney.shared.util.IndianTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** The single place where units are credited to an investor, shared by primary allotment and exchange settlement. */
@Component
@RequiredArgsConstructor
public class HoldingLedger {

    private final HoldingRepository holdingRepository;

    /**
     * Adds units to the investor's running term in this offering, or starts a new term at the offering's current
     * promise (rate and term length, counted from today). Top-ups to a running term keep its promise and end date.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public Holding credit(UUID investorId, Property property, int units, BigDecimal cost, Instant at) {
        LocalDate start = IndianTime.dateOf(at);
        LocalDate maturesOn = start.plusMonths(property.getTermMonths());
        Holding holding = holdingRepository.findForUpdate(investorId, property.getId())
                .orElseGet(() -> holdingRepository.save(new Holding(investorId, property.getId(), property.getPromisedReturn(),
                        start, maturesOn)));
        if (holding.getStatus() == HoldingStatus.CLOSED) {
            holding.startTerm(property.getPromisedReturn(), start, maturesOn);
        } else if (holding.getStatus() == HoldingStatus.EXITING) {
            throw new BusinessRuleException("EXIT_IN_PROGRESS", "An early exit is in progress for this investment");
        }
        holding.credit(units, cost);
        return holding;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Holding lockedHolding(UUID investorId, UUID propertyId) {
        return holdingRepository.findForUpdate(investorId, propertyId)
                .orElseThrow(() -> new IllegalStateException("Holding not found"));
    }
}
