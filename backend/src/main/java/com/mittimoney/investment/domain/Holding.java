package com.mittimoney.investment.domain;

import com.mittimoney.shared.domain.BaseEntity;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.util.Money;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.UUID;

/**
 * An investor's position in one SPV. {@code lockedUnits} are listed for sale on the exchange and cannot be
 * listed again; they keep earning returns until the trade settles.
 *
 * <p>A holding is an investment with a term. It carries the promise made when its first units were allotted — the
 * annual return credited daily on the cost basis, and the date the term ends. Top-ups and later edits to the
 * offering don't change either. At the end of the term it matures and closes; buying into the same offering again
 * later starts a new term.</p>
 */
@Getter
@Entity
@Table(name = "holdings")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Holding extends BaseEntity {

    @Column(name = "investor_id", nullable = false)
    private UUID investorId;

    @Column(name = "property_id", nullable = false)
    private UUID propertyId;

    @Column(nullable = false)
    private int units;

    @Column(name = "locked_units", nullable = false)
    private int lockedUnits;

    @Column(name = "cost_basis", nullable = false)
    private BigDecimal costBasis;

    @Column(name = "promised_return", nullable = false)
    private BigDecimal promisedReturn;

    /** The day the term began; it is credited from the following day. */
    @Column(name = "term_started_on", nullable = false)
    private LocalDate termStartedOn;

    /** The day the term ends; it is the last day credited, and the investment matures the night after. */
    @Column(name = "matures_on", nullable = false)
    private LocalDate maturesOn;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private HoldingStatus status;

    public Holding(UUID investorId, UUID propertyId, BigDecimal promisedReturn, LocalDate termStartedOn, LocalDate maturesOn) {
        this.investorId = investorId;
        this.propertyId = propertyId;
        this.costBasis = Money.zero();
        startTerm(promisedReturn, termStartedOn, maturesOn);
    }

    /** Starts a fresh term on a closed holding (the investor bought into this offering again). */
    public void startTerm(BigDecimal promisedReturn, LocalDate termStartedOn, LocalDate maturesOn) {
        if (status == HoldingStatus.ACTIVE || status == HoldingStatus.EXITING) {
            throw new IllegalStateException("A term is already running");
        }
        this.promisedReturn = promisedReturn;
        this.termStartedOn = termStartedOn;
        this.maturesOn = maturesOn;
        this.status = HoldingStatus.ACTIVE;
    }

    public boolean isActive() {
        return status == HoldingStatus.ACTIVE;
    }

    /** What this holding is credited each day while its term runs: cost basis × promised return ÷ 365. */
    public BigDecimal dailyReturn() {
        return isActive() && units > 0 ? Money.dailyReturn(costBasis, promisedReturn) : Money.zero();
    }

    /** True once the maturity date has been fully credited (the day after it). */
    public boolean isDueOn(LocalDate today) {
        return isActive() && today.isAfter(maturesOn);
    }

    /** Pauses earning while an early exit is reviewed. Listed units must be withdrawn from the exchange first. */
    public void beginExit() {
        if (!isActive()) {
            throw new BusinessRuleException("INVESTMENT_NOT_ACTIVE", "This investment is not running");
        }
        if (lockedUnits > 0) {
            throw new BusinessRuleException("UNITS_LISTED", "Withdraw your exchange listing for these units first");
        }
        this.status = HoldingStatus.EXITING;
    }

    /** The early exit was rejected or cancelled: the term carries on. */
    public void resumeAfterExit() {
        if (status != HoldingStatus.EXITING) {
            throw new IllegalStateException("No exit in progress");
        }
        this.status = HoldingStatus.ACTIVE;
    }

    /** Hands every unit back (matured or exited); returns how many units were released. */
    public int close() {
        if (lockedUnits > 0) {
            throw new IllegalStateException("Units are still listed on the exchange");
        }
        int released = units;
        this.units = 0;
        this.costBasis = Money.zero();
        this.status = HoldingStatus.CLOSED;
        return released;
    }

    public int freeUnits() {
        return units - lockedUnits;
    }

    public void credit(int units, BigDecimal cost) {
        if (status != HoldingStatus.ACTIVE) {
            throw new IllegalStateException("Units can only be added to a running term");
        }
        this.units += units;
        this.costBasis = Money.rupees(costBasis.add(cost));
    }

    public void lock(int units) {
        if (!isActive()) {
            throw new BusinessRuleException("INVESTMENT_NOT_ACTIVE", "This investment is not running");
        }
        if (units > freeUnits()) {
            throw new BusinessRuleException("INSUFFICIENT_UNITS", "You have only %d units available to sell".formatted(freeUnits()));
        }
        this.lockedUnits += units;
    }

    public void unlock(int units) {
        if (units > lockedUnits) {
            throw new IllegalStateException("Unlocking more units than locked");
        }
        this.lockedUnits -= units;
    }

    /** Transfers out locked units, reducing cost basis proportionally (average-cost method). */
    public void transferOutLocked(int units) {
        unlock(units);
        BigDecimal costRemoved = costBasis.multiply(BigDecimal.valueOf(units))
                .divide(BigDecimal.valueOf(this.units), Money.SCALE, RoundingMode.HALF_EVEN);
        this.units -= units;
        this.costBasis = Money.rupees(costBasis.subtract(costRemoved));
    }
}
