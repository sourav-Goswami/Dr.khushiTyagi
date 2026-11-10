package com.mittimoney.site.application;

import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.storage.FileKind;
import com.mittimoney.shared.storage.StorageService;
import com.mittimoney.shared.storage.UploadValidator;
import com.mittimoney.site.domain.SiteContent;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.sql.Timestamp;
import java.time.Clock;
import java.util.UUID;

/**
 * The public site's editable content: a single JSON document (row id 1, seeded by migration). Read on every public
 * page load, so it is kept in memory and refreshed whenever an admin saves.
 */
@Service
@RequiredArgsConstructor
public class SiteContentService {

    private final JdbcClient jdbc;
    private final JsonMapper jsonMapper;
    private final AuditService auditService;
    private final StorageService storageService;
    private final UploadValidator uploadValidator;
    private final Clock clock;

    private volatile SiteContent cached;

    @Transactional(readOnly = true)
    public SiteContent current() {
        SiteContent content = cached;
        if (content == null) {
            String json = jdbc.sql("SELECT content::text FROM site_settings WHERE id = 1").query(String.class).single();
            content = jsonMapper.readValue(json, SiteContent.class);
            cached = content;
        }
        return content;
    }

    /** When an admin last published content, for search engines' "last modified". */
    @Transactional(readOnly = true)
    public java.time.Instant updatedAt() {
        return jdbc.sql("SELECT updated_at FROM site_settings WHERE id = 1").query(java.sql.Timestamp.class).optional()
                .map(java.sql.Timestamp::toInstant).orElse(null);
    }

    @Transactional
    public SiteContent save(AuthenticatedUser admin, SiteContent content) {
        SiteCopyValidator.validate(content);
        jdbc.sql("UPDATE site_settings SET content = ?::jsonb, updated_at = ?, updated_by = ? WHERE id = 1")
                .params(jsonMapper.writeValueAsString(content), Timestamp.from(clock.instant()), admin.id())
                .update();
        auditService.record(admin, "SITE_CONTENT_UPDATED", "SiteContent", 1, content.company().email() + " · " + content.company().phone());
        // Drop the cache only once the change is visible; a read during the save would otherwise re-cache the old copy.
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                cached = null;
            }
        });
        return content;
    }

    /**
     * Stores an uploaded site image (validated by its bytes: PNG, JPG or WebP) and returns the URL to put in the
     * content. The image is unused until an admin publishes content that points at it.
     */
    public String storeAsset(AuthenticatedUser admin, MultipartFile file) {
        FileKind.DetectedType type = uploadValidator.validate(file, FileKind.IMAGE);
        String name = UUID.randomUUID() + "." + type.extension();
        try (InputStream in = file.getInputStream()) {
            storageService.put("site/" + name, in, file.getSize(), type.contentType());
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        auditService.record(admin, "SITE_ASSET_UPLOADED", "SiteContent", 1, name);
        return "/api/media/site/" + name;
    }

    /** Stores an uploaded PDF (checked by its bytes) for a footer link and returns its URL. */
    public String storeDocument(AuthenticatedUser admin, MultipartFile file) {
        FileKind.DetectedType type = uploadValidator.validate(file, FileKind.DOCUMENT);
        String name = UUID.randomUUID() + "." + type.extension();
        try (InputStream in = file.getInputStream()) {
            storageService.put("site/" + name, in, file.getSize(), type.contentType());
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        auditService.record(admin, "SITE_DOCUMENT_UPLOADED", "SiteContent", 1,
                name + " (" + UploadValidator.safeFileName(file.getOriginalFilename()) + ")");
        return "/api/media/site/" + name;
    }
}
