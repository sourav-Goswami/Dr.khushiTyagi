package com.mittimoney.exchange.domain;

public enum TradeStatus {
    /** Buyer committed and wired funds; units are earmarked but ownership hasn't moved yet. */
    PENDING_SETTLEMENT,
    /** Manager confirmed funds; units transferred seller → buyer. */
    SETTLED,
    CANCELLED
}
