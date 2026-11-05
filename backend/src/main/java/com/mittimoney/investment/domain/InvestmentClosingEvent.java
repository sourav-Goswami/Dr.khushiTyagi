package com.mittimoney.investment.domain;

import java.util.UUID;

/**
 * Published just before an investor's holding in an offering closes (matured or exited early), inside the same
 * transaction, so anything tied to those units — exchange listings and unsettled sales — can be released first.
 */
public record InvestmentClosingEvent(UUID investorId, UUID propertyId) {
}
