package com.mittimoney.distribution.web;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

public final class DistributionRequests {

    private DistributionRequests() {
    }

    public record DeclareExit(@NotNull UUID propertyId,
                              @NotNull @DecimalMin("100000.00") BigDecimal salePrice,
                              @NotNull @DecimalMin("0.00") BigDecimal expenses,
                              @Size(max = 500) String note) {
    }
}
