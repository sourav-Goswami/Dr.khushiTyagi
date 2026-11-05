package com.mittimoney.backup.web;

import com.mittimoney.backup.application.BackupRun;
import com.mittimoney.backup.application.BackupService;
import com.mittimoney.backup.application.BackupSettings;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.storage.StoredFile;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/** Admin console → Backups: the schedule and destination, "Back up now", history, and the copies in storage. */
@RestController
@RequestMapping("/api/admin/backups")
@RequiredArgsConstructor
public class AdminBackupController {

    private final BackupService service;

    @GetMapping
    public Overview overview() {
        BackupSettings s = service.settings();
        String bucket = service.bucket(s);
        List<FileView> files = List.of();
        String filesError = null;
        try {
            files = service.files(bucket, s.prefix()).stream()
                    .map(f -> new FileView(f.key().substring(s.prefix().length()), f.sizeBytes(), f.lastModified())).toList();
        } catch (Exception ex) {
            filesError = ex.getMessage();
        }
        return new Overview(SettingsView.of(s, bucket), service.defaultBucket(), service.remote(), service.nextRun(s),
                service.runs(40), files, files.stream().mapToLong(FileView::sizeBytes).sum(), filesError);
    }

    @PutMapping("/settings")
    public SettingsView save(@AuthenticationPrincipal AuthenticatedUser admin, @Valid @RequestBody SettingsRequest request) {
        BackupSettings saved = service.save(admin, new BackupSettings(request.enabled(), request.runAt(),
                EnumSet.copyOf(request.days()), request.bucket(), request.prefix(), request.keep()));
        return SettingsView.of(saved, service.bucket(saved));
    }

    @PostMapping("/run")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public BackupRun run(@AuthenticationPrincipal AuthenticatedUser admin) {
        return service.runNow(admin);
    }

    @PostMapping("/test")
    public BackupService.ConnectionCheck test(@RequestBody TestRequest request) {
        return service.test(request.bucket(), request.prefix());
    }

    @GetMapping("/files/{name}")
    public ResponseEntity<InputStreamResource> download(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable String name) {
        StoredFile file = service.download(admin, name);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .contentType(MediaType.parseMediaType("application/gzip"))
                .contentLength(file.sizeBytes())
                .body(new InputStreamResource(file.content()));
    }

    @DeleteMapping("/files/{name}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable String name) {
        service.deleteFile(admin, name);
    }

    public record SettingsRequest(boolean enabled, @NotNull LocalTime runAt, @NotEmpty Set<DayOfWeek> days,
                                  @Size(max = 63) String bucket, @Size(max = 200) String prefix, @Min(1) @Max(365) int keep) {
    }

    public record TestRequest(String bucket, String prefix) {
    }

    /** {@code bucket} is where backups go; {@code customBucket} is false when that's the site's own bucket. */
    public record SettingsView(boolean enabled, LocalTime runAt, Set<DayOfWeek> days, String bucket, boolean customBucket,
                               String prefix, int keep) {

        static SettingsView of(BackupSettings s, String bucket) {
            return new SettingsView(s.enabled(), s.runAt(), s.days(), bucket, s.bucket() != null, s.prefix(), s.keep());
        }
    }

    public record FileView(String name, long sizeBytes, Instant lastModified) {
    }

    public record Overview(SettingsView settings, String defaultBucket, boolean remote, Instant nextRunAt, List<BackupRun> runs,
                           List<FileView> files, long totalBytes, String filesError) {
    }
}
