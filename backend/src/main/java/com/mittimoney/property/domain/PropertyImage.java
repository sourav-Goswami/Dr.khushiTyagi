package com.mittimoney.property.domain;

import com.mittimoney.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "property_images")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PropertyImage extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "property_id")
    private Property property;

    @Column(nullable = false)
    private String url;

    /** Null for externally hosted images. */
    @Column(name = "storage_key")
    private String storageKey;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    PropertyImage(Property property, String url, String storageKey, int sortOrder) {
        this.property = property;
        this.url = url;
        this.storageKey = storageKey;
        this.sortOrder = sortOrder;
    }

    void reorder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
