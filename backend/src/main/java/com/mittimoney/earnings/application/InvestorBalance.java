package com.mittimoney.earnings.application;

import com.mittimoney.earnings.domain.MaturityRepository;
import com.mittimoney.earnings.domain.WithdrawalRepository;
import com.mittimoney.earnings.domain.WithdrawalStatus;
import com.mittimoney.investment.domain.InvestmentRepository;
import com.mittimoney.shared.util.Money;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.EnumSet;
import java.util.UUID;

/**
 * An investor's Mitti Money balance: money from matured investments, less what has been withdrawn (or is on its
 * way out) and what has been reinvested. Anything that spends it takes {@link #lock} first.
 */
@Component
@RequiredArgsConstructor
public class InvestorBalance {

    private final MaturityRepository maturityRepository;
    private final WithdrawalRepository withdrawalRepository;
    private final InvestmentRepository investmentRepository;
    private final JdbcClient jdbc;

    @Transactional(readOnly = true)
    public Snapshot of(UUID investorId) {
        BigDecimal paidIn = maturityRepository.totalPaidIn(investorId);
        BigDecimal withdrawn = withdrawalRepository.sumFromBalance(investorId, EnumSet.of(WithdrawalStatus.PAID));
        BigDecimal inProgress = withdrawalRepository.sumFromBalance(investorId, WithdrawalStatus.OPEN);
        BigDecimal reinvested = investmentRepository.sumReinvested(investorId);
        BigDecimal available = paidIn.subtract(withdrawn).subtract(inProgress).subtract(reinvested).max(BigDecimal.ZERO);
        return new Snapshot(Money.rupees(available), Money.rupees(paidIn), Money.rupees(withdrawn), Money.rupees(inProgress),
                Money.rupees(reinvested));
    }

    /** Serialises everything that spends an investor's balance, so two requests can't spend the same money. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void lock(UUID investorId) {
        jdbc.sql("SELECT pg_advisory_xact_lock(hashtextextended(?, 0))").param(investorId.toString()).query().singleRow();
    }

    /**
     * @param paidIn     everything matured investments have paid into the balance
     * @param inProgress withdrawals requested but not yet paid
     */
    public record Snapshot(BigDecimal available, BigDecimal paidIn, BigDecimal withdrawn, BigDecimal inProgress,
                           BigDecimal reinvested) {
    }
}
