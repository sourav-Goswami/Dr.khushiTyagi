package com.mittimoney.backup.application;

import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.storage.StorageConfig;
import com.mittimoney.shared.storage.StorageProperties;
import com.mittimoney.shared.storage.StoredFile;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

/**
 * Where backup files live: a bucket and folder on the S3-compatible object storage (OCI), chosen in the admin
 * console. Without remote storage configured (local development) it uses {@code data/backups/<bucket>/}.
 */
@Slf4j
@Component
public class BackupStore {

    private final S3Client client;
    private final Path localRoot = Path.of("data", "backups");
    private final String defaultBucket;

    public BackupStore(StorageProperties properties) {
        this.client = properties.isRemoteConfigured() ? StorageConfig.s3Client(properties) : null;
        this.defaultBucket = properties.bucket() == null || properties.bucket().isBlank() ? "local" : properties.bucket();
    }

    public record StoredBackup(String key, long sizeBytes, Instant lastModified) {
    }

    public boolean remote() {
        return client != null;
    }

    public String defaultBucket() {
        return defaultBucket;
    }

    public void put(String bucket, String key, Path file) {
        try {
            if (client != null) {
                client.putObject(r -> r.bucket(bucket).key(key).contentType("application/gzip"), RequestBody.fromFile(file));
            } else {
                Path target = local(bucket, key);
                Files.createDirectories(target.getParent());
                Files.copy(file, target, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    public void putBytes(String bucket, String key, byte[] content) {
        if (client != null) {
            client.putObject(r -> r.bucket(bucket).key(key).contentType("text/plain"), RequestBody.fromBytes(content));
            return;
        }
        try {
            Path target = local(bucket, key);
            Files.createDirectories(target.getParent());
            Files.write(target, content);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    /** Files directly under {@code prefix}, newest first. */
    public List<StoredBackup> list(String bucket, String prefix) {
        if (client != null) {
            return client.listObjectsV2Paginator(r -> r.bucket(bucket).prefix(prefix)).contents().stream()
                    .filter(o -> o.key().indexOf('/', prefix.length()) < 0)
                    .map(o -> new StoredBackup(o.key(), o.size(), o.lastModified()))
                    .sorted(Comparator.comparing(StoredBackup::key).reversed())
                    .toList();
        }
        Path dir = local(bucket, prefix.isEmpty() ? "x" : prefix + "x").getParent();
        if (!Files.isDirectory(dir)) {
            return List.of();
        }
        try (Stream<Path> files = Files.list(dir)) {
            return files.filter(Files::isRegularFile).map(f -> {
                try {
                    return new StoredBackup(prefix + f.getFileName(), Files.size(f), Files.getLastModifiedTime(f).toInstant());
                } catch (IOException ex) {
                    throw new UncheckedIOException(ex);
                }
            }).sorted(Comparator.comparing(StoredBackup::key).reversed()).toList();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    public StoredFile get(String bucket, String key) {
        if (client != null) {
            try {
                var stream = client.getObject(r -> r.bucket(bucket).key(key));
                return new StoredFile(stream, stream.response().contentLength(), "application/gzip");
            } catch (NoSuchKeyException ex) {
                throw new NotFoundException("Backup");
            }
        }
        Path file = local(bucket, key);
        if (!Files.isRegularFile(file)) {
            throw new NotFoundException("Backup");
        }
        try {
            InputStream in = Files.newInputStream(file);
            return new StoredFile(in, Files.size(file), "application/gzip");
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    public void delete(String bucket, String key) {
        if (client != null) {
            client.deleteObject(r -> r.bucket(bucket).key(key));
            return;
        }
        try {
            Files.deleteIfExists(local(bucket, key));
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private Path local(String bucket, String key) {
        Path root = localRoot.resolve(bucket).normalize();
        Path path = root.resolve(key).normalize();
        if (!path.startsWith(root)) {
            throw new IllegalArgumentException("Path outside the backup folder");
        }
        return path;
    }
}
