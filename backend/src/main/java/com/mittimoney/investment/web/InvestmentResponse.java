package com.mittimoney.investment.web;

import com.mittimoney.investment.domain.Investment;
import com.mittimoney.investment.domain.InvestmentStatus;
import com.mittimoney.investment.domain.PaymentMethod;
import com.mittimoney.property.domain.Property;
import com.mittimoney.user.domain.User;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record InvestmentResponse(UUID id, String reference, UUID propertyId, String propertySlug, String propertyName,
                                 String propertyImageUrl, int units, BigDecimal unitPrice, BigDecimal amount,
                                 InvestmentStatus status, PaymentMethod paymentMethod, String paymentReference,
                                 String rejectionReason, Instant expiresAt, Instant createdAt,
                                 Instant paymentSubmittedAt, Instant decidedAt, InvestorRef investor) {

    public record InvestorRef(UUID id, String name, String email) {
    }

    public static InvestmentResponse of(Investment i, Property p, User investor) {
        return new InvestmentResponse(i.getId(), i.getReference(), i.getPropertyId(),
                p == null ? null : p.getSlug(), p == null ? null : p.getName(), p == null ? null : p.coverImageUrl(),
                i.getUnits(), i.getUnitPrice(), i.getAmount(), i.getStatus(), i.getPaymentMethod(),
                i.getPaymentReference(), i.getRejectionReason(), i.getExpiresAt(), i.getCreatedAt(),
                i.getPaymentSubmittedAt(), i.getDecidedAt(),
                investor == null ? null : new InvestorRef(investor.getId(), investor.getFullName(), investor.getEmail()));
    }
}
