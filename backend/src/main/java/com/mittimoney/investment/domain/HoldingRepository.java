package com.mittimoney.investment.domain;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface HoldingRepository extends JpaRepository<Holding, UUID> {

    Optional<Holding> findByInvestorIdAndPropertyId(UUID investorId, UUID propertyId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select h from Holding h where h.investorId = :investorId and h.propertyId = :propertyId")
    Optional<Holding> findForUpdate(UUID investorId, UUID propertyId);

    List<Holding> findByInvestorId(UUID investorId);

    /** Running terms whose maturity date has passed (and so has been credited). */
    @Query("select h from Holding h where h.status = com.mittimoney.investment.domain.HoldingStatus.ACTIVE and h.maturesOn < :today and h.units > 0")
    List<Holding> findDue(LocalDate today);

    List<Holding> findByInvestorIdAndUnitsGreaterThan(UUID investorId, int units);

    List<Holding> findByPropertyIdAndUnitsGreaterThan(UUID propertyId, int units);

    long countByPropertyIdAndUnitsGreaterThan(UUID propertyId, int units);

    @Query("select count(distinct h.investorId) from Holding h where h.units > 0")
    long countDistinctInvestors();

    @Query("select h.investorId as investorId, sum(h.costBasis) as total from Holding h where h.investorId in :investorIds and h.units > 0 group by h.investorId")
    List<InvestorTotal> investedBy(Collection<UUID> investorIds);

    interface InvestorTotal {
        UUID getInvestorId();

        BigDecimal getTotal();
    }
}
