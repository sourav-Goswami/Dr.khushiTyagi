package com.mittimoney.payment.web;

import com.mittimoney.payment.application.PaymentGateway;
import com.mittimoney.shared.config.CompanyProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

/** Tells the client which payment rails are available and where to wire funds. */
@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentGateway paymentGateway;
    private final CompanyProperties company;

    @GetMapping("/options")
    public PaymentOptions options() {
        return new PaymentOptions(
                new BankTransfer(company.bankAccountName(), company.bankAccountNumber(), company.bankIfsc(), company.bankName()),
                new Online(paymentGateway.isEnabled(), paymentGateway.isEnabled() ? paymentGateway.maxAmount() : null));
    }

    public record PaymentOptions(BankTransfer bankTransfer, Online online) {
    }

    public record BankTransfer(String accountName, String accountNumber, String ifsc, String bankName) {
    }

    public record Online(boolean enabled, BigDecimal maxAmount) {
    }
}
