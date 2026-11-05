package com.mittimoney.distribution.application;

import java.util.UUID;

/** Published inside the exit transaction so other modules (e.g. the exchange) can close out positions. */
public record PropertyExitedEvent(UUID propertyId) {
}
