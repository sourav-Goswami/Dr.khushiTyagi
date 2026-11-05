package com.mittimoney.earnings.web;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public final class WithdrawalRequests {

    private WithdrawalRequests() {
    }

    public record Create(@NotNull @DecimalMin("1.00") @Digits(integer = 14, fraction = 2) BigDecimal amount) {
    }

    public record MarkPaid(
            @NotBlank @Size(min = 6, max = 40) @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Use the UTR / reference exactly as shown by the bank")
            String paymentReference) {
    }

    public record SavePayoutAccount(
            @NotBlank @Size(min = 2, max = 120) String accountHolder,
            @NotBlank @Pattern(regexp = "^[0-9]{9,18}$", message = "Account numbers have 9–18 digits") String accountNumber,
            @NotBlank @Pattern(regexp = "^[A-Za-z]{4}0[A-Za-z0-9]{6}$", message = "Enter a valid IFSC, e.g. HDFC0001234") String ifsc) {
    }

    public record Reject(@NotBlank @Size(max = 500) String reason) {
    }
}
