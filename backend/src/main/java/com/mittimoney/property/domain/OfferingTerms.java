package com.mittimoney.property.domain;

import java.math.BigDecimal;

/** How the SPV is split: unit price = asset value ÷ total units. */
public record OfferingTerms(BigDecimal assetValue, int totalUnits, int minUnits) {
}
