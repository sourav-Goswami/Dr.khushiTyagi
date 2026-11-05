package com.mittimoney.earnings.web;

import com.mittimoney.earnings.application.EarningsService;
import com.mittimoney.earnings.application.WithdrawalService;
import com.mittimoney.earnings.domain.PayoutAccount;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/earnings")
@PreAuthorize("hasRole('INVESTOR')")
@RequiredArgsConstructor
public class EarningsController {

    private final EarningsService earningsService;
    private final WithdrawalService withdrawalService;
    private final WithdrawalViews views;

    @GetMapping
    public EarningsService.Summary summary(@AuthenticationPrincipal AuthenticatedUser investor) {
        return earningsService.summaryOf(investor.id());
    }

    @GetMapping("/withdrawals")
    public PageResponse<WithdrawalResponse> withdrawals(@AuthenticationPrincipal AuthenticatedUser investor,
                                                        @RequestParam(defaultValue = "0") int page,
                                                        @RequestParam(defaultValue = "20") int size) {
        return views.forInvestor(withdrawalService.mine(investor.id(), PageRequests.newestFirst(page, size)));
    }

    @GetMapping("/completed")
    public List<EarningsService.CompletedTerm> completed(@AuthenticationPrincipal AuthenticatedUser investor) {
        return earningsService.completedTerms(investor.id());
    }

    /** Withdraws from the balance (matured money). */
    @PostMapping("/withdrawals")
    @ResponseStatus(HttpStatus.CREATED)
    public WithdrawalResponse withdraw(@AuthenticationPrincipal AuthenticatedUser investor,
                                       @Valid @RequestBody WithdrawalRequests.Create request) {
        return views.forInvestor(withdrawalService.withdrawFromBalance(investor, request.amount()));
    }

    /** Asks to take a whole running investment out before its term ends (needs manager and admin approval). */
    @PostMapping("/investments/{holdingId}/early-exit")
    @ResponseStatus(HttpStatus.CREATED)
    public WithdrawalResponse earlyExit(@AuthenticationPrincipal AuthenticatedUser investor, @PathVariable UUID holdingId) {
        return views.forInvestor(withdrawalService.requestEarlyExit(investor, holdingId));
    }

    /** Masked; empty (204) until the investor adds one. */
    @GetMapping("/payout-account")
    public ResponseEntity<PayoutAccountView> payoutAccount(@AuthenticationPrincipal AuthenticatedUser investor) {
        return withdrawalService.findPayoutAccount(investor.id()).map(PayoutAccountView::of).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping("/payout-account")
    public PayoutAccountView savePayoutAccount(@AuthenticationPrincipal AuthenticatedUser investor,
                                               @Valid @RequestBody WithdrawalRequests.SavePayoutAccount request) {
        return PayoutAccountView.of(withdrawalService.savePayoutAccount(investor, request.accountHolder().trim(),
                request.accountNumber(), request.ifsc().toUpperCase()));
    }

    @PostMapping("/withdrawals/{id}/cancel")
    public WithdrawalResponse cancel(@AuthenticationPrincipal AuthenticatedUser investor, @PathVariable UUID id) {
        return views.forInvestor(withdrawalService.cancel(investor, id));
    }

    public record PayoutAccountView(String accountHolder, String accountNumber, String ifsc) {

        static PayoutAccountView of(PayoutAccount account) {
            return new PayoutAccountView(account.getAccountHolder(), account.maskedNumber(), account.getIfsc());
        }
    }
}
