package com.mittimoney.property.domain;

import com.mittimoney.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** A point-in-time independent valuation of the asset; drives investors' mark-to-market portfolio value. */
@Getter
@Entity
@Table(name = "valuations")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Valuation extends BaseEntity {

    @Column(name = "property_id", nullable = false)
    private UUID propertyId;

    @Column(nullable = false)
    private BigDecimal valuation;

    @Column(name = "valued_on", nullable = false)
    private LocalDate valuedOn;

    private String note;

    @Column(name = "created_by")
    private UUID createdBy;

    public Valuation(UUID propertyId, BigDecimal valuation, LocalDate valuedOn, String note, UUID createdBy) {
        this.propertyId = propertyId;
        this.valuation = valuation;
        this.valuedOn = valuedOn;
        this.note = note;
        this.createdBy = createdBy;
    }
}
