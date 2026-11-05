package com.mittimoney.earnings.web;

import com.mittimoney.earnings.domain.Withdrawal;
import com.mittimoney.earnings.domain.WithdrawalStatus;
import com.mittimoney.user.domain.User;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Investors see their account number masked; managers see it in full to make the transfer. Early exits also say
 * which investment they close ({@code propertyName}) and how the amount splits.
 */
public record WithdrawalResponse(UUID id, String reference, BigDecimal amount, WithdrawalStatus status, boolean early,
                                 String propertyName, BigDecimal principal, BigDecimal returns,
                                 Instant managerApprovedAt, Instant adminApprovedAt, String bankAccountHolder,
                                 String bankAccountNumber, String bankIfsc, String paymentReference,
                                 String rejectionReason, Instant requestedAt, Instant decidedAt, UUID investorId,
                                 String investorName, String investorEmail) {

    static WithdrawalResponse forInvestor(Withdrawal w, String propertyName) {
        String account = w.getBankAccountNumber();
        return of(w, propertyName, "•••• " + account.substring(Math.max(0, account.length() - 4)), null);
    }

    static WithdrawalResponse forManager(Withdrawal w, String propertyName, User investor) {
        return of(w, propertyName, w.getBankAccountNumber(), investor);
    }

    private static WithdrawalResponse of(Withdrawal w, String propertyName, String accountNumber, User investor) {
        return new WithdrawalResponse(w.getId(), w.getReference(), w.getAmount(), w.getStatus(), w.isEarly(), propertyName,
                w.getPrincipal(), w.getReturns(), w.getManagerApprovedAt(), w.getAdminApprovedAt(), w.getBankAccountHolder(),
                accountNumber, w.getBankIfsc(), w.getPaymentReference(), w.getRejectionReason(), w.getCreatedAt(),
                w.getDecidedAt(), investor == null ? null : investor.getId(), investor == null ? null : investor.getFullName(),
                investor == null ? null : investor.getEmail());
    }
}
