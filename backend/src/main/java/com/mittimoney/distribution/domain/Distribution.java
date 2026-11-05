package com.mittimoney.distribution.domain;

import com.mittimoney.shared.domain.BaseEntity;
import com.mittimoney.shared.error.BusinessRuleException;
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

/**
 * Cash an SPV pays to its unit holders. {@code perUnitAmount = netAmount ÷ totalUnits}; each holder
 * receives {@code units × perUnitAmount}, truncated to paise.
 */
@Getter
@Entity
@Table(name = "distributions")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Distribution extends BaseEntity {

    @Column(name = "property_id", nullable = false)
    private UUID propertyId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DistributionType type;

    @Column(name = "period_label", nullable = false)
    private String periodLabel;

    @Column(name = "gross_amount", nullable = false)
    private BigDecimal grossAmount;

    @Column(nullable = false)
    private BigDecimal expenses;

    @Column(name = "net_amount", nullable = false)
    private BigDecimal netAmount;

    @Column(name = "per_unit_amount", nullable = false)
    private BigDecimal perUnitAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DistributionStatus status;

    private String note;

    @Column(name = "declared_by")
    private UUID declaredBy;

    @Column(name = "paid_at")
    private Instant paidAt;

    public Distribution(UUID propertyId, DistributionType type, String periodLabel, BigDecimal grossAmount,
                        BigDecimal expenses, BigDecimal netAmount, BigDecimal perUnitAmount, String note, UUID declaredBy) {
        this.propertyId = propertyId;
        this.type = type;
        this.periodLabel = periodLabel;
        this.grossAmount = grossAmount;
        this.expenses = expenses;
        this.netAmount = netAmount;
        this.perUnitAmount = perUnitAmount;
        this.note = note;
        this.declaredBy = declaredBy;
        this.status = DistributionStatus.DECLARED;
    }

    public void markPaid(Instant at) {
        if (status == DistributionStatus.PAID) {
            throw new BusinessRuleException("ALREADY_PAID", "This distribution is already marked as paid");
        }
        this.status = DistributionStatus.PAID;
        this.paidAt = at;
    }
}
