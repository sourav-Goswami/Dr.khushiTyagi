package com.mittimoney.earnings.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** A completed term: the amount invested and its returns, paid into the investor's balance. Append-only. */
@Getter
@Entity
@Table(name = "maturities")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Maturity {

    @Id
    private UUID id;

    @Column(name = "investor_id", nullable = false)
    private UUID investorId;

    @Column(name = "property_id", nullable = false)
    private UUID propertyId;

    @Column(nullable = false)
    private int units;

    @Column(nullable = false)
    private BigDecimal principal;

    @Column(nullable = false)
    private BigDecimal returns;

    @Column(name = "started_on", nullable = false)
    private LocalDate startedOn;

    @Column(name = "matured_on", nullable = false)
    private LocalDate maturedOn;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public Maturity(UUID investorId, UUID propertyId, int units, BigDecimal principal, BigDecimal returns,
                    LocalDate startedOn, LocalDate maturedOn, Instant at) {
        this.id = UUID.randomUUID();
        this.investorId = investorId;
        this.propertyId = propertyId;
        this.units = units;
        this.principal = principal;
        this.returns = returns;
        this.startedOn = startedOn;
        this.maturedOn = maturedOn;
        this.createdAt = at;
    }

    public BigDecimal total() {
        return principal.add(returns);
    }
}
