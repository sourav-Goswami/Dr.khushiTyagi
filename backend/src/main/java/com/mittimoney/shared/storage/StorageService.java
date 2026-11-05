package com.mittimoney.shared.storage;

import java.io.InputStream;

/** Port for binary object storage. Keys are slash-separated paths such as {@code properties/<id>/images/<file>}. */
public interface StorageService {

    void put(String key, InputStream content, long sizeBytes, String contentType);

    StoredFile get(String key);

    void delete(String key);
}
