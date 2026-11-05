package com.mittimoney.platform.application;

import com.mittimoney.earnings.domain.EarningsLedger;
import com.mittimoney.earnings.domain.WithdrawalRepository;
import com.mittimoney.earnings.domain.WithdrawalStatus;
import com.mittimoney.exchange.domain.TradeRepository;
import com.mittimoney.exchange.domain.TradeStatus;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.investment.domain.InvestmentRepository;
import com.mittimoney.investment.domain.InvestmentStatus;
import com.mittimoney.onboarding.domain.InvestorProfileRepository;
import com.mittimoney.lead.domain.LeadRepository;
import com.mittimoney.lead.domain.LeadStatus;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.shared.util.Money;
import com.mittimoney.user.domain.Role;
import com.mittimoney.user.domain.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PlatformStatsService {

    private static final EnumSet<PropertyStatus> LIVE = EnumSet.of(PropertyStatus.OPEN, PropertyStatus.FULLY_FUNDED);

    private final PropertyRepository propertyRepository;
    private final HoldingRepository holdingRepository;
    private final InvestmentRepository investmentRepository;
    private final EarningsLedger earningsLedger;
    private final WithdrawalRepository withdrawalRepository;
    private final InvestorProfileRepository investorProfileRepository;
    private final TradeRepository tradeRepository;
    private final LeadRepository leadRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    /** Headline numbers for the public site. */
    public PublicStats publicStats() {
        return new PublicStats(
                Money.rupees(propertyRepository.sumValuationByStatusIn(EnumSet.of(PropertyStatus.OPEN, PropertyStatus.FULLY_FUNDED, PropertyStatus.EXITED))),
                propertyRepository.countByStatusIn(LIVE),
                holdingRepository.countDistinctInvestors(),
                Money.rupees(earningsLedger.totalCredited()),
                propertyRepository.averagePromisedReturnByStatusIn(LIVE).setScale(1, RoundingMode.HALF_EVEN));
    }

    /** Work queues for the manager console. */
    public ManagerQueues managerQueues() {
        return new ManagerQueues(
                investorProfileRepository.countByCompletedAtAfter(clock.instant().minus(Duration.ofDays(7))),
                investmentRepository.countByStatus(InvestmentStatus.PAYMENT_SUBMITTED),
                investmentRepository.countByStatus(InvestmentStatus.PENDING_PAYMENT),
                tradeRepository.countByStatus(TradeStatus.PENDING_SETTLEMENT),
                withdrawalRepository.countByStatus(WithdrawalStatus.APPROVED),
                withdrawalRepository.countByStatus(WithdrawalStatus.AWAITING_MANAGER),
                withdrawalRepository.countByStatus(WithdrawalStatus.AWAITING_ADMIN),
                leadRepository.countByStatus(LeadStatus.NEW),
                Money.rupees(investmentRepository.sumConfirmedAmount()));
    }

    public AdminOverview adminOverview() {
        Map<Role, Long> usersByRole = new EnumMap<>(Role.class);
        userRepository.countGroupedByRole().forEach(rc -> usersByRole.put(rc.getRole(), rc.getTotal()));
        List<MonthlyAmount> raised = investmentRepository.monthlyConfirmedSince(clock.instant().minus(Duration.ofDays(365)))
                .stream().map(m -> new MonthlyAmount(m.getMonth(), Money.rupees(m.getTotal()))).toList();
        return new AdminOverview(publicStats(), managerQueues(), usersByRole, raised);
    }

    public record PublicStats(BigDecimal assetsUnderManagement, long liveProperties, long investors,
                              BigDecimal returnsCredited, BigDecimal averagePromisedReturn) {
    }

    /** {@code newInvestors}: investors who finished onboarding in the last 7 days — people to call. */
    public record ManagerQueues(long newInvestors, long paymentsToVerify, long awaitingPayment, long tradesToSettle,
                                long withdrawalsToPay, long earlyWithdrawalsToReview,
                                long earlyWithdrawalsForAdmin, long newLeads, BigDecimal capitalRaised) {
    }

    public record MonthlyAmount(String month, BigDecimal amount) {
    }

    public record AdminOverview(PublicStats platform, ManagerQueues queues, Map<Role, Long> usersByRole,
                                List<MonthlyAmount> capitalRaisedByMonth) {
    }
}
