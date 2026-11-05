package com.mittimoney.shared.storage;

import com.mittimoney.shared.error.NotFoundException;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;

import java.io.InputStream;

/** Object storage backed by any S3-compatible API (OCI Object Storage in production). */
public class S3StorageService implements StorageService {

    private final S3Client client;
    private final String bucket;

    public S3StorageService(S3Client client, String bucket) {
        this.client = client;
        this.bucket = bucket;
    }

    @Override
    public void put(String key, InputStream content, long sizeBytes, String contentType) {
        client.putObject(request -> request.bucket(bucket).key(key).contentType(contentType),
                RequestBody.fromInputStream(content, sizeBytes));
    }

    @Override
    public StoredFile get(String key) {
        try {
            ResponseInputStream<GetObjectResponse> stream = client.getObject(request -> request.bucket(bucket).key(key));
            GetObjectResponse metadata = stream.response();
            return new StoredFile(stream, metadata.contentLength(), metadata.contentType());
        } catch (NoSuchKeyException ex) {
            throw new NotFoundException("File");
        }
    }

    @Override
    public void delete(String key) {
        client.deleteObject(request -> request.bucket(bucket).key(key));
    }
}
