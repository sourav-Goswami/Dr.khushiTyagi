package com.mittimoney.distribution.application;

import com.mittimoney.distribution.domain.Distribution;
import com.mittimoney.distribution.domain.DistributionRepository;
import com.mittimoney.distribution.domain.DistributionType;
import com.mittimoney.distribution.domain.Payout;
import com.mittimoney.distribution.domain.PayoutRepository;
import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.property.domain.Valuation;
import com.mittimoney.property.domain.ValuationRepository;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.util.Money;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Declares and pays exit distributions. Exit proceeds close the SPV: the property moves to EXITED, daily returns
 * stop accruing and the secondary market for it shuts. (Promised returns are credited daily by the earnings module.)
 */
@Service
@RequiredArgsConstructor
public class DistributionService {

    private final DistributionRepository distributionRepository;
    private final PayoutRepository payoutRepository;
    private final PropertyRepository propertyRepository;
    private final HoldingRepository holdingRepository;
    private final ValuationRepository valuationRepository;
    private final AuditService auditService;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    @Transactional
    public Distribution declareExit(AuthenticatedUser actor, UUID propertyId, BigDecimal salePrice,
                                    BigDecimal expenses, String note) {
        Property property = lockFundedProperty(propertyId);
        Instant now = clock.instant();
        Distribution distribution = declare(actor, property, DistributionType.EXIT, "Exit " + LocalDate.now(clock).getYear(),
                salePrice, expenses, note);
        property.markExited(salePrice, now);
        valuationRepository.save(new Valuation(propertyId, property.getCurrentValuation(), LocalDate.now(clock),
                "Exit sale", actor.id()));
        events.publishEvent(new PropertyExitedEvent(propertyId));
        auditService.record(actor, "PROPERTY_EXITED", "Property", propertyId,
                "Sale ₹%s, net ₹%s".formatted(salePrice.toPlainString(), distribution.getNetAmount().toPlainString()));
        return distribution;
    }

    @Transactional
    public Distribution markPaid(AuthenticatedUser actor, UUID distributionId) {
        Distribution distribution = get(distributionId);
        Instant now = clock.instant();
        distribution.markPaid(now);
        payoutRepository.findByDistributionId(distributionId).forEach(payout -> payout.markPaid(now));
        auditService.record(actor, "DISTRIBUTION_PAID", "Distribution", distributionId, distribution.getPeriodLabel());
        return distribution;
    }

    @Transactional(readOnly = true)
    public Distribution get(UUID id) {
        return distributionRepository.findById(id).orElseThrow(() -> new NotFoundException("Distribution"));
    }

    @Transactional(readOnly = true)
    public Page<Distribution> list(UUID propertyId, Pageable pageable) {
        return propertyId == null ? distributionRepository.findAllBy(pageable)
                : distributionRepository.findByPropertyId(propertyId, pageable);
    }

    @Transactional(readOnly = true)
    public List<Payout> payoutsOf(UUID distributionId) {
        return payoutRepository.findByDistributionId(distributionId);
    }

    @Transactional(readOnly = true)
    public Page<Payout> payoutsForInvestor(UUID investorId, Pageable pageable) {
        return payoutRepository.findByInvestorId(investorId, pageable);
    }

    private Distribution declare(AuthenticatedUser actor, Property property, DistributionType type, String periodLabel,
                                 BigDecimal grossAmount, BigDecimal expenses, String note) {
        BigDecimal gross = Money.rupees(grossAmount);
        BigDecimal cost = Money.rupees(expenses);
        BigDecimal net = gross.subtract(cost);
        if (net.signum() <= 0) {
            throw new BusinessRuleException("NOTHING_TO_DISTRIBUTE", "Expenses must be lower than the gross amount");
        }
        BigDecimal perUnit = Money.perUnit(net, property.getTotalUnits());
        Distribution distribution = distributionRepository.save(new Distribution(property.getId(), type, periodLabel.trim(),
                gross, cost, net, perUnit, note, actor.id()));
        List<Holding> holders = holdingRepository.findByPropertyIdAndUnitsGreaterThan(property.getId(), 0);
        payoutRepository.saveAll(holders.stream()
                .map(h -> new Payout(distribution.getId(), h.getInvestorId(), h.getUnits(), Money.share(perUnit, h.getUnits())))
                .toList());
        return distribution;
    }

    private Property lockFundedProperty(UUID propertyId) {
        Property property = propertyRepository.findByIdForUpdate(propertyId).orElseThrow(() -> new NotFoundException("Property"));
        if (property.getStatus() != PropertyStatus.FULLY_FUNDED) {
            throw new BusinessRuleException("NOT_FULLY_FUNDED", "An exit can be declared only for a fully funded property");
        }
        return property;
    }
}
