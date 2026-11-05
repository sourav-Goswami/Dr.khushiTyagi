package com.mittimoney.exchange.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface TradeRepository extends JpaRepository<Trade, UUID> {

    Page<Trade> findByStatus(TradeStatus status, Pageable pageable);

    Page<Trade> findAllBy(Pageable pageable);

    @Query("select t from Trade t where t.buyerId = :userId or t.sellerId = :userId order by t.createdAt desc")
    List<Trade> findInvolving(UUID userId);

    List<Trade> findByPropertyIdAndStatus(UUID propertyId, TradeStatus status);

    List<Trade> findByPropertyIdAndSellerIdAndStatus(UUID propertyId, UUID sellerId, TradeStatus status);

    long countByStatus(TradeStatus status);
}
