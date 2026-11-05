package com.mittimoney.property.web;

import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.property.application.PropertyCatalogService;
import com.mittimoney.property.application.PropertyManagementService;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.util.Money;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Validated
@RestController
@RequestMapping("/api/manage/properties")
@RequiredArgsConstructor
public class ManagePropertyController {

    private final PropertyCatalogService catalogService;
    private final PropertyManagementService managementService;
    private final PropertyViewAssembler assembler;
    private final HoldingRepository holdingRepository;
    private final UserRepository userRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public PageResponse<PropertyResponses.Summary> list(@RequestParam(required = false) PropertyStatus status,
                                                        @RequestParam(required = false) String q,
                                                        @RequestParam(defaultValue = "0") int page,
                                                        @RequestParam(defaultValue = "20") int size) {
        return PageResponse.of(catalogService.browseAll(status, q, PageRequests.newestFirst(page, size)),
                PropertyResponses.Summary::from);
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public PropertyResponses.Detail get(@PathVariable UUID id) {
        return assembler.detail(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PropertyResponses.Detail create(@AuthenticationPrincipal AuthenticatedUser actor,
                                           @Valid @RequestBody PropertyRequests.Upsert request) {
        return assembler.detail(managementService.create(actor, request.toProfile(), request.toTerms(), request.toHindi()).getId());
    }

    @PutMapping("/{id}")
    public PropertyResponses.Detail update(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                                           @Valid @RequestBody PropertyRequests.Upsert request) {
        return assembler.detail(managementService.update(actor, id, request.toProfile(), request.toTerms(), request.toHindi()).getId());
    }

    @PatchMapping("/{id}/status")
    public PropertyResponses.Detail changeStatus(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                                                 @Valid @RequestBody PropertyRequests.ChangeStatus request) {
        return assembler.detail(managementService.changeStatus(actor, id, request.status()).getId());
    }

    @PostMapping(path = "/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PropertyResponses.Detail uploadImage(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                                                @RequestParam("file") MultipartFile file) {
        return assembler.detail(managementService.addImage(actor, id, file).getId());
    }

    @PostMapping("/{id}/images/url")
    public PropertyResponses.Detail addImageUrl(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                                                @Valid @RequestBody PropertyRequests.AddImageUrl request) {
        return assembler.detail(managementService.addImageUrl(actor, id, request.url()).getId());
    }

    @PostMapping("/{id}/images/{imageId}/cover")
    public PropertyResponses.Detail makeCover(@PathVariable UUID id, @PathVariable UUID imageId) {
        return assembler.detail(managementService.makeCover(id, imageId).getId());
    }

    @DeleteMapping("/{id}/images/{imageId}")
    public PropertyResponses.Detail removeImage(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                                                @PathVariable UUID imageId) {
        return assembler.detail(managementService.removeImage(actor, id, imageId).getId());
    }

    @PostMapping(path = "/{id}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PropertyResponses.Detail uploadDocument(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                                                   @RequestParam @NotBlank @Size(max = 160) String title,
                                                   @RequestParam("file") MultipartFile file) {
        return assembler.detail(managementService.addDocument(actor, id, title, file).getId());
    }

    @DeleteMapping("/{id}/documents/{documentId}")
    public PropertyResponses.Detail removeDocument(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                                                   @PathVariable UUID documentId) {
        return assembler.detail(managementService.removeDocument(actor, id, documentId).getId());
    }

    @PostMapping("/{id}/valuations")
    public PropertyResponses.Detail recordValuation(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                                                    @Valid @RequestBody PropertyRequests.RecordValuation request) {
        managementService.recordValuation(actor, id, request.valuation(), request.valuedOn(), request.note());
        return assembler.detail(id);
    }

    /** Who owns how much of this SPV. */
    @GetMapping("/{id}/cap-table")
    @Transactional(readOnly = true)
    public List<PropertyResponses.CapTableEntry> capTable(@PathVariable UUID id) {
        Property property = catalogService.get(id);
        List<Holding> holdings = holdingRepository.findByPropertyIdAndUnitsGreaterThan(id, 0);
        Map<UUID, User> investors = userRepository.findAllById(holdings.stream().map(Holding::getInvestorId).toList())
                .stream().collect(Collectors.toMap(User::getId, Function.identity()));
        BigDecimal total = BigDecimal.valueOf(property.getTotalUnits());
        return holdings.stream()
                .sorted(Comparator.comparingInt(Holding::getUnits).reversed())
                .map(h -> {
                    User investor = investors.get(h.getInvestorId());
                    return new PropertyResponses.CapTableEntry(h.getInvestorId(), investor.getFullName(), investor.getEmail(),
                            h.getUnits(), Money.percent(BigDecimal.valueOf(h.getUnits()), total), h.getCostBasis());
                })
                .toList();
    }
}
