package com.mittimoney.investment.domain;

public enum HoldingStatus {
    /** Inside its term, earning the promised return every day. */
    ACTIVE,
    /** An early exit has been requested; it stops earning while the request is reviewed. */
    EXITING,
    /** Matured or exited early: units handed back, money paid to the balance or the bank. */
    CLOSED
}
