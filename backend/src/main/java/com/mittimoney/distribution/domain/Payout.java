package com.mittimoney.distribution.domain;

import com.mittimoney.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** One investor's share of a distribution. */
@Getter
@Entity
@Table(name = "payouts")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Payout extends BaseEntity {

    @Column(name = "distribution_id", nullable = false)
    private UUID distributionId;

    @Column(name = "investor_id", nullable = false)
    private UUID investorId;

    @Column(nullable = false)
    private int units;

    @Column(nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PayoutStatus status;

    @Column(name = "paid_at")
    private Instant paidAt;

    public Payout(UUID distributionId, UUID investorId, int units, BigDecimal amount) {
        this.distributionId = distributionId;
        this.investorId = investorId;
        this.units = units;
        this.amount = amount;
        this.status = PayoutStatus.PENDING;
    }

    public void markPaid(Instant at) {
        this.status = PayoutStatus.PAID;
        this.paidAt = at;
    }
}
