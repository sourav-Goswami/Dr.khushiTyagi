package com.mittimoney.property.domain;

import com.mittimoney.shared.domain.BaseEntity;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.util.Money;
import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * A single real-estate asset held in its own SPV and divided into equal units.
 *
 * <p>Unit accounting: {@code unitsSold + unitsReserved <= totalUnits}. Units are <em>reserved</em> while an
 * investor's subscription awaits payment/approval and become <em>sold</em> once allotted. When every unit
 * is sold the offering closes automatically.</p>
 */
@Getter
@Entity
@Table(name = "properties")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Property extends BaseEntity {

    /** How long an investment earns before it matures, unless an offering says otherwise. */
    public static final int DEFAULT_TERM_MONTHS = 12;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false)
    private String name;

    private String tagline;
    private String description;

    @Column(nullable = false)
    private String locality;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String state;

    @Enumerated(EnumType.STRING)
    @Column(name = "property_type", nullable = false)
    private PropertyType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PropertyStatus status;

    private String tag;

    @Column(name = "asset_value", nullable = false)
    private BigDecimal assetValue;

    @Column(name = "current_valuation", nullable = false)
    private BigDecimal currentValuation;

    @Column(name = "total_units", nullable = false)
    private int totalUnits;

    @Column(name = "unit_price", nullable = false)
    private BigDecimal unitPrice;

    @Column(name = "min_units", nullable = false)
    private int minUnits;

    @Column(name = "units_sold", nullable = false)
    private int unitsSold;

    @Column(name = "units_reserved", nullable = false)
    private int unitsReserved;

    @Column(name = "gross_yield", nullable = false)
    private BigDecimal grossYield;

    /** Annual return (%) promised on the amount invested, credited daily. */
    @Column(name = "promised_return", nullable = false)
    private BigDecimal promisedReturn;

    /** Months an investment earns the promised return before it matures and is paid into the investor's balance. */
    @Column(name = "term_months", nullable = false)
    private int termMonths;

    @Column(name = "target_multiple")
    private BigDecimal targetMultiple;

    @Column(name = "holding_period_years", nullable = false)
    private int holdingPeriodYears;

    @Column(name = "area_sqft")
    private BigDecimal areaSqft;

    private Integer bedrooms;
    private Integer bathrooms;
    private String tenant;

    @Column(name = "monthly_rent")
    private BigDecimal monthlyRent;

    @Column(nullable = false)
    private boolean featured;

    @Column(name = "funded_at")
    private Instant fundedAt;

    @Column(name = "exited_at")
    private Instant exitedAt;

    @Column(name = "created_by")
    private UUID createdBy;

    @ElementCollection
    @CollectionTable(name = "property_highlights", joinColumns = @JoinColumn(name = "property_id"))
    @OrderColumn(name = "position")
    @Column(name = "highlight", nullable = false)
    private List<String> highlights = new ArrayList<>();

    // Hindi versions of the customer-facing text (blank = show the English).
    @Column(name = "name_hi")
    private String nameHi;

    @Column(name = "tagline_hi")
    private String taglineHi;

    @Column(name = "description_hi")
    private String descriptionHi;

    @Column(name = "locality_hi")
    private String localityHi;

    @Column(name = "city_hi")
    private String cityHi;

    @Column(name = "state_hi")
    private String stateHi;

    @Column(name = "tenant_hi")
    private String tenantHi;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "highlights_hi", nullable = false)
    private List<String> highlightsHi = new ArrayList<>();

    @OneToMany(mappedBy = "property", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<PropertyImage> images = new ArrayList<>();

    @OneToMany(mappedBy = "property", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt ASC")
    private List<PropertyDocument> documents = new ArrayList<>();

    public Property(String slug, PropertyProfile profile, OfferingTerms terms, UUID createdBy) {
        this.slug = slug;
        this.status = PropertyStatus.DRAFT;
        this.createdBy = createdBy;
        applyProfile(profile);
        applyTerms(terms);
    }

    // ---------------------------------------------------------------- editing

    public void applyHindi(PropertyHindi hindi) {
        PropertyHindi hi = (hindi == null ? PropertyHindi.EMPTY : hindi).normalized();
        this.nameHi = hi.name();
        this.taglineHi = hi.tagline();
        this.descriptionHi = hi.description();
        this.localityHi = hi.locality();
        this.cityHi = hi.city();
        this.stateHi = hi.state();
        this.tenantHi = hi.tenant();
        this.highlightsHi = new ArrayList<>(hi.highlights());
    }

    public PropertyHindi hindi() {
        return new PropertyHindi(nameHi, taglineHi, descriptionHi, localityHi, cityHi, stateHi, tenantHi, List.copyOf(highlightsHi));
    }

    public void applyProfile(PropertyProfile profile) {
        this.name = profile.name().trim();
        this.tagline = profile.tagline();
        this.description = profile.description();
        this.locality = profile.locality();
        this.city = profile.city();
        this.state = profile.state();
        this.type = profile.type();
        this.tag = profile.tag();
        this.grossYield = profile.grossYield();
        this.promisedReturn = profile.promisedReturn();
        this.termMonths = profile.termMonths() == null ? DEFAULT_TERM_MONTHS : profile.termMonths();
        this.targetMultiple = profile.targetMultiple();
        this.holdingPeriodYears = profile.holdingPeriodYears();
        this.areaSqft = profile.areaSqft();
        this.bedrooms = profile.bedrooms();
        this.bathrooms = profile.bathrooms();
        this.tenant = profile.tenant();
        this.monthlyRent = profile.monthlyRent();
        this.featured = profile.featured();
        this.highlights.clear();
        this.highlights.addAll(profile.highlights() == null ? List.of() : profile.highlights());
    }

    /** Offering terms are frozen once any investor has committed to units. */
    public void applyTerms(OfferingTerms terms) {
        boolean unchanged = assetValue != null && assetValue.compareTo(terms.assetValue()) == 0
                && totalUnits == terms.totalUnits() && minUnits == terms.minUnits();
        if (unchanged) {
            return;
        }
        if (unitsSold > 0 || unitsReserved > 0) {
            throw new BusinessRuleException("TERMS_LOCKED", "Offering terms cannot change after investors have subscribed");
        }
        if (terms.minUnits() > terms.totalUnits()) {
            throw new BusinessRuleException("INVALID_TERMS", "Minimum units cannot exceed total units");
        }
        this.assetValue = Money.rupees(terms.assetValue());
        this.currentValuation = this.assetValue;
        this.totalUnits = terms.totalUnits();
        this.minUnits = terms.minUnits();
        this.unitPrice = assetValue.divide(BigDecimal.valueOf(totalUnits), Money.SCALE, RoundingMode.HALF_EVEN);
    }

    public void changeStatus(PropertyStatus target) {
        if (!status.manualTransitions().contains(target)) {
            throw new BusinessRuleException("INVALID_STATUS_TRANSITION",
                    "Cannot move an offering from %s to %s".formatted(status, target));
        }
        if (status == PropertyStatus.OPEN && (unitsSold > 0 || unitsReserved > 0)) {
            throw new BusinessRuleException("OFFERING_IN_PROGRESS", "Investors have already subscribed to this offering");
        }
        if (target == PropertyStatus.OPEN && images.isEmpty()) {
            throw new BusinessRuleException("IMAGES_REQUIRED", "Add at least one image before opening the offering");
        }
        this.status = target;
    }

    // ---------------------------------------------------------------- unit accounting

    public int availableUnits() {
        return totalUnits - unitsSold - unitsReserved;
    }

    /**
     * Reserves units for a subscription. Investors must take at least {@code minUnits}, unless fewer than
     * that remain, in which case they must take exactly what is left.
     */
    public void reserve(int units) {
        if (status != PropertyStatus.OPEN) {
            throw new BusinessRuleException("OFFERING_CLOSED", "This offering is not open for subscription");
        }
        int available = availableUnits();
        if (units > available) {
            throw new BusinessRuleException("INSUFFICIENT_UNITS",
                    available == 0 ? "All units are currently subscribed" : "Only %d units are available".formatted(available));
        }
        boolean takesRemainder = available < minUnits && units == available;
        if (units < minUnits && !takesRemainder) {
            throw new BusinessRuleException("BELOW_MINIMUM", "Minimum subscription is %d units".formatted(minUnits));
        }
        unitsReserved += units;
    }

    public void releaseReservation(int units) {
        if (units > unitsReserved) {
            throw new IllegalStateException("Releasing more units than reserved");
        }
        unitsReserved -= units;
    }

    /** Converts reserved units into sold units, closing the offering when fully allotted. */
    public void allotReserved(int units, Instant at) {
        releaseReservation(units);
        unitsSold += units;
        if (unitsSold == totalUnits) {
            status = PropertyStatus.FULLY_FUNDED;
            fundedAt = at;
        }
    }

    /**
     * Takes back units from an investment that matured or exited early, so they can be offered again. A fully
     * funded offering reopens for subscription.
     */
    public void releaseSoldUnits(int units) {
        if (units > unitsSold) {
            throw new IllegalStateException("Releasing more units than were sold");
        }
        unitsSold -= units;
        if (status == PropertyStatus.FULLY_FUNDED && unitsSold < totalUnits) {
            status = PropertyStatus.OPEN;
        }
    }

    // ---------------------------------------------------------------- valuation & exit

    public void revalue(BigDecimal valuation) {
        if (status == PropertyStatus.EXITED) {
            throw new BusinessRuleException("PROPERTY_EXITED", "Exited properties cannot be revalued");
        }
        this.currentValuation = Money.rupees(valuation);
    }

    public void markExited(BigDecimal salePrice, Instant at) {
        if (status != PropertyStatus.FULLY_FUNDED) {
            throw new BusinessRuleException("EXIT_NOT_ALLOWED", "Only fully funded properties can be exited");
        }
        this.currentValuation = Money.rupees(salePrice);
        this.status = PropertyStatus.EXITED;
        this.exitedAt = at;
    }

    public void requireTradable() {
        if (status != PropertyStatus.FULLY_FUNDED) {
            throw new BusinessRuleException("NOT_TRADABLE", "Units can be traded only after the offering is fully funded");
        }
    }

    // ---------------------------------------------------------------- derived figures

    public BigDecimal unitValue() {
        return currentValuation.divide(BigDecimal.valueOf(totalUnits), Money.SCALE, RoundingMode.HALF_EVEN);
    }

    /** Holders are credited returns while the offering is live; they stop when the asset is sold. */
    public boolean accruesReturns() {
        return status == PropertyStatus.OPEN || status == PropertyStatus.FULLY_FUNDED;
    }

    public BigDecimal minInvestment() {
        return Money.times(unitPrice, minUnits);
    }

    public BigDecimal fundedPercent() {
        return Money.percent(BigDecimal.valueOf(unitsSold), BigDecimal.valueOf(totalUnits));
    }

    public BigDecimal subscribedPercent() {
        return Money.percent(BigDecimal.valueOf(unitsSold + unitsReserved), BigDecimal.valueOf(totalUnits));
    }

    public String coverImageUrl() {
        return images.isEmpty() ? null : images.getFirst().getUrl();
    }

    // ---------------------------------------------------------------- media

    public PropertyImage addImage(String url, String storageKey) {
        int nextOrder = images.stream().mapToInt(PropertyImage::getSortOrder).max().orElse(-1) + 1;
        PropertyImage image = new PropertyImage(this, url, storageKey, nextOrder);
        images.add(image);
        return image;
    }

    public PropertyImage removeImage(UUID imageId) {
        PropertyImage image = images.stream().filter(i -> i.getId().equals(imageId)).findFirst()
                .orElseThrow(() -> new BusinessRuleException("IMAGE_NOT_FOUND", "Image not found"));
        if (images.size() == 1 && status.isPublic()) {
            throw new BusinessRuleException("LAST_IMAGE", "A listed property must keep at least one image");
        }
        images.remove(image);
        return image;
    }

    /** Moves an image to the front so it becomes the cover. */
    public void makeCover(UUID imageId) {
        PropertyImage cover = images.stream().filter(i -> i.getId().equals(imageId)).findFirst()
                .orElseThrow(() -> new BusinessRuleException("IMAGE_NOT_FOUND", "Image not found"));
        images.remove(cover);
        images.addFirst(cover);
        for (int i = 0; i < images.size(); i++) {
            images.get(i).reorder(i);
        }
    }

    public PropertyDocument addDocument(String title, String storageKey, String fileName, String contentType, long size) {
        PropertyDocument document = new PropertyDocument(this, title, storageKey, fileName, contentType, size);
        documents.add(document);
        return document;
    }

    public PropertyDocument removeDocument(UUID documentId) {
        PropertyDocument document = findDocument(documentId);
        documents.remove(document);
        return document;
    }

    public PropertyDocument findDocument(UUID documentId) {
        return documents.stream().filter(d -> d.getId().equals(documentId)).findFirst()
                .orElseThrow(() -> new BusinessRuleException("DOCUMENT_NOT_FOUND", "Document not found"));
    }
}
