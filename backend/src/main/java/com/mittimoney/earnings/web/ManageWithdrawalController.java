package com.mittimoney.earnings.web;

import com.mittimoney.earnings.application.WithdrawalService;
import com.mittimoney.earnings.domain.Withdrawal;
import com.mittimoney.earnings.domain.WithdrawalStatus;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.EnumSet;
import java.util.List;
import java.util.UUID;

/** Payouts: approve early exits (manager, then admin), transfer, then record the UTR. */
@RestController
@RequestMapping("/api/manage/withdrawals")
@RequiredArgsConstructor
public class ManageWithdrawalController {

    private final WithdrawalService withdrawalService;
    private final WithdrawalViews views;

    @GetMapping
    public PageResponse<WithdrawalResponse> list(@RequestParam(required = false) List<WithdrawalStatus> status,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "20") int size) {
        var statuses = status == null || status.isEmpty() ? EnumSet.allOf(WithdrawalStatus.class) : EnumSet.copyOf(status);
        return views.forManager(withdrawalService.byStatus(statuses, PageRequests.newestFirst(page, size)));
    }

    @PostMapping("/{id}/approve")
    public WithdrawalResponse approve(@AuthenticationPrincipal AuthenticatedUser approver, @PathVariable UUID id) {
        return view(withdrawalService.approve(approver, id));
    }

    @PostMapping("/{id}/mark-paid")
    public WithdrawalResponse markPaid(@AuthenticationPrincipal AuthenticatedUser manager, @PathVariable UUID id,
                                       @Valid @RequestBody WithdrawalRequests.MarkPaid request) {
        return view(withdrawalService.markPaid(manager, id, request.paymentReference()));
    }

    @PostMapping("/{id}/reject")
    public WithdrawalResponse reject(@AuthenticationPrincipal AuthenticatedUser manager, @PathVariable UUID id,
                                     @Valid @RequestBody WithdrawalRequests.Reject request) {
        return view(withdrawalService.reject(manager, id, request.reason()));
    }

    private WithdrawalResponse view(Withdrawal withdrawal) {
        return views.forManager(withdrawal);
    }
}
