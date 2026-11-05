package com.mittimoney.property.application;

import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.property.domain.PropertySpecifications;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.property.domain.PropertyType;
import com.mittimoney.property.domain.Valuation;
import com.mittimoney.property.domain.ValuationRepository;
import com.mittimoney.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Read side of the property catalogue. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PropertyCatalogService {

    private static final Set<PropertyStatus> PUBLIC_STATUSES =
            EnumSet.of(PropertyStatus.COMING_SOON, PropertyStatus.OPEN, PropertyStatus.FULLY_FUNDED, PropertyStatus.EXITED);

    private final PropertyRepository propertyRepository;
    private final ValuationRepository valuationRepository;

    public Page<Property> browsePublic(PropertyStatus status, PropertyType type, String city, String query, Pageable pageable) {
        Set<PropertyStatus> statuses = status == null || !status.isPublic() ? PUBLIC_STATUSES : EnumSet.of(status);
        return propertyRepository.findAll(PropertySpecifications.matching(statuses, type, city, query), pageable);
    }

    public Page<Property> browseAll(PropertyStatus status, String query, Pageable pageable) {
        Set<PropertyStatus> statuses = status == null ? EnumSet.allOf(PropertyStatus.class) : EnumSet.of(status);
        return propertyRepository.findAll(PropertySpecifications.matching(statuses, null, null, query), pageable);
    }

    public List<Property> translatedPublic() {
        return propertyRepository.findTranslated().stream().filter(property -> property.getStatus().isPublic()).toList();
    }

    public Property getPublicBySlug(String slug) {
        return findPublicBySlug(slug).orElseThrow(() -> new NotFoundException("Property"));
    }

    /** For callers where a missing offering is an answer, not an error (throwing would spoil their transaction). */
    public Optional<Property> findPublicBySlug(String slug) {
        return propertyRepository.findBySlug(slug).filter(property -> property.getStatus().isPublic());
    }

    public Property get(UUID id) {
        return propertyRepository.findById(id).orElseThrow(() -> new NotFoundException("Property"));
    }

    public List<Valuation> valuationHistory(UUID propertyId) {
        return valuationRepository.findByPropertyIdOrderByValuedOnAsc(propertyId);
    }
}
