package com.mittimoney.earnings.application;

import com.mittimoney.earnings.domain.EarningsLedger;
import com.mittimoney.earnings.domain.PayoutAccount;
import com.mittimoney.earnings.domain.PayoutAccountRepository;
import com.mittimoney.earnings.domain.Withdrawal;
import com.mittimoney.earnings.domain.WithdrawalRepository;
import com.mittimoney.earnings.domain.WithdrawalStatus;
import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.investment.domain.InvestmentClosingEvent;
import com.mittimoney.onboarding.application.OnboardingService;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.ForbiddenException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.util.IndianTime;
import com.mittimoney.shared.util.Money;
import com.mittimoney.shared.util.ReferenceGenerator;
import com.mittimoney.user.domain.Role;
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
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

/**
 * Pays money out to investors' bank accounts.
 * <ul>
 *   <li><b>From the balance</b> (matured investments): any amount up to the balance; approved at once, the payments
 *   desk transfers it.</li>
 *   <li><b>Early exit</b>: a whole investment before its term ends — amount invested plus returns so far. It stops
 *   earning while it is reviewed, needs a manager's and then an admin's approval, and closes once paid. If it is
 *   rejected or cancelled the term carries on and is credited for the days it was paused.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
public class WithdrawalService {

    private final WithdrawalRepository withdrawalRepository;
    private final InvestorBalance balance;
    private final EarningsLedger ledger;
    private final HoldingRepository holdingRepository;
    private final PropertyRepository propertyRepository;
    private final OnboardingService onboardingService;
    private final PayoutAccountRepository payoutAccountRepository;
    private final ReferenceGenerator referenceGenerator;
    private final EarningsProperties properties;
    private final AuditService auditService;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    @Transactional
    public Withdrawal withdrawFromBalance(AuthenticatedUser investor, BigDecimal requestedAmount) {
        onboardingService.requireCompleted(investor.id());
        PayoutAccount account = payoutAccountOf(investor.id());
        balance.lock(investor.id());
        BigDecimal amount = Money.rupees(requestedAmount);
        if (amount.compareTo(properties.minWithdrawal()) < 0) {
            throw new BusinessRuleException("BELOW_MIN_WITHDRAWAL",
                    "The minimum withdrawal is ₹" + properties.minWithdrawal().toPlainString());
        }
        if (amount.compareTo(balance.of(investor.id()).available()) > 0) {
            throw new BusinessRuleException("INSUFFICIENT_BALANCE", "That is more than your balance");
        }
        Withdrawal withdrawal = withdrawalRepository.save(Withdrawal.fromBalance(referenceGenerator.next("WDL"), investor.id(),
                amount, account.getAccountHolder(), account.getAccountNumber(), account.getIfsc()));
        auditService.record(investor, "WITHDRAWAL_REQUESTED", "Withdrawal", withdrawal.getId(), "₹" + amount.toPlainString());
        return withdrawal;
    }

    @Transactional
    public Withdrawal requestEarlyExit(AuthenticatedUser investor, UUID holdingId) {
        onboardingService.requireCompleted(investor.id());
        PayoutAccount account = payoutAccountOf(investor.id());
        Holding holding = lockHolding(holdingId);
        if (!holding.getInvestorId().equals(investor.id())) {
            throw new NotFoundException("Investment");
        }
        holding.beginExit();
        BigDecimal returns = ledger.termReturns(holding.getInvestorId(), holding.getPropertyId(), holding.getTermStartedOn());
        Withdrawal withdrawal = withdrawalRepository.save(Withdrawal.earlyExit(referenceGenerator.next("EXT"), investor.id(),
                holdingId, holding.getCostBasis(), Money.rupees(returns), IndianTime.today(clock), account.getAccountHolder(),
                account.getAccountNumber(), account.getIfsc()));
        auditService.record(investor, "EARLY_EXIT_REQUESTED", "Withdrawal", withdrawal.getId(),
                "₹%s + ₹%s returns".formatted(withdrawal.getPrincipal().toPlainString(), returns.toPlainString()));
        return withdrawal;
    }

    @Transactional(readOnly = true)
    public Optional<PayoutAccount> findPayoutAccount(UUID investorId) {
        return payoutAccountRepository.findByUserId(investorId);
    }

    /** Saves (or replaces) where withdrawals are paid; requests already made keep the account they were made to. */
    @Transactional
    public PayoutAccount savePayoutAccount(AuthenticatedUser investor, String holder, String accountNumber, String ifsc) {
        PayoutAccount account = payoutAccountRepository.findByUserId(investor.id())
                .map(existing -> {
                    existing.update(holder, accountNumber, ifsc);
                    return existing;
                })
                .orElseGet(() -> payoutAccountRepository.save(new PayoutAccount(investor.id(), holder, accountNumber, ifsc)));
        auditService.record(investor, "PAYOUT_ACCOUNT_SAVED", "PayoutAccount", account.getId(), ifsc + " " + account.maskedNumber());
        return account;
    }

    /**
     * Moves an early exit one approval forward: a manager (or admin) gives the first approval, then an admin other
     * than that person gives the second. Withdrawals from the balance skip this — they start approved.
     */
    @Transactional
    public Withdrawal approve(AuthenticatedUser approver, UUID id) {
        Withdrawal withdrawal = get(id);
        Instant now = clock.instant();
        if (withdrawal.getStatus() == WithdrawalStatus.AWAITING_ADMIN) {
            if (approver.role() != Role.ADMIN) {
                throw new ForbiddenException("Only an admin can give the final approval");
            }
            withdrawal.approveAsAdmin(approver.id(), now);
            auditService.record(approver, "EARLY_EXIT_ADMIN_APPROVED", "Withdrawal", id, withdrawal.getReference());
        } else {
            withdrawal.approveAsManager(approver.id(), now);
            auditService.record(approver, "EARLY_EXIT_MANAGER_APPROVED", "Withdrawal", id, withdrawal.getReference());
        }
        return withdrawal;
    }

    /** Records the bank transfer. An early exit closes its investment here and hands the units back. */
    @Transactional
    public Withdrawal markPaid(AuthenticatedUser manager, UUID id, String paymentReference) {
        Withdrawal withdrawal = get(id);
        withdrawal.markPaid(manager.id(), paymentReference.trim(), clock.instant());
        if (withdrawal.isEarly()) {
            Holding holding = lockHolding(withdrawal.getHoldingId());
            Property property = propertyRepository.findById(holding.getPropertyId()).orElseThrow();
            events.publishEvent(new InvestmentClosingEvent(holding.getInvestorId(), holding.getPropertyId()));
            property.releaseSoldUnits(holding.close());
        }
        auditService.record(manager, "WITHDRAWAL_PAID", "Withdrawal", id,
                "%s · ₹%s · UTR %s".formatted(withdrawal.getReference(), withdrawal.getAmount().toPlainString(), paymentReference));
        return withdrawal;
    }

    @Transactional
    public Withdrawal reject(AuthenticatedUser manager, UUID id, String reason) {
        Withdrawal withdrawal = get(id);
        withdrawal.reject(manager.id(), reason, clock.instant());
        resumeIfEarly(withdrawal);
        auditService.record(manager, "WITHDRAWAL_REJECTED", "Withdrawal", id, reason);
        return withdrawal;
    }

    @Transactional
    public Withdrawal cancel(AuthenticatedUser investor, UUID id) {
        Withdrawal withdrawal = get(id);
        if (!withdrawal.getInvestorId().equals(investor.id())) {
            throw new NotFoundException("Withdrawal");
        }
        withdrawal.cancel(clock.instant());
        resumeIfEarly(withdrawal);
        return withdrawal;
    }

    @Transactional(readOnly = true)
    public Page<Withdrawal> mine(UUID investorId, Pageable pageable) {
        return withdrawalRepository.findByInvestorId(investorId, pageable);
    }

    @Transactional(readOnly = true)
    public Page<Withdrawal> byStatus(Collection<WithdrawalStatus> statuses, Pageable pageable) {
        return withdrawalRepository.findByStatusIn(statuses, pageable);
    }

    /** The term carries on, credited for the days it was paused (the nightly job matures it if it is now due). */
    private void resumeIfEarly(Withdrawal withdrawal) {
        if (!withdrawal.isEarly()) {
            return;
        }
        Holding holding = lockHolding(withdrawal.getHoldingId());
        holding.resumeAfterExit();
        holdingRepository.flush(); // the catch-up credits below are plain SQL and must see the term running again
        LocalDate yesterday = IndianTime.today(clock).minusDays(1);
        for (LocalDate day = withdrawal.getExitRequestedOn().minusDays(1); !day.isAfter(yesterday); day = day.plusDays(1)) {
            ledger.creditHoldingDay(holding.getId(), day, clock.instant());
        }
    }

    /** Lock order: property, then holding. */
    private Holding lockHolding(UUID holdingId) {
        Holding holding = holdingRepository.findById(holdingId).orElseThrow(() -> new NotFoundException("Investment"));
        propertyRepository.findByIdForUpdate(holding.getPropertyId());
        return holdingRepository.findForUpdate(holding.getInvestorId(), holding.getPropertyId()).orElseThrow();
    }

    private Withdrawal get(UUID id) {
        return withdrawalRepository.findById(id).orElseThrow(() -> new NotFoundException("Withdrawal"));
    }

    private PayoutAccount payoutAccountOf(UUID investorId) {
        return payoutAccountRepository.findByUserId(investorId).orElseThrow(() ->
                new BusinessRuleException("PAYOUT_ACCOUNT_REQUIRED", "Add the bank account to pay your withdrawals to"));
    }
}
