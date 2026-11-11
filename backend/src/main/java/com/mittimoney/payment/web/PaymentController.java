package com.mittimoney.payment.web;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.mittimoney.payment.application.PaymentGateway;
import com.mittimoney.payment.application.ReceivingAccountService;
import com.mittimoney.payment.domain.ReceivingAccount;
import com.mittimoney.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;

/** Which payment rails are available and where to wire funds; and the admin's receiving account (Admin → Receiving account). */
@RestController
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentGateway paymentGateway;
    private final ReceivingAccountService receivingAccount;

    @GetMapping("/api/payments/options")
    public PaymentOptions options() {
        ReceivingAccount account = receivingAccount.account();
        return new PaymentOptions(
                new BankTransfer(account.accountName(), account.accountNumber(), account.ifsc(), account.bankName(), account.branch()),
                new Online(paymentGateway.isEnabled(), paymentGateway.isEnabled() ? paymentGateway.maxAmount() : null));
    }

    @GetMapping("/api/admin/payments/account")
    public ReceivingAccountService.Current account() {
        return receivingAccount.current();
    }

    @PutMapping("/api/admin/payments/account")
    public ReceivingAccountService.Current saveAccount(@AuthenticationPrincipal AuthenticatedUser admin,
                                                       @Valid @RequestBody SaveAccount request) {
        return receivingAccount.save(admin, request.account(), request.basedOn());
    }

    /**
     * @param confirmAccountNumber the account number typed a second time, as banks ask when adding a payee
     * @param basedOn              {@code updatedAt} of the account the admin started editing
     */
    public record SaveAccount(@NotNull @Valid ReceivingAccount account, String confirmAccountNumber, @NotNull Instant basedOn) {

        @JsonIgnore
        @AssertTrue(message = "The two account numbers don't match")
        public boolean isConfirmed() {
            return account == null || account.accountNumber() == null || confirmAccountNumber != null
                    && Objects.equals(account.accountNumber(), confirmAccountNumber.replaceAll("\\s", ""));
        }
    }

    public record PaymentOptions(BankTransfer bankTransfer, Online online) {
    }

    public record BankTransfer(String accountName, String accountNumber, String ifsc, String bankName, String branch) {
    }

    public record Online(boolean enabled, BigDecimal maxAmount) {
    }
}
