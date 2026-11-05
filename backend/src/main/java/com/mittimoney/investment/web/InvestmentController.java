package com.mittimoney.investment.web;

import com.mittimoney.investment.application.InvestmentService;
import com.mittimoney.payment.application.PaymentGateway;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import com.mittimoney.user.application.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/investments")
@PreAuthorize("hasRole('INVESTOR')")
@RequiredArgsConstructor
public class InvestmentController {

    private final InvestmentService investmentService;
    private final InvestmentViews views;
    private final PaymentGateway paymentGateway;
    private final UserService userService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public SubscriptionResponse subscribe(@AuthenticationPrincipal AuthenticatedUser investor,
                                          @Valid @RequestBody InvestmentRequests.Subscribe request) {
        var subscription = investmentService.subscribe(investor, request.propertyId(), request.units(), request.paymentMethod());
        var response = InvestmentResponse.of(subscription.investment(), subscription.property(), null);
        if (subscription.gatewayOrder() == null) {
            return new SubscriptionResponse(response, null);
        }
        var user = userService.get(investor.id());
        var order = subscription.gatewayOrder();
        return new SubscriptionResponse(response, new SubscriptionResponse.Checkout(paymentGateway.publicKey(),
                order.orderId(), order.amountPaise(), order.currency(), user.getFullName(), user.getEmail(), user.getPhone()));
    }

    @GetMapping
    public PageResponse<InvestmentResponse> mine(@AuthenticationPrincipal AuthenticatedUser investor,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "20") int size) {
        return views.page(investmentService.mine(investor, PageRequests.newestFirst(page, size)), false);
    }

    @GetMapping("/{id}")
    public InvestmentResponse get(@AuthenticationPrincipal AuthenticatedUser investor, @PathVariable UUID id) {
        return views.one(investmentService.getOwned(investor, id), false);
    }

    @PostMapping("/{id}/payment")
    public InvestmentResponse submitPayment(@AuthenticationPrincipal AuthenticatedUser investor, @PathVariable UUID id,
                                            @Valid @RequestBody InvestmentRequests.SubmitPayment request) {
        return views.one(investmentService.submitPaymentReference(investor, id, request.paymentReference()), false);
    }

    @PostMapping("/{id}/gateway/verify")
    public InvestmentResponse verifyGatewayPayment(@AuthenticationPrincipal AuthenticatedUser investor, @PathVariable UUID id,
                                                   @Valid @RequestBody InvestmentRequests.VerifyGatewayPayment request) {
        return views.one(investmentService.confirmGatewayPayment(investor, id, request.razorpayOrderId(),
                request.razorpayPaymentId(), request.razorpaySignature()), false);
    }

    @PostMapping("/{id}/cancel")
    public InvestmentResponse cancel(@AuthenticationPrincipal AuthenticatedUser investor, @PathVariable UUID id) {
        return views.one(investmentService.cancel(investor, id), false);
    }

    public record SubscriptionResponse(InvestmentResponse investment, Checkout checkout) {

        /** Everything the Razorpay checkout widget needs. */
        public record Checkout(String keyId, String orderId, long amountPaise, String currency, String name,
                               String email, String contact) {
        }
    }
}
