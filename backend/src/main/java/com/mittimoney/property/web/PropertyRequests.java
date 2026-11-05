package com.mittimoney.property.web;

import com.mittimoney.property.domain.OfferingTerms;
import com.mittimoney.property.domain.PropertyHindi;
import com.mittimoney.property.domain.PropertyProfile;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.property.domain.PropertyType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class PropertyRequests {

    private PropertyRequests() {
    }

    public record Upsert(
            @NotBlank @Size(max = 160) String name,
            @Size(max = 255) String tagline,
            @Size(max = 20000) String description,
            @NotBlank @Size(max = 120) String locality,
            @NotBlank @Size(max = 80) String city,
            @NotBlank @Size(max = 80) String state,
            @NotNull PropertyType type,
            @Size(max = 30) String tag,
            @NotNull @DecimalMin("0.0") @DecimalMax("100.0") BigDecimal grossYield,
            @NotNull @DecimalMin("0.0") @DecimalMax("100.0") BigDecimal promisedReturn,
            @Min(1) @Max(120) Integer termMonths,
            @DecimalMin("0.0") @DecimalMax("99.0") BigDecimal targetMultiple,
            @NotNull @Min(1) @Max(30) Integer holdingPeriodYears,
            @Positive BigDecimal areaSqft,
            @Min(0) @Max(50) Integer bedrooms,
            @Min(0) @Max(50) Integer bathrooms,
            @Size(max = 160) String tenant,
            @Positive BigDecimal monthlyRent,
            Boolean featured,
            @Size(max = 12) List<@NotBlank @Size(max = 200) String> highlights,
            @NotNull @DecimalMin("100000.00") BigDecimal assetValue,
            @NotNull @Min(1) @Max(1_000_000) Integer totalUnits,
            @NotNull @Min(1) Integer minUnits,
            @Valid Hindi hi) {

        public PropertyProfile toProfile() {
            return new PropertyProfile(name, tagline, description, locality, city, state, type, tag, grossYield, promisedReturn, termMonths,
                    targetMultiple, holdingPeriodYears, areaSqft, bedrooms, bathrooms, tenant, monthlyRent, Boolean.TRUE.equals(featured),
                    highlights);
        }

        public OfferingTerms toTerms() {
            return new OfferingTerms(assetValue, totalUnits, minUnits);
        }

        public PropertyHindi toHindi() {
            return hi == null ? PropertyHindi.EMPTY
                    : new PropertyHindi(hi.name(), hi.tagline(), hi.description(), hi.locality(), hi.city(), hi.state(), hi.tenant(),
                    hi.highlights() == null ? List.of() : hi.highlights());
        }
    }

    /** Hindi text for an offering; every field is optional and falls back to the English. */
    public record Hindi(@Size(max = 160) String name,
                        @Size(max = 255) String tagline,
                        @Size(max = 20000) String description,
                        @Size(max = 120) String locality,
                        @Size(max = 80) String city,
                        @Size(max = 80) String state,
                        @Size(max = 160) String tenant,
                        @Size(max = 12) List<@Size(max = 200) String> highlights) {
    }

    public record ChangeStatus(@NotNull PropertyStatus status) {
    }

    public record AddImageUrl(@NotBlank @Size(max = 500) @Pattern(regexp = "^https://.+", message = "Use an https URL") String url) {
    }

    public record RecordValuation(@NotNull @DecimalMin("100000.00") BigDecimal valuation,
                                  @NotNull @PastOrPresent LocalDate valuedOn,
                                  @Size(max = 500) String note) {
    }
}
