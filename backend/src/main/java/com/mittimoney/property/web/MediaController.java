package com.mittimoney.property.web;

import com.mittimoney.shared.storage.StorageService;
import com.mittimoney.shared.storage.StoredFile;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Serves public property images from private object storage. File names are random UUIDs, so responses
 * are immutable and cached aggressively (also by the nginx edge cache, which keeps storage API calls low).
 */
@RestController
@RequiredArgsConstructor
public class MediaController {

    private static final Pattern IMAGE_FILE = Pattern.compile("^[0-9a-f-]{36}\\.(jpg|png|webp)$");

    private final StorageService storageService;

    @GetMapping("/api/media/properties/{propertyId}/images/{fileName}")
    public ResponseEntity<InputStreamResource> propertyImage(@PathVariable UUID propertyId, @PathVariable String fileName) {
        if (!IMAGE_FILE.matcher(fileName).matches()) {
            return ResponseEntity.notFound().build();
        }
        StoredFile file = storageService.get("properties/%s/images/%s".formatted(propertyId, fileName));
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .contentType(MediaType.parseMediaType(file.contentType()))
                .contentLength(file.sizeBytes())
                .body(new InputStreamResource(file.content()));
    }
}
