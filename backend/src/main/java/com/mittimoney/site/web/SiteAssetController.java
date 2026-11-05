package com.mittimoney.site.web;

import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.storage.StorageService;
import com.mittimoney.shared.storage.StoredFile;
import com.mittimoney.site.application.SiteContentService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.regex.Pattern;

/**
 * Images for the public site (logos, favicon, hero photo). Admins upload them from the console; they are served
 * publicly under random names, so responses are immutable and cached by browsers and the nginx edge.
 */
@RestController
@RequiredArgsConstructor
public class SiteAssetController {

    private static final Pattern FILE = Pattern.compile("^[0-9a-f-]{36}\\.(jpg|png|webp)$");

    private final SiteContentService service;
    private final StorageService storageService;

    @PostMapping(path = "/api/admin/site/assets", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public UploadedAsset upload(@AuthenticationPrincipal AuthenticatedUser admin, @RequestParam("file") MultipartFile file) {
        return new UploadedAsset(service.storeAsset(admin, file));
    }

    @GetMapping("/api/media/site/{fileName}")
    public ResponseEntity<InputStreamResource> asset(@PathVariable String fileName) {
        if (!FILE.matcher(fileName).matches()) {
            return ResponseEntity.notFound().build();
        }
        StoredFile file = storageService.get("site/" + fileName);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .contentType(MediaType.parseMediaType(file.contentType()))
                .contentLength(file.sizeBytes())
                .body(new InputStreamResource(file.content()));
    }

    public record UploadedAsset(String url) {
    }
}
