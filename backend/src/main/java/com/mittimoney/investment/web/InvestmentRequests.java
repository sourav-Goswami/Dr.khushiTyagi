package com.mittimoney.investment.web;

import com.mittimoney.investment.domain.PaymentMethod;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public final class InvestmentRequests {

    private InvestmentRequests() {
    }

    public record Subscribe(@NotNull UUID propertyId, @NotNull @Min(1) Integer units, @NotNull PaymentMethod paymentMethod) {
    }

    public record SubmitPayment(
            @NotBlank @Size(min = 6, max = 40) @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Use the UTR / reference exactly as shown by your bank")
            String paymentReference) {
    }

    public record VerifyGatewayPayment(@NotBlank String razorpayOrderId, @NotBlank String razorpayPaymentId,
                                       @NotBlank String razorpaySignature) {
    }

    public record Reject(@NotBlank @Size(max = 500) String reason) {
    }
}
