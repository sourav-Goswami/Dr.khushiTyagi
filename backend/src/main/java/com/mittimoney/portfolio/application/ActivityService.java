package com.mittimoney.portfolio.application;

import com.mittimoney.distribution.domain.Distribution;
import com.mittimoney.distribution.domain.DistributionRepository;
import com.mittimoney.distribution.domain.Payout;
import com.mittimoney.distribution.domain.PayoutRepository;
import com.mittimoney.earnings.domain.EarningsLedger;
import com.mittimoney.earnings.domain.Maturity;
import com.mittimoney.earnings.domain.MaturityRepository;
import com.mittimoney.earnings.domain.Withdrawal;
import com.mittimoney.earnings.domain.WithdrawalRepository;
import com.mittimoney.exchange.domain.Trade;
import com.mittimoney.exchange.domain.TradeRepository;
import com.mittimoney.investment.domain.Investment;
import com.mittimoney.investment.domain.InvestmentRepository;
import com.mittimoney.investment.domain.PaymentMethod;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.util.IndianTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * A unified, newest-first ledger of everything that moved money or units for an investor. Daily rent appears as
 * one line per day (summed across properties) for the last month, so it doesn't drown out everything else.
 */
@Service
@RequiredArgsConstructor
public class ActivityService {

    private static final int LIMIT = 60;

    private final InvestmentRepository investmentRepository;
    private final PayoutRepository payoutRepository;
    private final DistributionRepository distributionRepository;
    private final TradeRepository tradeRepository;
    private final PropertyRepository propertyRepository;
    private final EarningsLedger earningsLedger;
    private final WithdrawalRepository withdrawalRepository;
    private final MaturityRepository maturityRepository;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<ActivityItem> activityOf(UUID investorId) {
        List<Investment> investments = investmentRepository.findTop50ByInvestorIdOrderByCreatedAtDesc(investorId);
        List<Payout> payouts = payoutRepository.findTop50ByInvestorIdOrderByCreatedAtDesc(investorId);
        List<Trade> trades = tradeRepository.findInvolving(investorId);
        List<Withdrawal> withdrawals = withdrawalRepository.findTop50ByInvestorIdOrderByCreatedAtDesc(investorId);
        List<Maturity> maturities = maturityRepository.findTop50ByInvestorIdOrderByMaturedOnDesc(investorId);
        LocalDate today = IndianTime.today(clock);
        List<EarningsLedger.DayTotal> earningDays = earningsLedger.dailyTotals(investorId, today.minusDays(30));
        Map<UUID, Distribution> distributions = distributionRepository
                .findAllById(payouts.stream().map(Payout::getDistributionId).toList()).stream()
                .collect(Collectors.toMap(Distribution::getId, Function.identity()));

        Set<UUID> propertyIds = new HashSet<>();
        investments.forEach(i -> propertyIds.add(i.getPropertyId()));
        trades.forEach(t -> propertyIds.add(t.getPropertyId()));
        distributions.values().forEach(d -> propertyIds.add(d.getPropertyId()));
        maturities.forEach(m -> propertyIds.add(m.getPropertyId()));
        Map<UUID, Property> properties = propertyRepository.findAllById(propertyIds).stream()
                .collect(Collectors.toMap(Property::getId, Function.identity()));

        List<ActivityItem> items = new ArrayList<>();
        investments.forEach(i -> items.add(new ActivityItem(i.getId(),
                i.getPaymentMethod() == PaymentMethod.BALANCE ? ActivityType.REINVESTMENT : ActivityType.SUBSCRIPTION,
                properties.get(i.getPropertyId()).getName(), properties.get(i.getPropertyId()).getSlug(),
                "%d units · %s".formatted(i.getUnits(), i.getReference()), i.getAmount(), Direction.OUT,
                i.getStatus().name(), i.getCreatedAt(), null)));
        payouts.forEach(p -> {
            Distribution d = distributions.get(p.getDistributionId());
            Property property = properties.get(d.getPropertyId());
            items.add(new ActivityItem(p.getId(), ActivityType.EXIT_PROCEEDS, property.getName(), property.getSlug(),
                    d.getPeriodLabel() + " · " + p.getUnits() + " units", p.getAmount(), Direction.IN, p.getStatus().name(),
                    p.getCreatedAt(), null));
        });
        trades.forEach(t -> {
            boolean selling = t.getSellerId().equals(investorId);
            Property property = properties.get(t.getPropertyId());
            items.add(new ActivityItem(t.getId(), selling ? ActivityType.UNITS_SOLD : ActivityType.UNITS_BOUGHT,
                    property.getName(), property.getSlug(), "%d units · %s".formatted(t.getUnits(), t.getReference()),
                    t.getAmount(), selling ? Direction.IN : Direction.OUT, t.getStatus().name(), t.getCreatedAt(), null));
        });
        earningDays.forEach(day -> items.add(new ActivityItem(null, ActivityType.DAILY_EARNINGS, null, null,
                day.day().toString(), day.amount(), Direction.IN, "CREDITED",
                IndianTime.startOf(day.day().plusDays(1)), day.properties())));
        withdrawals.forEach(w -> items.add(new ActivityItem(w.getId(), w.isEarly() ? ActivityType.EARLY_EXIT : ActivityType.WITHDRAWAL,
                null, null, w.getReference(), w.getAmount(), Direction.OUT, w.getStatus().name(), w.getCreatedAt(), null)));
        maturities.forEach(m -> {
            Property property = properties.get(m.getPropertyId());
            items.add(new ActivityItem(m.getId(), ActivityType.MATURED, property.getName(), property.getSlug(),
                    "%d units".formatted(m.getUnits()), m.total(), Direction.IN, "CREDITED",
                    IndianTime.startOf(m.getMaturedOn()), null));
        });
        return items.stream().sorted(Comparator.comparing(ActivityItem::at).reversed()).limit(LIMIT).toList();
    }

    public enum ActivityType { SUBSCRIPTION, REINVESTMENT, DAILY_EARNINGS, MATURED, WITHDRAWAL, EARLY_EXIT, EXIT_PROCEEDS, UNITS_BOUGHT, UNITS_SOLD }

    public enum Direction { IN, OUT }

    public record ActivityItem(UUID id, ActivityType type, String propertyName, String propertySlug, String detail,
                               BigDecimal amount, Direction direction, String status, Instant at,
                               Integer propertyCount) {
    }
}
