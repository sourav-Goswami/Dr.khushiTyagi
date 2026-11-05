package com.mittimoney.exchange.web;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

public final class ExchangeRequests {

    private ExchangeRequests() {
    }

    public record CreateListing(@NotNull UUID propertyId, @NotNull @Min(1) Integer units,
                                @NotNull @DecimalMin("1.00") BigDecimal pricePerUnit) {
    }

    public record Buy(@NotNull @Min(1) Integer units,
                      @NotBlank @Size(min = 6, max = 40) @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Use the UTR / reference exactly as shown by your bank")
                      String paymentReference) {
    }
}
