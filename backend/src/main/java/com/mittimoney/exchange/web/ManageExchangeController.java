package com.mittimoney.exchange.web;

import com.mittimoney.exchange.application.ExchangeService;
import com.mittimoney.exchange.domain.TradeStatus;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Settlement desk for secondary trades. */
// The private exchange is retired; its endpoints exist only when app.exchange.enabled=true.
@ConditionalOnProperty(name = "app.exchange.enabled", havingValue = "true")
@RestController
@RequestMapping("/api/manage/exchange/trades")
@RequiredArgsConstructor
public class ManageExchangeController {

    private final ExchangeService exchangeService;
    private final ExchangeViews views;

    @GetMapping
    @Transactional(readOnly = true)
    public PageResponse<ExchangeResponses.TradeView> list(@AuthenticationPrincipal AuthenticatedUser user,
                                                          @RequestParam(required = false) TradeStatus status,
                                                          @RequestParam(defaultValue = "0") int page,
                                                          @RequestParam(defaultValue = "20") int size) {
        var trades = exchangeService.trades(status, PageRequests.newestFirst(page, size));
        return new PageResponse<>(views.trades(trades.getContent(), user.id(), true), trades.getNumber(), trades.getSize(),
                trades.getTotalElements(), trades.getTotalPages());
    }

    @PostMapping("/{id}/settle")
    public ExchangeResponses.TradeView settle(@AuthenticationPrincipal AuthenticatedUser manager, @PathVariable UUID id) {
        return views.trades(List.of(exchangeService.settle(manager, id)), manager.id(), true).getFirst();
    }

    @PostMapping("/{id}/cancel")
    public ExchangeResponses.TradeView cancel(@AuthenticationPrincipal AuthenticatedUser manager, @PathVariable UUID id) {
        return views.trades(List.of(exchangeService.cancelTrade(manager, id)), manager.id(), true).getFirst();
    }
}
