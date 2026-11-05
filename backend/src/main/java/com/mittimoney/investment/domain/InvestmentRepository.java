package com.mittimoney.investment.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface InvestmentRepository extends JpaRepository<Investment, UUID> {

    Page<Investment> findByInvestorId(UUID investorId, Pageable pageable);

    Page<Investment> findByStatusIn(Collection<InvestmentStatus> statuses, Pageable pageable);

    List<Investment> findTop50ByInvestorIdOrderByCreatedAtDesc(UUID investorId);

    /** What an investor has reinvested from their balance. */
    @Query("select coalesce(sum(i.amount), 0) from Investment i where i.investorId = :investorId and i.paymentMethod = com.mittimoney.investment.domain.PaymentMethod.BALANCE and i.status = com.mittimoney.investment.domain.InvestmentStatus.CONFIRMED")
    BigDecimal sumReinvested(UUID investorId);

    List<Investment> findByStatusAndExpiresAtBefore(InvestmentStatus status, Instant cutoff);

    long countByStatus(InvestmentStatus status);

    @Query("select coalesce(sum(i.amount), 0) from Investment i where i.status = com.mittimoney.investment.domain.InvestmentStatus.CONFIRMED")
    BigDecimal sumConfirmedAmount();

    @Query(value = """
            SELECT to_char(date_trunc('month', decided_at), 'YYYY-MM') AS month, SUM(amount) AS total
            FROM investments
            WHERE status = 'CONFIRMED' AND decided_at >= :since
            GROUP BY 1 ORDER BY 1
            """, nativeQuery = true)
    List<MonthlyTotal> monthlyConfirmedSince(Instant since);

    interface MonthlyTotal {
        String getMonth();

        BigDecimal getTotal();
    }
}
