package com.mittimoney.distribution.web;

import com.mittimoney.distribution.domain.Distribution;
import com.mittimoney.distribution.domain.DistributionStatus;
import com.mittimoney.distribution.domain.DistributionType;
import com.mittimoney.distribution.domain.Payout;
import com.mittimoney.distribution.domain.PayoutStatus;
import com.mittimoney.property.domain.Property;
import com.mittimoney.user.domain.User;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class DistributionResponses {

    private DistributionResponses() {
    }

    public record Summary(UUID id, UUID propertyId, String propertyName, DistributionType type, String periodLabel,
                          BigDecimal grossAmount, BigDecimal expenses, BigDecimal netAmount, BigDecimal perUnitAmount,
                          DistributionStatus status, String note, Instant declaredAt, Instant paidAt) {

        static Summary of(Distribution d, Property p) {
            return new Summary(d.getId(), d.getPropertyId(), p == null ? null : p.getName(), d.getType(), d.getPeriodLabel(),
                    d.getGrossAmount(), d.getExpenses(), d.getNetAmount(), d.getPerUnitAmount(), d.getStatus(), d.getNote(),
                    d.getCreatedAt(), d.getPaidAt());
        }
    }

    public record PayoutLine(UUID id, UUID investorId, String investorName, String investorEmail, int units,
                             BigDecimal amount, PayoutStatus status, Instant paidAt) {

        static PayoutLine of(Payout payout, User investor) {
            return new PayoutLine(payout.getId(), payout.getInvestorId(), investor == null ? null : investor.getFullName(),
                    investor == null ? null : investor.getEmail(), payout.getUnits(), payout.getAmount(), payout.getStatus(),
                    payout.getPaidAt());
        }
    }

    public record Detail(Summary distribution, List<PayoutLine> payouts) {
    }

    /** Investor's view of their own payout. */
    public record MyPayout(UUID id, UUID propertyId, String propertyName, String propertySlug, DistributionType type,
                           String periodLabel, int units, BigDecimal perUnitAmount, BigDecimal amount,
                           PayoutStatus status, Instant declaredAt, Instant paidAt) {
    }
}
