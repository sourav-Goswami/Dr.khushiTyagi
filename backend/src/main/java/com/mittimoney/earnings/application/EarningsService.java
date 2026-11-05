package com.mittimoney.earnings.application;

import com.mittimoney.earnings.domain.EarningsLedger;
import com.mittimoney.earnings.domain.Maturity;
import com.mittimoney.earnings.domain.MaturityRepository;
import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.investment.domain.HoldingStatus;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.util.IndianTime;
import com.mittimoney.shared.util.Money;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * An investor's money at a glance: what is in their balance (matured, withdrawable or reinvestable), what is still
 * invested and growing, and how fast it grows right now (which the app animates between nightly credits).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EarningsService {

    private final EarningsLedger ledger;
    private final InvestorBalance balance;
    private final MaturityRepository maturityRepository;
    private final HoldingRepository holdingRepository;
    private final PropertyRepository propertyRepository;
    private final EarningsAccrualService accrualService;
    private final EarningsProperties properties;

    public Summary summaryOf(UUID investorId) {
        LocalDate today = accrualService.today();
        InvestorBalance.Snapshot cash = balance.of(investorId);
        LocalDate creditedThrough = ledger.lastAccruedDay().orElse(today.minusDays(1));
        Instant accruingSince = IndianTime.startOf(creditedThrough.plusDays(1));

        List<Holding> running = holdingRepository.findByInvestorIdAndUnitsGreaterThan(investorId, 0).stream()
                .filter(h -> h.getStatus() != HoldingStatus.CLOSED)
                .toList();
        Map<UUID, Property> properties = propertyRepository.findAllById(running.stream().map(Holding::getPropertyId).toList())
                .stream().collect(Collectors.toMap(Property::getId, Function.identity()));
        Map<UUID, BigDecimal> termReturns = ledger.runningTermReturns(investorId);
        BigDecimal invested = running.stream().map(Holding::getCostBasis).reduce(Money.zero(), BigDecimal::add);
        BigDecimal growing = running.stream().map(h -> termReturns.getOrDefault(h.getPropertyId(), BigDecimal.ZERO))
                .reduce(Money.zero(), BigDecimal::add);
        // Holdings that started today are credited from tomorrow.
        BigDecimal dailyRate = running.stream()
                .filter(h -> properties.get(h.getPropertyId()).accruesReturns() && h.getTermStartedOn().isBefore(creditedThrough.plusDays(1)))
                .map(Holding::dailyReturn)
                .reduce(Money.zero(), BigDecimal::add);
        Holding next = running.stream().filter(Holding::isActive).min(Comparator.comparing(Holding::getMaturesOn)).orElse(null);

        return new Summary(cash.available(), cash.inProgress(), cash.withdrawn(), cash.reinvested(), Money.rupees(invested),
                Money.rupees(growing), running.size(), next == null ? null : next.getMaturesOn(),
                next == null ? null : Money.rupees(next.getCostBasis().add(termReturns.getOrDefault(next.getPropertyId(), BigDecimal.ZERO))),
                dailyRate, Money.rupees(ledger.totalFor(investorId)), creditedThrough, accruingSince, this.properties.minWithdrawal(),
                ledger.dailyTotals(investorId, today.minusDays(30)).stream()
                        .map(d -> new DayEarning(d.day(), Money.rupees(d.amount()), d.properties())).toList(),
                ledger.monthlyTotals(investorId, today.withDayOfMonth(1).minusMonths(11)).stream()
                        .map(m -> new MonthEarning(m.month(), Money.rupees(m.amount()))).toList());
    }

    public List<CompletedTerm> completedTerms(UUID investorId) {
        List<Maturity> maturities = maturityRepository.findTop50ByInvestorIdOrderByMaturedOnDesc(investorId);
        Map<UUID, Property> byId = propertyRepository.findAllById(maturities.stream().map(Maturity::getPropertyId).toList())
                .stream().collect(Collectors.toMap(Property::getId, Function.identity()));
        return maturities.stream().map(m -> {
            Property p = byId.get(m.getPropertyId());
            return new CompletedTerm(m.getId(), p.getName(), p.getSlug(), m.getUnits(), m.getPrincipal(), m.getReturns(),
                    m.total(), m.getStartedOn(), m.getMaturedOn());
        }).toList();
    }

    /**
     * @param balance        matured money that can be withdrawn or reinvested now
     * @param invested       amount invested in running terms
     * @param growing        returns credited to running terms so far (paid into the balance when each term ends)
     * @param nextMaturityOn when the next running term ends, and {@code nextMaturityAmount} what it will pay in
     * @param totalEarned    every return ever credited
     * @param accruingSince  start of the first day not yet credited (the live counter runs from here)
     */
    public record Summary(BigDecimal balance, BigDecimal withdrawalsInProgress, BigDecimal withdrawn, BigDecimal reinvested,
                          BigDecimal invested, BigDecimal growing, int runningInvestments, LocalDate nextMaturityOn,
                          BigDecimal nextMaturityAmount, BigDecimal dailyRate, BigDecimal totalEarned,
                          LocalDate creditedThrough, Instant accruingSince, BigDecimal minWithdrawal,
                          List<DayEarning> recentDays, List<MonthEarning> byMonth) {
    }

    public record CompletedTerm(UUID id, String propertyName, String propertySlug, int units, BigDecimal principal,
                                BigDecimal returns, BigDecimal total, LocalDate startedOn, LocalDate maturedOn) {
    }

    public record DayEarning(LocalDate day, BigDecimal amount, int properties) {
    }

    public record MonthEarning(String month, BigDecimal amount) {
    }
}
