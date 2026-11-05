package com.mittimoney.investment.domain;

public enum PaymentMethod {
    /** NEFT/RTGS to the SPV escrow account; a manager reconciles and confirms. */
    BANK_TRANSFER,
    /** Online checkout; confirmed automatically once the gateway signature verifies. */
    RAZORPAY,
    /** Paid from the investor's Mitti Money balance (matured money being reinvested); allotted at once. */
    BALANCE
}
