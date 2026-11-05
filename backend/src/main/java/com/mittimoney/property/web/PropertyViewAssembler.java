package com.mittimoney.property.web;

import com.mittimoney.distribution.domain.DistributionRepository;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.property.application.PropertyCatalogService;
import com.mittimoney.property.domain.Property;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** Combines a property with its ownership and distribution history into the detail view. */
@Component
@RequiredArgsConstructor
public class PropertyViewAssembler {

    private final PropertyCatalogService catalogService;
    private final HoldingRepository holdingRepository;
    private final DistributionRepository distributionRepository;

    /** Loads the property afresh in a read transaction; use after write operations. */
    @Transactional(readOnly = true)
    public PropertyResponses.Detail detail(UUID propertyId) {
        return detail(catalogService.get(propertyId));
    }

    /** Builds the view for a property that is attached to the current transaction. */
    @Transactional(readOnly = true)
    public PropertyResponses.Detail detail(Property property) {
        var distributions = distributionRepository.findByPropertyIdOrderByCreatedAtAsc(property.getId()).stream()
                .map(d -> new PropertyResponses.DistributionPoint(d.getPeriodLabel(), d.getType().name(),
                        d.getPerUnitAmount(), d.getNetAmount(), d.getCreatedAt()))
                .toList();
        return PropertyResponses.Detail.of(property,
                holdingRepository.countByPropertyIdAndUnitsGreaterThan(property.getId(), 0),
                catalogService.valuationHistory(property.getId()), distributions);
    }
}
