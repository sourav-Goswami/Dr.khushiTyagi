package com.mittimoney.property.web;

import com.mittimoney.property.application.PropertyCatalogService;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.property.domain.PropertyType;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/public/properties")
@RequiredArgsConstructor
public class PublicPropertyController {

    private static final Sort SHOWCASE_ORDER = Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("createdAt"));

    private final PropertyCatalogService catalogService;
    private final PropertyViewAssembler assembler;

    @GetMapping
    @Transactional(readOnly = true)
    public PageResponse<PropertyResponses.Summary> browse(@RequestParam(required = false) PropertyStatus status,
                                                          @RequestParam(required = false) PropertyType type,
                                                          @RequestParam(required = false) String city,
                                                          @RequestParam(required = false) String q,
                                                          @RequestParam(defaultValue = "0") int page,
                                                          @RequestParam(defaultValue = "12") int size) {
        return PageResponse.of(catalogService.browsePublic(status, type, city, q, PageRequests.of(page, size, SHOWCASE_ORDER)),
                PropertyResponses.Summary::from);
    }

    /** Hindi names of public offerings, keyed by id and slug, for screens that show a property by name only. */
    @GetMapping("/hindi-names")
    @Transactional(readOnly = true)
    public List<HindiName> hindiNames() {
        return catalogService.translatedPublic().stream()
                .map(p -> new HindiName(p.getId(), p.getSlug(), p.getName(), p.hindi().name(), p.hindi().locality(), p.hindi().city()))
                .toList();
    }

    /** {@code englishName} lets screens that only carry the English name look the translation up too. */
    public record HindiName(UUID id, String slug, String englishName, String name, String locality, String city) {
    }

    @GetMapping("/{slug}")
    @Transactional(readOnly = true)
    public PropertyResponses.Detail detail(@PathVariable String slug) {
        return assembler.detail(catalogService.getPublicBySlug(slug));
    }
}
