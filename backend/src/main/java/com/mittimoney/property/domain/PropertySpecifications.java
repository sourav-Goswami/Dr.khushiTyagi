package com.mittimoney.property.domain;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.Collection;
import java.util.Locale;

public final class PropertySpecifications {

    private PropertySpecifications() {
    }

    public static Specification<Property> matching(Collection<PropertyStatus> statuses, PropertyType type,
                                                   String city, String query) {
        Specification<Property> spec = (root, q, cb) -> root.get("status").in(statuses);
        if (type != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("type"), type));
        }
        if (StringUtils.hasText(city)) {
            spec = spec.and((root, q, cb) -> cb.equal(cb.lower(root.get("city")), city.trim().toLowerCase(Locale.ROOT)));
        }
        if (StringUtils.hasText(query)) {
            String like = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("name")), like),
                    cb.like(cb.lower(root.get("locality")), like)));
        }
        return spec;
    }
}
