package com.mittimoney.property.domain;

import java.math.BigDecimal;
import java.util.List;

/** Descriptive, freely-editable attributes of a property. */
public record PropertyProfile(String name, String tagline, String description, String locality, String city,
                              String state, PropertyType type, String tag, BigDecimal grossYield,
                              BigDecimal promisedReturn, Integer termMonths,
                              BigDecimal targetMultiple, int holdingPeriodYears, BigDecimal areaSqft, Integer bedrooms,
                              Integer bathrooms, String tenant, BigDecimal monthlyRent, boolean featured,
                              List<String> highlights) {
}
