package com.mittimoney.property.application;

import com.mittimoney.property.domain.OfferingTerms;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyDocument;
import com.mittimoney.property.domain.PropertyHindi;
import com.mittimoney.property.domain.PropertyImage;
import com.mittimoney.property.domain.PropertyProfile;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.property.domain.Valuation;
import com.mittimoney.property.domain.ValuationRepository;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.storage.FileKind;
import com.mittimoney.shared.storage.StorageService;
import com.mittimoney.shared.storage.UploadValidator;
import com.mittimoney.shared.util.Slugs;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** Write side of the property catalogue, used by managers and admins. */
@Service
@RequiredArgsConstructor
public class PropertyManagementService {

    private static final int MAX_IMAGES = 12;
    private static final int MAX_DOCUMENTS = 12;

    private final PropertyRepository propertyRepository;
    private final ValuationRepository valuationRepository;
    private final StorageService storageService;
    private final UploadValidator uploadValidator;
    private final AuditService auditService;

    @Transactional
    public Property create(AuthenticatedUser actor, PropertyProfile profile, OfferingTerms terms, PropertyHindi hindi) {
        Property property = new Property(uniqueSlug(profile.name()), profile, terms, actor.id());
        property.applyHindi(hindi);
        property = propertyRepository.save(property);
        auditService.record(actor, "PROPERTY_CREATED", "Property", property.getId(), property.getName());
        return property;
    }

    @Transactional
    public Property update(AuthenticatedUser actor, UUID id, PropertyProfile profile, OfferingTerms terms, PropertyHindi hindi) {
        Property property = get(id);
        property.applyProfile(profile);
        property.applyHindi(hindi);
        property.applyTerms(terms);
        auditService.record(actor, "PROPERTY_UPDATED", "Property", id, property.getName());
        return property;
    }

    @Transactional
    public Property changeStatus(AuthenticatedUser actor, UUID id, PropertyStatus status) {
        Property property = get(id);
        PropertyStatus from = property.getStatus();
        property.changeStatus(status);
        auditService.record(actor, "PROPERTY_STATUS_CHANGED", "Property", id, from + " → " + status);
        return property;
    }

    @Transactional
    public Property addImage(AuthenticatedUser actor, UUID id, MultipartFile file) {
        Property property = get(id);
        requireCapacity(property.getImages().size(), MAX_IMAGES, "images");
        FileKind.DetectedType type = uploadValidator.validate(file, FileKind.IMAGE);
        String fileName = UUID.randomUUID() + "." + type.extension();
        String key = "properties/%s/images/%s".formatted(id, fileName);
        upload(key, file, type.contentType());
        property.addImage("/api/media/properties/%s/images/%s".formatted(id, fileName), key);
        auditService.record(actor, "PROPERTY_IMAGE_ADDED", "Property", id, fileName);
        return property;
    }

    @Transactional
    public Property addImageUrl(AuthenticatedUser actor, UUID id, String url) {
        Property property = get(id);
        requireCapacity(property.getImages().size(), MAX_IMAGES, "images");
        property.addImage(url, null);
        return property;
    }

    @Transactional
    public Property removeImage(AuthenticatedUser actor, UUID id, UUID imageId) {
        Property property = get(id);
        PropertyImage image = property.removeImage(imageId);
        deleteAfterCommit(image.getStorageKey());
        auditService.record(actor, "PROPERTY_IMAGE_REMOVED", "Property", id, imageId.toString());
        return property;
    }

    @Transactional
    public Property makeCover(UUID id, UUID imageId) {
        Property property = get(id);
        property.makeCover(imageId);
        return property;
    }

    @Transactional
    public Property addDocument(AuthenticatedUser actor, UUID id, String title, MultipartFile file) {
        Property property = get(id);
        requireCapacity(property.getDocuments().size(), MAX_DOCUMENTS, "documents");
        FileKind.DetectedType type = uploadValidator.validate(file, FileKind.DOCUMENT);
        String key = "properties/%s/documents/%s.%s".formatted(id, UUID.randomUUID(), type.extension());
        upload(key, file, type.contentType());
        property.addDocument(title, key, UploadValidator.safeFileName(file.getOriginalFilename()), type.contentType(), file.getSize());
        auditService.record(actor, "PROPERTY_DOCUMENT_ADDED", "Property", id, title);
        return property;
    }

    @Transactional
    public Property removeDocument(AuthenticatedUser actor, UUID id, UUID documentId) {
        Property property = get(id);
        PropertyDocument document = property.removeDocument(documentId);
        deleteAfterCommit(document.getStorageKey());
        auditService.record(actor, "PROPERTY_DOCUMENT_REMOVED", "Property", id, document.getTitle());
        return property;
    }

    @Transactional
    public Valuation recordValuation(AuthenticatedUser actor, UUID id, BigDecimal value, LocalDate valuedOn, String note) {
        Property property = propertyRepository.findByIdForUpdate(id).orElseThrow(() -> new NotFoundException("Property"));
        property.revalue(value);
        Valuation valuation = valuationRepository.save(new Valuation(id, property.getCurrentValuation(), valuedOn, note, actor.id()));
        auditService.record(actor, "PROPERTY_REVALUED", "Property", id, value.toPlainString());
        return valuation;
    }

    private Property get(UUID id) {
        return propertyRepository.findById(id).orElseThrow(() -> new NotFoundException("Property"));
    }

    private String uniqueSlug(String name) {
        String base = Slugs.of(name);
        String slug = base;
        for (int suffix = 2; propertyRepository.existsBySlug(slug); suffix++) {
            slug = base + "-" + suffix;
        }
        return slug;
    }

    private void upload(String key, MultipartFile file, String contentType) {
        try (InputStream in = file.getInputStream()) {
            storageService.put(key, in, file.getSize(), contentType);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    /** Remove the stored object only once the DB change is committed, so a rollback never orphans a row. */
    private void deleteAfterCommit(String key) {
        if (key == null) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                storageService.delete(key);
            }
        });
    }

    private static void requireCapacity(int current, int max, String what) {
        if (current >= max) {
            throw new BusinessRuleException("LIMIT_REACHED", "A property can have at most %d %s".formatted(max, what));
        }
    }
}
