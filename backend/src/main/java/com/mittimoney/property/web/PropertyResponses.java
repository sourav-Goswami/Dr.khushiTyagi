package com.mittimoney.property.web;

import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyDocument;
import com.mittimoney.property.domain.PropertyHindi;
import com.mittimoney.property.domain.PropertyImage;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.property.domain.PropertyType;
import com.mittimoney.property.domain.Valuation;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class PropertyResponses {

    private PropertyResponses() {
    }

    public record Summary(UUID id, String slug, String name, String tagline, String locality, String city, String state,
                          PropertyType type, PropertyStatus status, String tag, String coverImageUrl,
                          BigDecimal assetValue, BigDecimal currentValuation, BigDecimal unitPrice, BigDecimal unitValue,
                          int totalUnits, int minUnits, BigDecimal minInvestment, int unitsSold, int unitsAvailable,
                          BigDecimal fundedPercent, BigDecimal subscribedPercent, BigDecimal grossYield,
                          BigDecimal promisedReturn, int termMonths, int holdingPeriodYears, BigDecimal areaSqft, Integer bedrooms,
                          Integer bathrooms, boolean featured, HindiSummary hi) {

        public static Summary from(Property p) {
            PropertyHindi h = p.hindi();
            return new Summary(p.getId(), p.getSlug(), p.getName(), p.getTagline(), p.getLocality(), p.getCity(),
                    p.getState(), p.getType(), p.getStatus(), p.getTag(), p.coverImageUrl(), p.getAssetValue(),
                    p.getCurrentValuation(), p.getUnitPrice(), p.unitValue(), p.getTotalUnits(), p.getMinUnits(),
                    p.minInvestment(), p.getUnitsSold(), p.availableUnits(), p.fundedPercent(), p.subscribedPercent(),
                    p.getGrossYield(), p.getPromisedReturn(), p.getTermMonths(), p.getHoldingPeriodYears(), p.getAreaSqft(), p.getBedrooms(),
                    p.getBathrooms(), p.isFeatured(), new HindiSummary(h.name(), h.tagline(), h.locality(), h.city(), h.state()));
        }
    }

    /** Hindi versions of the list-card text; nulls mean "show the English". */
    public record HindiSummary(String name, String tagline, String locality, String city, String state) {
    }

    /** Hindi versions of the detail-page text; nulls / an empty list mean "show the English". */
    public record HindiDetail(String description, String tenant, List<String> highlights) {
    }

    public record Image(UUID id, String url, int sortOrder) {

        static Image from(PropertyImage image) {
            return new Image(image.getId(), image.getUrl(), image.getSortOrder());
        }
    }

    public record Document(UUID id, String title, String fileName, long sizeBytes, Instant uploadedAt) {

        static Document from(PropertyDocument document) {
            return new Document(document.getId(), document.getTitle(), document.getFileName(), document.getSizeBytes(),
                    document.getCreatedAt());
        }
    }

    public record ValuationPoint(LocalDate valuedOn, BigDecimal valuation, String note) {

        static ValuationPoint from(Valuation valuation) {
            return new ValuationPoint(valuation.getValuedOn(), valuation.getValuation(), valuation.getNote());
        }
    }

    public record DistributionPoint(String periodLabel, String type, BigDecimal perUnitAmount, BigDecimal netAmount,
                                    Instant declaredAt) {
    }

    /** Full property view; the summary figures are repeated flat for convenient client use. */
    public record Detail(Summary summary, String description, List<String> highlights, List<Image> images,
                         List<Document> documents, BigDecimal targetMultiple, String tenant, BigDecimal monthlyRent,
                         long investorCount, Instant fundedAt, Instant exitedAt, List<ValuationPoint> valuations,
                         List<DistributionPoint> distributions, HindiDetail hi) {

        static Detail of(Property p, long investorCount, List<Valuation> valuations, List<DistributionPoint> distributions) {
            return new Detail(Summary.from(p), p.getDescription(), List.copyOf(p.getHighlights()),
                    p.getImages().stream().map(Image::from).toList(),
                    p.getDocuments().stream().map(Document::from).toList(),
                    p.getTargetMultiple(), p.getTenant(), p.getMonthlyRent(), investorCount, p.getFundedAt(),
                    p.getExitedAt(), valuations.stream().map(ValuationPoint::from).toList(), distributions,
                    new HindiDetail(p.hindi().description(), p.hindi().tenant(), p.hindi().highlights()));
        }
    }

    public record CapTableEntry(UUID investorId, String investorName, String investorEmail, int units,
                                BigDecimal ownershipPercent, BigDecimal costBasis) {
    }
}
