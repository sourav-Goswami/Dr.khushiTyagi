package com.mittimoney.earnings.domain;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Daily return credits. Rows are append-only and unique per investor, property and day, so re-running a day
 * never credits anyone twice. Written in bulk with plain SQL: one statement credits every running term for a day.
 */
@Repository
@RequiredArgsConstructor
public class EarningsLedger {

    private final JdbcClient jdbc;

    /**
     * The credit for day {@code :day} of a term. Each day is {@code cost basis × rate ÷ 365} truncated to paise; the
     * maturity day instead tops the term up to the exact (unrounded) sum of its days, so a full term pays exactly
     * what was promised — e.g. ₹10 L at 20 % for a year is ₹2,00,000.00, not ₹1,99,998.10.
     */
    private static final String CREDIT_AMOUNT = """
            CASE WHEN :day = h.matures_on THEN
                ROUND((COALESCE((SELECT SUM(e.principal * e.annual_rate) FROM earnings e
                                 WHERE e.investor_id = h.investor_id AND e.property_id = h.property_id
                                   AND e.accrual_date > h.term_started_on), 0)
                       + h.cost_basis * h.promised_return) / 36500, 2)
                - COALESCE((SELECT SUM(e.amount) FROM earnings e
                            WHERE e.investor_id = h.investor_id AND e.property_id = h.property_id
                              AND e.accrual_date > h.term_started_on), 0)
            ELSE TRUNC(h.cost_basis * h.promised_return / 36500, 2) END
            """;

    private static final String CREDIT_INSERT = """
            INSERT INTO earnings (id, investor_id, property_id, accrual_date, units, principal, annual_rate, amount, created_at)
            SELECT gen_random_uuid(), h.investor_id, h.property_id, :day, h.units, h.cost_basis, h.promised_return,
            """ + CREDIT_AMOUNT + """
            , :now
            FROM holdings h JOIN properties p ON p.id = h.property_id
            WHERE p.status IN ('OPEN', 'FULLY_FUNDED') AND h.status = 'ACTIVE'
              AND h.units > 0 AND h.cost_basis > 0 AND h.promised_return > 0
              AND h.term_started_on < :day AND :day <= h.matures_on
            """;

    /**
     * Credits one day of promised return to every running term in a live offering: a term that started on day
     * {@code s} and matures on {@code m} is credited for days {@code s+1 … m} — a full year for a 12-month term.
     * Returns the number of new credits.
     */
    public int creditDay(LocalDate day, Instant now) {
        return jdbc.sql(CREDIT_INSERT + " ON CONFLICT (investor_id, property_id, accrual_date) DO NOTHING")
                .param("day", day)
                .param("now", Timestamp.from(now))
                .update();
    }

    /** Credits one day to a single term (used to catch up a term that was paused for an early-exit review). */
    public int creditHoldingDay(UUID holdingId, LocalDate day, Instant now) {
        return jdbc.sql(CREDIT_INSERT + " AND h.id = :holdingId ON CONFLICT (investor_id, property_id, accrual_date) DO NOTHING")
                .param("day", day)
                .param("now", Timestamp.from(now))
                .param("holdingId", holdingId)
                .update();
    }

    /** Returns credited to a term so far (credits for days after it started). */
    public BigDecimal termReturns(UUID investorId, UUID propertyId, LocalDate termStartedOn) {
        return jdbc.sql("""
                        SELECT COALESCE(SUM(amount), 0) FROM earnings
                        WHERE investor_id = ? AND property_id = ? AND accrual_date > ?
                        """)
                .params(investorId, propertyId, termStartedOn)
                .query(BigDecimal.class).single();
    }

    /** Returns credited so far to each of an investor's running terms, by property. */
    public Map<UUID, BigDecimal> runningTermReturns(UUID investorId) {
        return jdbc.sql("""
                        SELECT h.property_id, COALESCE(SUM(e.amount), 0) AS total
                        FROM holdings h
                        LEFT JOIN earnings e ON e.investor_id = h.investor_id AND e.property_id = h.property_id
                                            AND e.accrual_date > h.term_started_on
                        WHERE h.investor_id = ? AND h.status <> 'CLOSED'
                        GROUP BY h.property_id
                        """)
                .param(investorId)
                .query((rs, n) -> Map.entry(rs.getObject("property_id", UUID.class), rs.getBigDecimal("total")))
                .list().stream().collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    public void recordRun(LocalDate day, Instant now) {
        jdbc.sql("""
                        INSERT INTO earning_runs (accrual_date, credits, total, completed_at)
                        SELECT :day, COUNT(*), COALESCE(SUM(amount), 0), :now FROM earnings WHERE accrual_date = :day
                        ON CONFLICT (accrual_date) DO UPDATE
                        SET credits = EXCLUDED.credits, total = EXCLUDED.total, completed_at = EXCLUDED.completed_at
                        """)
                .param("day", day)
                .param("now", Timestamp.from(now))
                .update();
    }

    public Optional<LocalDate> lastAccruedDay() {
        return jdbc.sql("SELECT MAX(accrual_date) FROM earning_runs").query(LocalDate.class).optional();
    }

    public Optional<Instant> firstHoldingStart() {
        return jdbc.sql("SELECT MIN(created_at) FROM holdings WHERE units > 0").query(Timestamp.class).optional()
                .map(Timestamp::toInstant);
    }

    public BigDecimal totalCredited() {
        return jdbc.sql("SELECT COALESCE(SUM(amount), 0) FROM earnings").query(BigDecimal.class).single();
    }

    public BigDecimal totalFor(UUID investorId) {
        return jdbc.sql("SELECT COALESCE(SUM(amount), 0) FROM earnings WHERE investor_id = ?")
                .param(investorId).query(BigDecimal.class).single();
    }

    /** Per-day totals across all of an investor's properties, newest first. */
    public List<DayTotal> dailyTotals(UUID investorId, LocalDate from) {
        return jdbc.sql("""
                        SELECT accrual_date, SUM(amount) AS total, COUNT(*) AS properties
                        FROM earnings WHERE investor_id = ? AND accrual_date >= ?
                        GROUP BY accrual_date ORDER BY accrual_date DESC
                        """)
                .params(investorId, from)
                .query((rs, n) -> new DayTotal(rs.getObject("accrual_date", LocalDate.class), rs.getBigDecimal("total"),
                        rs.getInt("properties")))
                .list();
    }

    /** Per-month totals ({@code YYYY-MM}), oldest first. */
    public List<MonthTotal> monthlyTotals(UUID investorId, LocalDate from) {
        return jdbc.sql("""
                        SELECT TO_CHAR(accrual_date, 'YYYY-MM') AS month, SUM(amount) AS total
                        FROM earnings WHERE investor_id = ? AND accrual_date >= ?
                        GROUP BY 1 ORDER BY 1
                        """)
                .params(investorId, from)
                .query((rs, n) -> new MonthTotal(rs.getString("month"), rs.getBigDecimal("total")))
                .list();
    }

    public record DayTotal(LocalDate day, BigDecimal amount, int properties) {
    }

    public record MonthTotal(String month, BigDecimal amount) {
    }
}
