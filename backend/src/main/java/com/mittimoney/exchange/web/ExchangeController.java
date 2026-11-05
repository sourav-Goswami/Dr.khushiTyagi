package com.mittimoney.exchange.web;

import com.mittimoney.exchange.application.ExchangeService;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

// The private exchange is retired; its endpoints exist only when app.exchange.enabled=true.
@ConditionalOnProperty(name = "app.exchange.enabled", havingValue = "true")
@RestController
@RequestMapping("/api/exchange")
@PreAuthorize("hasRole('INVESTOR')")
@RequiredArgsConstructor
public class ExchangeController {

    private final ExchangeService exchangeService;
    private final ExchangeViews views;

    @GetMapping("/listings")
    @Transactional(readOnly = true)
    public PageResponse<ExchangeResponses.ListingView> market(@AuthenticationPrincipal AuthenticatedUser user,
                                                              @RequestParam(required = false) UUID propertyId,
                                                              @RequestParam(defaultValue = "0") int page,
                                                              @RequestParam(defaultValue = "20") int size) {
        var listings = exchangeService.activeListings(propertyId,
                PageRequests.of(page, size, Sort.by("pricePerUnit").ascending()));
        var content = views.listings(listings.getContent(), user.id());
        return new PageResponse<>(content, listings.getNumber(), listings.getSize(), listings.getTotalElements(),
                listings.getTotalPages());
    }

    @GetMapping("/listings/mine")
    @Transactional(readOnly = true)
    public List<ExchangeResponses.ListingView> myListings(@AuthenticationPrincipal AuthenticatedUser user) {
        return views.listings(exchangeService.listingsOf(user.id()), user.id());
    }

    @PostMapping("/listings")
    @ResponseStatus(HttpStatus.CREATED)
    public ExchangeResponses.ListingView createListing(@AuthenticationPrincipal AuthenticatedUser user,
                                                       @Valid @RequestBody ExchangeRequests.CreateListing request) {
        var listing = exchangeService.list(user, request.propertyId(), request.units(), request.pricePerUnit());
        return views.listings(List.of(listing), user.id()).getFirst();
    }

    @DeleteMapping("/listings/{id}")
    public ExchangeResponses.ListingView cancelListing(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return views.listings(List.of(exchangeService.cancelListing(user, id)), user.id()).getFirst();
    }

    @PostMapping("/listings/{id}/buy")
    @ResponseStatus(HttpStatus.CREATED)
    public ExchangeResponses.TradeView buy(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id,
                                           @Valid @RequestBody ExchangeRequests.Buy request) {
        var trade = exchangeService.buy(user, id, request.units(), request.paymentReference());
        return views.trades(List.of(trade), user.id(), false).getFirst();
    }

    @GetMapping("/trades/mine")
    @Transactional(readOnly = true)
    public List<ExchangeResponses.TradeView> myTrades(@AuthenticationPrincipal AuthenticatedUser user) {
        return views.trades(exchangeService.tradesOf(user.id()), user.id(), false);
    }

    @PostMapping("/trades/{id}/cancel")
    public ExchangeResponses.TradeView cancelTrade(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return views.trades(List.of(exchangeService.cancelTrade(user, id)), user.id(), false).getFirst();
    }
}
