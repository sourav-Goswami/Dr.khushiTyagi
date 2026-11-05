package com.mittimoney.exchange.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ListingRepository extends JpaRepository<Listing, UUID> {

    Page<Listing> findByStatus(ListingStatus status, Pageable pageable);

    Page<Listing> findByStatusAndPropertyId(ListingStatus status, UUID propertyId, Pageable pageable);

    List<Listing> findBySellerIdOrderByCreatedAtDesc(UUID sellerId);

    List<Listing> findByPropertyIdAndStatusIn(UUID propertyId, List<ListingStatus> statuses);

    List<Listing> findByPropertyIdAndSellerIdAndStatus(UUID propertyId, UUID sellerId, ListingStatus status);
}
