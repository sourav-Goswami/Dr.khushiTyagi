package com.mittimoney.earnings.application;

import com.mittimoney.earnings.domain.EarningsLedger;
import com.mittimoney.shared.util.IndianTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Optional;

/**
 * Credits one calendar day of promised returns.
 *
 * <p>A holding is credited for day {@code d} when it held units before {@code d} began and its offering is still
 * live: {@code cost basis × promised return ÷ 365}, truncated to paise. Each day is one transaction and is
 * idempotent, so a crashed or repeated run simply fills in what is missing.</p>
 */
@Service
@RequiredArgsConstructor
public class EarningsAccrualService {

    private final EarningsLedger ledger;
    private final EarningsProperties properties;
    private final Clock clock;

    @Transactional
    public int accrue(LocalDate day) {
        int credits = ledger.creditDay(day, clock.instant());
        ledger.recordRun(day, clock.instant());
        return credits;
    }

    /** The first day that still needs crediting, or empty when nobody has ever held units. */
    @Transactional(readOnly = true)
    public Optional<LocalDate> firstPendingDay() {
        LocalDate yesterday = today().minusDays(1);
        LocalDate earliest = yesterday.minusDays(properties.maxCatchUpDays() - 1L);
        return ledger.lastAccruedDay().map(last -> last.plusDays(1))
                .or(() -> ledger.firstHoldingStart().map(start -> IndianTime.dateOf(start).plusDays(1)))
                .map(day -> day.isBefore(earliest) ? earliest : day);
    }

    public LocalDate today() {
        return IndianTime.today(clock);
    }
}
