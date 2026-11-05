package com.mittimoney.distribution.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface PayoutRepository extends JpaRepository<Payout, UUID> {

    List<Payout> findByDistributionId(UUID distributionId);

    Page<Payout> findByInvestorId(UUID investorId, Pageable pageable);

    List<Payout> findTop50ByInvestorIdOrderByCreatedAtDesc(UUID investorId);

    /** Per-property totals of an investor's payouts, split by status. */
    @Query("""
            select d.propertyId as propertyId, p.status as status, sum(p.amount) as total
            from Payout p, Distribution d
            where p.distributionId = d.id and p.investorId = :investorId
            group by d.propertyId, p.status
            """)
    List<PropertyPayoutTotal> totalsByProperty(UUID investorId);

    interface PropertyPayoutTotal {
        UUID getPropertyId();

        PayoutStatus getStatus();

        BigDecimal getTotal();
    }
}
