package com.mittimoney.investment.application;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReservationExpiryJob {

    private final InvestmentService investmentService;

    @Scheduled(fixedDelayString = "PT10M", initialDelayString = "PT1M")
    public void run() {
        int expired = investmentService.expireStaleReservations();
        if (expired > 0) {
            log.info("Released {} unpaid subscription reservations", expired);
        }
    }
}
