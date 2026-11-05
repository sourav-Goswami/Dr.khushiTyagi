package com.mittimoney.earnings.application;

import com.mittimoney.shared.util.IndianTime;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * Runs just after midnight IST: credits the day that has ended, then matures every term that has reached its end
 * date. Also runs on start-up to fill in anything missed while the service was down.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class EarningsAccrualJob {

    private final EarningsAccrualService accrualService;
    private final MaturityService maturityService;

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        run();
    }

    @Scheduled(cron = "0 5 0 * * *", zone = IndianTime.ZONE_ID)
    public synchronized void run() {
        LocalDate yesterday = accrualService.today().minusDays(1);
        accrualService.firstPendingDay().ifPresent(first -> {
            int days = 0;
            int credits = 0;
            for (LocalDate day = first; !day.isAfter(yesterday); day = day.plusDays(1)) {
                credits += accrualService.accrue(day);
                days++;
            }
            if (days > 0) {
                log.info("Credited daily returns for {} day(s) up to {}: {} credits", days, yesterday, credits);
            }
        });
        long matured = maturityService.dueHoldings().stream()
                .filter(id -> maturityService.mature(id).isPresent())
                .count();
        if (matured > 0) {
            log.info("Matured {} investment(s) into investor balances", matured);
        }
    }
}
