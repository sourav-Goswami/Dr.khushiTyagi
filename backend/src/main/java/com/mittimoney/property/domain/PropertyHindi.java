package com.mittimoney.property.domain;

import java.util.List;

/**
 * The Hindi version of an offering's customer-facing text. Any field left blank falls back to the English text, so
 * offerings without a translation keep working exactly as before.
 */
public record PropertyHindi(String name, String tagline, String description, String locality, String city, String state,
                            String tenant, List<String> highlights) {

    public static final PropertyHindi EMPTY = new PropertyHindi(null, null, null, null, null, null, null, List.of());

    /** Trims every field and turns blanks into "no translation". */
    public PropertyHindi normalized() {
        return new PropertyHindi(clean(name), clean(tagline), clean(description), clean(locality), clean(city), clean(state), clean(tenant),
                highlights == null ? List.of() : highlights.stream().map(PropertyHindi::clean).filter(h -> h != null).toList());
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
