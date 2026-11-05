package com.mittimoney.shared.storage;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.checksums.RequestChecksumCalculation;
import software.amazon.awssdk.core.checksums.ResponseChecksumValidation;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

import java.net.URI;
import java.nio.file.Path;

@Slf4j
@Configuration
public class StorageConfig {

    @Bean
    StorageService storageService(StorageProperties properties) {
        if (!properties.isRemoteConfigured()) {
            log.warn("Remote object storage not configured — using local filesystem storage (development only)");
            return new LocalStorageService(Path.of("data", "uploads"));
        }
        S3Client client = s3Client(properties);
        log.info("Object storage: bucket '{}' at {}", properties.bucket(), properties.endpoint());
        return new S3StorageService(client, properties.bucket());
    }

    /** A client for the configured S3-compatible endpoint (also used for database backups, in any bucket there). */
    public static S3Client s3Client(StorageProperties properties) {
        return S3Client.builder()
                .endpointOverride(URI.create(properties.endpoint()))
                .region(Region.of(properties.region()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(properties.accessKey(), properties.secretKey())))
                // OCI's S3 compatibility layer requires path-style URLs and doesn't support
                // the SDK's default CRC32 trailing checksums.
                .forcePathStyle(true)
                .requestChecksumCalculation(RequestChecksumCalculation.WHEN_REQUIRED)
                .responseChecksumValidation(ResponseChecksumValidation.WHEN_REQUIRED)
                .build();
    }
}
