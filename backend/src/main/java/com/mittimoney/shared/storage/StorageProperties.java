package com.mittimoney.shared.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.StringUtils;

/**
 * S3-compatible storage settings. For OCI Object Storage the endpoint is
 * {@code https://<namespace>.compat.objectstorage.<region>.oraclecloud.com}.
 */
@ConfigurationProperties("app.storage")
public record StorageProperties(String endpoint, String region, String bucket, String accessKey, String secretKey) {

    public boolean isRemoteConfigured() {
        return StringUtils.hasText(endpoint) && StringUtils.hasText(accessKey) && StringUtils.hasText(secretKey);
    }
}
