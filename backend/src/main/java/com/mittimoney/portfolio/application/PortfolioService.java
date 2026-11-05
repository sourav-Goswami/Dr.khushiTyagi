package com.mittimoney.portfolio.application;

import com.mittimoney.distribution.domain.PayoutRepository;
import com.mittimoney.earnings.domain.EarningsLedger;
import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.investment.domain.HoldingStatus;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.shared.util.Money;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Investor portfolio — running investments only (matured ones have paid into the balance):
 * <ul>
 *   <li>earned = returns credited during the current term; current value = amount invested + earned</li>
 *   <li>total return = earned + any exit proceeds</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
public class PortfolioService {

    private final HoldingRepository holdingRepository;
    private final PropertyRepository propertyRepository;
    private final PayoutRepository payoutRepository;
    private final EarningsLedger earningsLedger;

    @Transactional(readOnly = true)
    public Portfolio portfolioOf(UUID investorId) {
        List<Holding> holdings = holdingRepository.findByInvestorIdAndUnitsGreaterThan(investorId, 0);
        Map<UUID, Property> properties = propertyRepository.findAllById(holdings.stream().map(Holding::getPropertyId).toList())
                .stream().collect(Collectors.toMap(Property::getId, Function.identity()));

        Map<UUID, BigDecimal> earned = earningsLedger.runningTermReturns(investorId);
        Map<UUID, BigDecimal> exitProceeds = new HashMap<>();
        payoutRepository.totalsByProperty(investorId).forEach(total ->
                exitProceeds.merge(total.getPropertyId(), total.getTotal(), BigDecimal::add));

        List<Position> positions = holdings.stream()
                .map(h -> position(h, properties.get(h.getPropertyId()),
                        earned.getOrDefault(h.getPropertyId(), BigDecimal.ZERO),
                        exitProceeds.getOrDefault(h.getPropertyId(), BigDecimal.ZERO)))
                .sorted(Comparator.comparing(Position::currentValue).reversed())
                .toList();

        BigDecimal invested = sum(positions, Position::costBasis);
        BigDecimal currentValue = sum(positions, Position::currentValue);
        BigDecimal totalEarned = sum(positions, Position::earned);
        BigDecimal totalExit = sum(positions, Position::exitProceeds);
        BigDecimal totalReturn = totalEarned.add(totalExit);

        return new Portfolio(Money.rupees(invested), Money.rupees(currentValue), Money.rupees(totalEarned),
                Money.rupees(totalExit), sum(positions, Position::dailyEarning), Money.rupees(totalReturn),
                Money.percent(totalReturn, invested), positions);
    }

    private Position position(Holding holding, Property property, BigDecimal earned, BigDecimal exitProceeds) {
        boolean exited = property.getStatus() == PropertyStatus.EXITED;
        BigDecimal currentValue = exited ? Money.zero() : holding.getCostBasis().add(earned);
        BigDecimal gain = earned.add(exitProceeds);
        return new Position(holding.getId(), property.getId(), property.getSlug(), property.getName(), property.getLocality(),
                property.coverImageUrl(), property.getStatus(), holding.getStatus(), holding.getPromisedReturn(),
                holding.getTermStartedOn(), holding.getMaturesOn(), holding.getUnits(), holding.getLockedUnits(),
                Money.percent(BigDecimal.valueOf(holding.getUnits()), BigDecimal.valueOf(property.getTotalUnits())),
                holding.getCostBasis(), property.unitValue(), currentValue,
                property.accruesReturns() ? holding.dailyReturn() : Money.zero(), Money.rupees(earned),
                Money.rupees(exitProceeds), Money.rupees(gain), Money.percent(gain, holding.getCostBasis()));
    }

    private static BigDecimal sum(List<Position> positions, Function<Position, BigDecimal> field) {
        return positions.stream().map(field).reduce(Money.zero(), BigDecimal::add);
    }

    /** {@code dailyEarning} is what the current holdings earn per day at today's rates. */
    public record Portfolio(BigDecimal invested, BigDecimal currentValue, BigDecimal earned, BigDecimal exitProceeds,
                            BigDecimal dailyEarning, BigDecimal totalReturn, BigDecimal totalReturnPercent,
                            List<Position> positions) {
    }

    /**
     * One running investment. {@code earned} is what this term has been credited so far and {@code currentValue} is
     * amount invested + earned (what it would pay out now); {@code unitValue} is the latest valuation, for reference.
     */
    public record Position(UUID holdingId, UUID propertyId, String slug, String name, String locality, String imageUrl,
                           PropertyStatus status, HoldingStatus investmentStatus, BigDecimal promisedReturn,
                           LocalDate termStartedOn, LocalDate maturesOn, int units, int lockedUnits,
                           BigDecimal ownershipPercent, BigDecimal costBasis, BigDecimal unitValue,
                           BigDecimal currentValue, BigDecimal dailyEarning, BigDecimal earned,
                           BigDecimal exitProceeds, BigDecimal totalReturn, BigDecimal totalReturnPercent) {
    }
}
