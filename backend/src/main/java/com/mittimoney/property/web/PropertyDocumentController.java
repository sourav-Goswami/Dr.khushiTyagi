package com.mittimoney.property.web;

import com.mittimoney.property.application.PropertyCatalogService;
import com.mittimoney.property.domain.PropertyDocument;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.storage.StorageService;
import com.mittimoney.shared.web.FileResponses;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Offering documents are available to any signed-in user of a publicly listed property. */
@RestController
@RequestMapping("/api/properties")
@RequiredArgsConstructor
public class PropertyDocumentController {

    private final PropertyCatalogService catalogService;
    private final StorageService storageService;

    @GetMapping("/{propertyId}/documents/{documentId}/file")
    @Transactional(readOnly = true)
    public ResponseEntity<InputStreamResource> download(@PathVariable UUID propertyId, @PathVariable UUID documentId) {
        var property = catalogService.get(propertyId);
        if (!property.getStatus().isPublic()) {
            throw new NotFoundException("Document");
        }
        PropertyDocument document = property.findDocument(documentId);
        return FileResponses.privateFile(document.getFileName(), storageService.get(document.getStorageKey()), true);
    }
}
