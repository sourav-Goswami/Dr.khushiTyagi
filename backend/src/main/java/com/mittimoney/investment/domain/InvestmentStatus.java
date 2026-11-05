package com.mittimoney.investment.domain;

/**
 * Subscription lifecycle:
 * <pre>
 *   PENDING_PAYMENT ──submit ref──▶ PAYMENT_SUBMITTED ──manager confirms──▶ CONFIRMED
 *        │  │                              │
 *        │  └──(Razorpay verified)─────────┴──────────────────────────────▶ CONFIRMED
 *        ├──investor cancels──▶ CANCELLED
 *        ├──reservation lapses──▶ EXPIRED
 *        └──manager rejects (also from PAYMENT_SUBMITTED)──▶ REJECTED
 * </pre>
 * While PENDING_PAYMENT or PAYMENT_SUBMITTED the units stay reserved on the property.
 */
public enum InvestmentStatus {
    PENDING_PAYMENT, PAYMENT_SUBMITTED, CONFIRMED, REJECTED, CANCELLED, EXPIRED;

    public boolean holdsReservation() {
        return this == PENDING_PAYMENT || this == PAYMENT_SUBMITTED;
    }
}
