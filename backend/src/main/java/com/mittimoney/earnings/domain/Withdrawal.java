package com.mittimoney.earnings.domain;

import com.mittimoney.shared.domain.BaseEntity;
import com.mittimoney.shared.error.BusinessRuleException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Money going to an investor's bank account: either part of their balance (approved at once, the payments desk
 * pays it) or an <em>early exit</em> — a whole investment taken out before its term ends, which needs a manager's
 * and then an admin's approval. Bank details are copied from the payout account at request time, so a later
 * change can't redirect a request already made.
 */
@Getter
@Entity
@Table(name = "withdrawals")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Withdrawal extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String reference;

    @Column(name = "investor_id", nullable = false)
    private UUID investorId;

    @Column(nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private WithdrawalStatus status;

    @Column(name = "bank_account_holder", nullable = false)
    private String bankAccountHolder;

    @Column(name = "bank_account_number", nullable = false)
    private String bankAccountNumber;

    @Column(name = "bank_ifsc", nullable = false)
    private String bankIfsc;

    /** An early exit of {@link #holdingId}; needs two approvals. */
    @Column(nullable = false)
    private boolean early;

    @Column(name = "holding_id")
    private UUID holdingId;

    /** For early exits: the amount invested and the returns earned so far that make up {@link #amount}. */
    private BigDecimal principal;

    private BigDecimal returns;

    @Column(name = "exit_requested_on")
    private LocalDate exitRequestedOn;

    @Column(name = "manager_approved_by")
    private UUID managerApprovedBy;

    @Column(name = "manager_approved_at")
    private Instant managerApprovedAt;

    @Column(name = "admin_approved_by")
    private UUID adminApprovedBy;

    @Column(name = "admin_approved_at")
    private Instant adminApprovedAt;

    @Column(name = "payment_reference")
    private String paymentReference;

    @Column(name = "rejection_reason")
    private String rejectionReason;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Column(name = "decided_by")
    private UUID decidedBy;

    public static Withdrawal fromBalance(String reference, UUID investorId, BigDecimal amount, String holder,
                                         String accountNumber, String ifsc) {
        return new Withdrawal(reference, investorId, amount, false, holder, accountNumber, ifsc);
    }

    public static Withdrawal earlyExit(String reference, UUID investorId, UUID holdingId, BigDecimal principal,
                                       BigDecimal returns, LocalDate requestedOn, String holder, String accountNumber,
                                       String ifsc) {
        Withdrawal withdrawal = new Withdrawal(reference, investorId, principal.add(returns), true, holder, accountNumber, ifsc);
        withdrawal.holdingId = holdingId;
        withdrawal.principal = principal;
        withdrawal.returns = returns;
        withdrawal.exitRequestedOn = requestedOn;
        return withdrawal;
    }

    private Withdrawal(String reference, UUID investorId, BigDecimal amount, boolean early, String bankAccountHolder,
                       String bankAccountNumber, String bankIfsc) {
        this.early = early;
        this.reference = reference;
        this.investorId = investorId;
        this.amount = amount;
        this.bankAccountHolder = bankAccountHolder;
        this.bankAccountNumber = bankAccountNumber;
        this.bankIfsc = bankIfsc;
        this.status = early ? WithdrawalStatus.AWAITING_MANAGER : WithdrawalStatus.APPROVED;
    }

    /** First approval of an early withdrawal, by a manager (or an admin acting as one). */
    public void approveAsManager(UUID approver, Instant at) {
        requireStatus(WithdrawalStatus.AWAITING_MANAGER);
        this.managerApprovedBy = approver;
        this.managerApprovedAt = at;
        this.status = WithdrawalStatus.AWAITING_ADMIN;
    }

    /** Second approval of an early withdrawal; must come from an admin other than the first approver. */
    public void approveAsAdmin(UUID admin, Instant at) {
        requireStatus(WithdrawalStatus.AWAITING_ADMIN);
        if (admin.equals(managerApprovedBy)) {
            throw new BusinessRuleException("SECOND_APPROVER_REQUIRED", "A different person must give the admin approval");
        }
        this.adminApprovedBy = admin;
        this.adminApprovedAt = at;
        this.status = WithdrawalStatus.APPROVED;
    }

    public void markPaid(UUID manager, String paymentReference, Instant at) {
        requireStatus(WithdrawalStatus.APPROVED);
        this.status = WithdrawalStatus.PAID;
        this.paymentReference = paymentReference;
        this.decidedBy = manager;
        this.decidedAt = at;
    }

    public void reject(UUID manager, String reason, Instant at) {
        requireOpen();
        this.status = WithdrawalStatus.REJECTED;
        this.rejectionReason = reason;
        this.decidedBy = manager;
        this.decidedAt = at;
    }

    public void cancel(Instant at) {
        requireOpen();
        this.status = WithdrawalStatus.CANCELLED;
        this.decidedAt = at;
    }

    private void requireStatus(WithdrawalStatus expected) {
        if (status != expected) {
            throw new BusinessRuleException("INVALID_WITHDRAWAL_STATE", "This withdrawal is not at that step");
        }
    }

    private void requireOpen() {
        if (!status.isOpen()) {
            throw new BusinessRuleException("INVALID_WITHDRAWAL_STATE", "This withdrawal has already been processed");
        }
    }
}
