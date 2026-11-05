package com.mittimoney.backup.application;

import com.mittimoney.backup.application.BackupRun.Status;
import com.mittimoney.backup.application.BackupRun.Trigger;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.ConflictException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.storage.StoredFile;
import com.mittimoney.shared.util.IndianTime;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Pattern;

/**
 * Database backups: a gzip SQL dump uploaded to object storage, on the schedule set in the admin console or on
 * demand. One runs at a time, in the background; each run is recorded with its progress, size and outcome. After a
 * successful backup, copies beyond the number to keep are deleted from the folder (oldest first).
 */
@Slf4j
@Service
public class BackupService {

    /** How late a scheduled backup may still start (after a restart, say) before that day's run is skipped. */
    private static final Duration CATCH_UP = Duration.ofHours(6);
    private static final Pattern FILE = Pattern.compile("^mittimoney-\\d{8}T\\d{6}Z\\.sql\\.gz$");
    private static final Pattern BUCKET = Pattern.compile("^[A-Za-z0-9][A-Za-z0-9._-]{0,62}$");
    private static final Pattern PREFIX = Pattern.compile("^([A-Za-z0-9._-]+/)*$");
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);

    private final JdbcClient jdbc;
    private final BackupStore store;
    private final DatabaseDumper dumper;
    private final AuditService auditService;
    private final Clock clock;
    private final ExecutorService worker = Executors.newSingleThreadExecutor(Thread.ofVirtual().name("backup").factory());
    private final AtomicBoolean busy = new AtomicBoolean();

    public BackupService(JdbcClient jdbc, BackupStore store, DatabaseDumper dumper, AuditService auditService, Clock clock) {
        this.jdbc = jdbc;
        this.store = store;
        this.dumper = dumper;
        this.auditService = auditService;
        this.clock = clock;
    }

    @PreDestroy
    void stop() {
        worker.shutdownNow();
    }

    /** A run still marked as running when the app starts was cut off by a restart. */
    @EventListener(ApplicationReadyEvent.class)
    void closeInterrupted() {
        jdbc.sql("UPDATE backup_runs SET status = 'FAILED', stage = NULL, finished_at = ?, error = 'Interrupted by a restart' WHERE status = 'RUNNING'")
                .param(Timestamp.from(clock.instant())).update();
    }

    // ------------------------------------------------------------------ settings

    public BackupSettings settings() {
        return jdbc.sql("SELECT enabled, run_at, days_mask, bucket, prefix, keep_count FROM backup_settings WHERE id = 1")
                .query((rs, i) -> new BackupSettings(rs.getBoolean("enabled"), rs.getTime("run_at").toLocalTime(),
                        BackupSettings.days(rs.getInt("days_mask")), rs.getString("bucket"), rs.getString("prefix"), rs.getInt("keep_count")))
                .single();
    }

    public BackupSettings save(AuthenticatedUser admin, BackupSettings settings) {
        BackupSettings clean = normalize(settings);
        jdbc.sql("""
                        UPDATE backup_settings SET enabled = ?, run_at = ?, days_mask = ?, bucket = ?, prefix = ?, keep_count = ?,
                            updated_at = ?, updated_by = ? WHERE id = 1""")
                .params(clean.enabled(), clean.runAt(), BackupSettings.mask(clean.days()), clean.bucket(), clean.prefix(), clean.keep(),
                        Timestamp.from(clock.instant()), admin.id())
                .update();
        auditService.record(admin, "BACKUP_SETTINGS_UPDATED", "BackupSettings", 1,
                (clean.enabled() ? "daily at " + clean.runAt() : "off") + " · " + bucket(clean) + "/" + clean.prefix() + " · keep " + clean.keep());
        return clean;
    }

    private BackupSettings normalize(BackupSettings s) {
        String bucket = s.bucket() == null || s.bucket().isBlank() || s.bucket().trim().equals(store.defaultBucket()) ? null : s.bucket().trim();
        if (bucket != null && !BUCKET.matcher(bucket).matches()) {
            throw new BusinessRuleException("BACKUP_BUCKET", "Bucket names use letters, numbers, dots, dashes and underscores.");
        }
        String prefix = s.prefix() == null ? "" : s.prefix().trim().replaceAll("^/+", "").replaceAll("/{2,}", "/");
        if (!prefix.isEmpty() && !prefix.endsWith("/")) {
            prefix += "/";
        }
        if (prefix.length() > 200 || !PREFIX.matcher(prefix).matches() || prefix.contains("../") || prefix.startsWith("./")) {
            throw new BusinessRuleException("BACKUP_FOLDER", "Folder names use letters, numbers, dots, dashes and underscores, separated by “/”.");
        }
        if (s.days() == null || s.days().isEmpty()) {
            throw new BusinessRuleException("BACKUP_DAYS", "Pick at least one day.");
        }
        if (s.keep() < 1 || s.keep() > 365) {
            throw new BusinessRuleException("BACKUP_KEEP", "Keep between 1 and 365 backups.");
        }
        LocalTime at = s.runAt() == null ? LocalTime.of(3, 0) : s.runAt().withSecond(0).withNano(0);
        return new BackupSettings(s.enabled(), at, s.days(), bucket, prefix, s.keep());
    }

    public String bucket(BackupSettings settings) {
        return settings.bucket() == null ? store.defaultBucket() : settings.bucket();
    }

    /** When the next scheduled backup starts, or null when they're off. */
    public Instant nextRun(BackupSettings settings) {
        if (!settings.enabled()) {
            return null;
        }
        ZonedDateTime now = ZonedDateTime.now(clock.withZone(IndianTime.ZONE));
        for (int day = 0; day <= 7; day++) {
            ZonedDateTime candidate = now.toLocalDate().plusDays(day).atTime(settings.runAt()).atZone(IndianTime.ZONE);
            if (candidate.isAfter(now) && settings.days().contains(candidate.getDayOfWeek())) {
                return candidate.toInstant();
            }
        }
        return null;
    }

    // ------------------------------------------------------------------ runs

    public List<BackupRun> runs(int limit) {
        return jdbc.sql("""
                        SELECT r.*, u.full_name FROM backup_runs r LEFT JOIN users u ON u.id = r.triggered_by
                        ORDER BY r.started_at DESC LIMIT ?""")
                .param(limit)
                .query((rs, i) -> new BackupRun(rs.getObject("id", UUID.class), Trigger.valueOf(rs.getString("trigger")),
                        Status.valueOf(rs.getString("status")), rs.getString("stage"), rs.getTimestamp("started_at").toInstant(),
                        Optional.ofNullable(rs.getTimestamp("finished_at")).map(Timestamp::toInstant).orElse(null),
                        rs.getObject("triggered_by", UUID.class), rs.getString("full_name"), rs.getString("bucket"),
                        rs.getString("object_key"), (Long) rs.getObject("size_bytes"), (Integer) rs.getObject("pruned"), rs.getString("error")))
                .list();
    }

    /** "Back up now": starts in the background and returns the run, which the console then follows. */
    public BackupRun runNow(AuthenticatedUser admin) {
        UUID id = start(Trigger.MANUAL, admin);
        auditService.record(admin, "BACKUP_STARTED", "BackupRun", id, "manual");
        return runs(1).getFirst();
    }

    /** Called every minute: starts the day's backup once its time has come (and it hasn't run yet). */
    public void runScheduledIfDue() {
        BackupSettings s = settings();
        if (!s.enabled() || busy.get()) {
            return;
        }
        ZonedDateTime now = ZonedDateTime.now(clock.withZone(IndianTime.ZONE));
        ZonedDateTime due = now.toLocalDate().atTime(s.runAt()).atZone(IndianTime.ZONE);
        if (!s.days().contains(now.getDayOfWeek()) || now.isBefore(due) || now.isAfter(due.plus(CATCH_UP))) {
            return;
        }
        boolean done = jdbc.sql("SELECT EXISTS (SELECT 1 FROM backup_runs WHERE trigger = 'SCHEDULED' AND started_at >= ?)")
                .param(Timestamp.from(due.toInstant())).query(Boolean.class).single();
        if (!done) {
            try {
                start(Trigger.SCHEDULED, null);
            } catch (ConflictException alreadyRunning) {
                // A manual backup is under way; the next tick checks again.
            }
        }
    }

    private UUID start(Trigger trigger, AuthenticatedUser admin) {
        if (!busy.compareAndSet(false, true)) {
            throw new ConflictException("BACKUP_RUNNING", "A backup is already running.");
        }
        try {
            BackupSettings s = settings();
            String bucket = bucket(s);
            UUID id = UUID.randomUUID();
            Instant started = clock.instant();
            String key = s.prefix() + "mittimoney-" + STAMP.format(started) + ".sql.gz";
            jdbc.sql("""
                            INSERT INTO backup_runs (id, trigger, status, stage, started_at, triggered_by, bucket, object_key)
                            VALUES (?, ?, 'RUNNING', 'DUMPING', ?, ?, ?, ?)""")
                    .params(id, trigger.name(), Timestamp.from(started), admin == null ? null : admin.id(), bucket, key)
                    .update();
            worker.submit(() -> execute(id, s, bucket, key));
            return id;
        } catch (RuntimeException ex) {
            busy.set(false);
            throw ex;
        }
    }

    private void execute(UUID id, BackupSettings s, String bucket, String key) {
        Path file = null;
        try {
            file = Files.createTempFile("mittimoney-backup-", ".sql.gz");
            dumper.dump(file);
            long size = Files.size(file);
            stage(id, "UPLOADING");
            store.put(bucket, key, file);
            stage(id, "PRUNING");
            int pruned = prune(bucket, s.prefix(), s.keep());
            jdbc.sql("UPDATE backup_runs SET status = 'SUCCEEDED', stage = NULL, finished_at = ?, size_bytes = ?, pruned = ? WHERE id = ?")
                    .params(Timestamp.from(clock.instant()), size, pruned, id).update();
            log.info("Backup {} written to {}/{} ({} bytes, {} old copies removed)", id, bucket, key, size, pruned);
        } catch (Exception ex) {
            if (ex instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            log.error("Backup {} failed", id, ex);
            String message = Optional.ofNullable(ex.getMessage()).orElse(ex.getClass().getSimpleName());
            jdbc.sql("UPDATE backup_runs SET status = 'FAILED', stage = NULL, finished_at = ?, error = ? WHERE id = ?")
                    .params(Timestamp.from(clock.instant()), message.length() > 500 ? message.substring(0, 500) + "…" : message, id).update();
        } finally {
            if (file != null) {
                try {
                    Files.deleteIfExists(file);
                } catch (Exception ignored) {
                    // Temp files are cleared with the container anyway.
                }
            }
            busy.set(false);
        }
    }

    private void stage(UUID id, String stage) {
        jdbc.sql("UPDATE backup_runs SET stage = ? WHERE id = ?").params(stage, id).update();
    }

    /** Deletes this app's backups beyond the newest {@code keep} in the folder; other files are left alone. */
    private int prune(String bucket, String prefix, int keep) {
        List<BackupStore.StoredBackup> ours = files(bucket, prefix);
        ours.stream().skip(keep).forEach(f -> store.delete(bucket, f.key()));
        return Math.max(0, ours.size() - keep);
    }

    // ------------------------------------------------------------------ files

    /** This app's backups in the folder, newest first. */
    public List<BackupStore.StoredBackup> files(String bucket, String prefix) {
        return store.list(bucket, prefix).stream().filter(f -> FILE.matcher(f.key().substring(prefix.length())).matches()).toList();
    }

    public StoredFile download(AuthenticatedUser admin, String name) {
        BackupSettings s = settings();
        StoredFile file = store.get(bucket(s), s.prefix() + checked(name));
        auditService.record(admin, "BACKUP_DOWNLOADED", "BackupFile", 1, name);
        return file;
    }

    public void deleteFile(AuthenticatedUser admin, String name) {
        BackupSettings s = settings();
        String key = s.prefix() + checked(name);
        if (files(bucket(s), s.prefix()).stream().noneMatch(f -> f.key().equals(key))) {
            throw new NotFoundException("Backup");
        }
        store.delete(bucket(s), key);
        auditService.record(admin, "BACKUP_DELETED", "BackupFile", 1, name);
    }

    private static String checked(String name) {
        if (name == null || !FILE.matcher(name).matches()) {
            throw new NotFoundException("Backup");
        }
        return name;
    }

    /** Writes, lists and deletes a small file in the folder, to prove the settings work before relying on them. */
    public ConnectionCheck test(String bucket, String prefix) {
        BackupSettings s = normalize(new BackupSettings(true, LocalTime.NOON, EnumSet.allOf(DayOfWeek.class), bucket, prefix, 1));
        String target = bucket(s);
        String key = s.prefix() + ".mittimoney-check-" + UUID.randomUUID() + ".txt";
        long started = System.nanoTime();
        try {
            store.putBytes(target, key, "MittiMoney backup check".getBytes());
            int existing = files(target, s.prefix()).size();
            store.delete(target, key);
            return new ConnectionCheck(true, target, s.prefix(), (System.nanoTime() - started) / 1_000_000, existing, null);
        } catch (Exception ex) {
            return new ConnectionCheck(false, target, s.prefix(), (System.nanoTime() - started) / 1_000_000, 0,
                    Optional.ofNullable(ex.getMessage()).orElse(ex.getClass().getSimpleName()));
        }
    }

    public record ConnectionCheck(boolean ok, String bucket, String prefix, long millis, int backups, String error) {
    }

    public boolean remote() {
        return store.remote();
    }

    public String defaultBucket() {
        return store.defaultBucket();
    }
}
