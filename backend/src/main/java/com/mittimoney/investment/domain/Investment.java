package com.mittimoney.investment.domain;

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
import java.util.EnumSet;
import java.util.UUID;

/** An investor's subscription to units of a property in its primary offering. */
@Getter
@Entity
@Table(name = "investments")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Investment extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String reference;

    @Column(name = "investor_id", nullable = false)
    private UUID investorId;

    @Column(name = "property_id", nullable = false)
    private UUID propertyId;

    @Column(nullable = false)
    private int units;

    @Column(name = "unit_price", nullable = false)
    private BigDecimal unitPrice;

    @Column(nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private InvestmentStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false)
    private PaymentMethod paymentMethod;

    @Column(name = "payment_reference")
    private String paymentReference;

    @Column(name = "gateway_order_id")
    private String gatewayOrderId;

    @Column(name = "gateway_payment_id")
    private String gatewayPaymentId;

    @Column(name = "rejection_reason")
    private String rejectionReason;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "payment_submitted_at")
    private Instant paymentSubmittedAt;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Column(name = "decided_by")
    private UUID decidedBy;

    public Investment(String reference, UUID investorId, UUID propertyId, int units, BigDecimal unitPrice,
                      BigDecimal amount, PaymentMethod paymentMethod, Instant expiresAt) {
        this.reference = reference;
        this.investorId = investorId;
        this.propertyId = propertyId;
        this.units = units;
        this.unitPrice = unitPrice;
        this.amount = amount;
        this.paymentMethod = paymentMethod;
        this.expiresAt = expiresAt;
        this.status = InvestmentStatus.PENDING_PAYMENT;
    }

    public void attachGatewayOrder(String orderId) {
        this.gatewayOrderId = orderId;
    }

    public void submitPaymentReference(String reference, Instant at) {
        requireStatus(EnumSet.of(InvestmentStatus.PENDING_PAYMENT, InvestmentStatus.PAYMENT_SUBMITTED),
                "Payment details can no longer be changed");
        this.paymentReference = reference;
        this.paymentSubmittedAt = at;
        this.status = InvestmentStatus.PAYMENT_SUBMITTED;
    }

    public void recordGatewayPayment(String paymentId, Instant at) {
        requireStatus(EnumSet.of(InvestmentStatus.PENDING_PAYMENT), "This subscription is no longer awaiting payment");
        this.gatewayPaymentId = paymentId;
        this.paymentReference = paymentId;
        this.paymentSubmittedAt = at;
        this.status = InvestmentStatus.PAYMENT_SUBMITTED;
    }

    /** {@code decidedBy} is null when the system confirms a verified gateway payment. */
    public void confirm(UUID decidedBy, Instant at) {
        requireStatus(EnumSet.of(InvestmentStatus.PENDING_PAYMENT, InvestmentStatus.PAYMENT_SUBMITTED),
                "Only open subscriptions can be confirmed");
        this.status = InvestmentStatus.CONFIRMED;
        this.decidedBy = decidedBy;
        this.decidedAt = at;
    }

    public void reject(UUID decidedBy, String reason, Instant at) {
        requireStatus(EnumSet.of(InvestmentStatus.PENDING_PAYMENT, InvestmentStatus.PAYMENT_SUBMITTED),
                "Only open subscriptions can be rejected");
        this.status = InvestmentStatus.REJECTED;
        this.rejectionReason = reason;
        this.decidedBy = decidedBy;
        this.decidedAt = at;
    }

    public void cancel(Instant at) {
        requireStatus(EnumSet.of(InvestmentStatus.PENDING_PAYMENT), "Only subscriptions awaiting payment can be cancelled");
        this.status = InvestmentStatus.CANCELLED;
        this.decidedAt = at;
    }

    public void expire(Instant at) {
        requireStatus(EnumSet.of(InvestmentStatus.PENDING_PAYMENT), "Only subscriptions awaiting payment can expire");
        this.status = InvestmentStatus.EXPIRED;
        this.decidedAt = at;
    }

    private void requireStatus(EnumSet<InvestmentStatus> allowed, String message) {
        if (!allowed.contains(status)) {
            throw new BusinessRuleException("INVALID_INVESTMENT_STATE", message);
        }
    }
}
