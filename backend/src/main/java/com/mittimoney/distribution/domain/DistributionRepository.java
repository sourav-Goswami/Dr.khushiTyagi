package com.mittimoney.distribution.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DistributionRepository extends JpaRepository<Distribution, UUID> {

    List<Distribution> findByPropertyIdOrderByCreatedAtAsc(UUID propertyId);

    Page<Distribution> findByPropertyId(UUID propertyId, Pageable pageable);

    Page<Distribution> findAllBy(Pageable pageable);
}
