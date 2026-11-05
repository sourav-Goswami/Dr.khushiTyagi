package com.mittimoney.earnings.application;

import com.mittimoney.earnings.domain.EarningsLedger;
import com.mittimoney.earnings.domain.Maturity;
import com.mittimoney.earnings.domain.MaturityRepository;
import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.investment.domain.InvestmentClosingEvent;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.util.IndianTime;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Ends terms: the amount invested and the returns credited during the term move to the investor's balance, the
 * units go back to the offering (reopening it if it was fully funded) and the investment stops earning.
 */
@Service
@RequiredArgsConstructor
public class MaturityService {

    private final HoldingRepository holdingRepository;
    private final PropertyRepository propertyRepository;
    private final MaturityRepository maturityRepository;
    private final EarningsLedger ledger;
    private final AuditService auditService;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<UUID> dueHoldings() {
        return holdingRepository.findDue(IndianTime.today(clock)).stream().map(Holding::getId).toList();
    }

    /** Matures one holding if its term has ended; empty when there was nothing to do. */
    @Transactional
    public Optional<Maturity> mature(UUID holdingId) {
        Holding unlocked = holdingRepository.findById(holdingId).orElseThrow(() -> new NotFoundException("Investment"));
        Property property = propertyRepository.findByIdForUpdate(unlocked.getPropertyId())
                .orElseThrow(() -> new NotFoundException("Property"));
        Holding holding = holdingRepository.findForUpdate(unlocked.getInvestorId(), unlocked.getPropertyId()).orElseThrow();
        if (!holding.isDueOn(IndianTime.today(clock)) || !property.accruesReturns()) {
            return Optional.empty();
        }
        Instant now = clock.instant();
        events.publishEvent(new InvestmentClosingEvent(holding.getInvestorId(), holding.getPropertyId()));
        BigDecimal returns = ledger.termReturns(holding.getInvestorId(), holding.getPropertyId(), holding.getTermStartedOn());
        Maturity maturity = maturityRepository.save(new Maturity(holding.getInvestorId(), holding.getPropertyId(),
                holding.getUnits(), holding.getCostBasis(), returns, holding.getTermStartedOn(), holding.getMaturesOn(), now));
        property.releaseSoldUnits(holding.close());
        auditService.record(null, "INVESTMENT_MATURED", "Holding", holdingId,
                "%s · ₹%s + ₹%s returns to balance".formatted(property.getName(), maturity.getPrincipal().toPlainString(),
                        returns.toPlainString()));
        return Optional.of(maturity);
    }
}
