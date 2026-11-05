package com.mittimoney.analytics.domain;

/** What a visitor did. Anything else the browser sends is ignored. */
public enum EventType {
    /** Opened a page; on an offering's page it carries the offering. */
    PAGE_VIEW,
    /** Moved the returns calculator. */
    CALCULATOR_USED,
    /** Opened the invest flow for an offering. */
    INVEST_START,
    /** Sent the contact / call-back form. */
    LEAD_SUBMITTED,
    /** Created an investor account. */
    SIGN_UP
}
