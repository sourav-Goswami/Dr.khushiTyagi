package com.mittimoney.investment.web;

import com.mittimoney.investment.application.InvestmentService;
import com.mittimoney.investment.domain.InvestmentStatus;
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

/** Subscription approvals: reconcile bank transfers and allot or reject. */
@RestController
@RequestMapping("/api/manage/investments")
@RequiredArgsConstructor
public class ManageInvestmentController {

    private final InvestmentService investmentService;
    private final InvestmentViews views;

    @GetMapping
    public PageResponse<InvestmentResponse> list(@RequestParam(required = false) List<InvestmentStatus> status,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "20") int size) {
        var statuses = status == null || status.isEmpty() ? EnumSet.allOf(InvestmentStatus.class) : EnumSet.copyOf(status);
        return views.page(investmentService.byStatus(statuses, PageRequests.newestFirst(page, size)), true);
    }

    @PostMapping("/{id}/confirm")
    public InvestmentResponse confirm(@AuthenticationPrincipal AuthenticatedUser manager, @PathVariable UUID id) {
        return views.one(investmentService.confirm(manager, id), true);
    }

    @PostMapping("/{id}/reject")
    public InvestmentResponse reject(@AuthenticationPrincipal AuthenticatedUser manager, @PathVariable UUID id,
                                     @Valid @RequestBody InvestmentRequests.Reject request) {
        return views.one(investmentService.reject(manager, id, request.reason()), true);
    }
}
