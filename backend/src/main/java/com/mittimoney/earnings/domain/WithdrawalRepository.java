package com.mittimoney.earnings.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface WithdrawalRepository extends JpaRepository<Withdrawal, UUID> {

    Page<Withdrawal> findByInvestorId(UUID investorId, Pageable pageable);

    Page<Withdrawal> findByStatusIn(Collection<WithdrawalStatus> statuses, Pageable pageable);

    List<Withdrawal> findTop50ByInvestorIdOrderByCreatedAtDesc(UUID investorId);

    long countByStatus(WithdrawalStatus status);

    @Query("select coalesce(sum(w.amount), 0) from Withdrawal w where w.investorId = :investorId and w.status in :statuses")
    BigDecimal sumByInvestorAndStatusIn(UUID investorId, Collection<WithdrawalStatus> statuses);

    /** Withdrawals taken from the balance (early exits are paid from the investment, not the balance). */
    @Query("select coalesce(sum(w.amount), 0) from Withdrawal w where w.investorId = :investorId and w.holdingId is null and w.status in :statuses")
    BigDecimal sumFromBalance(UUID investorId, Collection<WithdrawalStatus> statuses);

    boolean existsByHoldingIdAndStatusIn(UUID holdingId, Collection<WithdrawalStatus> statuses);
}
