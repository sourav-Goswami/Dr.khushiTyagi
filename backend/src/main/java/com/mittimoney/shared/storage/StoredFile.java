package com.mittimoney.shared.storage;

import java.io.InputStream;

public record StoredFile(InputStream content, long sizeBytes, String contentType) {
}
