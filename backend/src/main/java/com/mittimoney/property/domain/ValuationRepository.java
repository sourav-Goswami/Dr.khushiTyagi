package com.mittimoney.property.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ValuationRepository extends JpaRepository<Valuation, UUID> {

    List<Valuation> findByPropertyIdOrderByValuedOnAsc(UUID propertyId);
}
