package com.mittimoney.earnings.domain;

import java.util.EnumSet;
import java.util.Set;

/**
 * Normal withdrawals (returns past their lock-in) start at {@link #APPROVED}, ready for the payments desk. Early
 * withdrawals need a manager's and then an admin's approval first.
 */
public enum WithdrawalStatus {
    AWAITING_MANAGER,
    AWAITING_ADMIN,
    /** Approved and waiting for the payments desk to transfer the money. */
    APPROVED,
    PAID,
    REJECTED,
    /** Withdrawn by the investor before it was paid. */
    CANCELLED;

    /** Requests that still hold back part of the balance. */
    public static final Set<WithdrawalStatus> OPEN = EnumSet.of(AWAITING_MANAGER, AWAITING_ADMIN, APPROVED);

    public boolean isOpen() {
        return OPEN.contains(this);
    }
}
