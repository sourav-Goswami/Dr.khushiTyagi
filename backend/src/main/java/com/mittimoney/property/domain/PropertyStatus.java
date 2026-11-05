package com.mittimoney.property.domain;

import java.util.EnumSet;
import java.util.Set;

/**
 * Offering lifecycle:
 * <pre>
 *   DRAFT ⇄ COMING_SOON ⇄ OPEN ──(all units allotted)──▶ FULLY_FUNDED ──(asset sold)──▶ EXITED
 * </pre>
 * FULLY_FUNDED and EXITED are reached only through domain events, never set by hand.
 */
public enum PropertyStatus {
    DRAFT, COMING_SOON, OPEN, FULLY_FUNDED, EXITED;

    public Set<PropertyStatus> manualTransitions() {
        return switch (this) {
            case DRAFT -> EnumSet.of(COMING_SOON, OPEN);
            case COMING_SOON -> EnumSet.of(DRAFT, OPEN);
            case OPEN -> EnumSet.of(COMING_SOON, DRAFT);
            case FULLY_FUNDED, EXITED -> EnumSet.noneOf(PropertyStatus.class);
        };
    }

    public boolean isPublic() {
        return this != DRAFT;
    }
}
