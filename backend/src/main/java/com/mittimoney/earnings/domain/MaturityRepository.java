package com.mittimoney.earnings.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface MaturityRepository extends JpaRepository<Maturity, UUID> {

    List<Maturity> findTop50ByInvestorIdOrderByMaturedOnDesc(UUID investorId);

    @Query("select coalesce(sum(m.principal + m.returns), 0) from Maturity m where m.investorId = :investorId")
    BigDecimal totalPaidIn(UUID investorId);
}
