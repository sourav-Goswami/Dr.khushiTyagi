package com.mittimoney.shared.storage;

import java.util.Set;

/** Groups of accepted upload formats. */
public enum FileKind {
    IMAGE(Set.of(DetectedType.JPEG, DetectedType.PNG, DetectedType.WEBP)),
    DOCUMENT(Set.of(DetectedType.PDF)),
    IMAGE_OR_DOCUMENT(Set.of(DetectedType.JPEG, DetectedType.PNG, DetectedType.WEBP, DetectedType.PDF));

    private final Set<DetectedType> accepted;

    FileKind(Set<DetectedType> accepted) {
        this.accepted = accepted;
    }

    public boolean accepts(DetectedType type) {
        return accepted.contains(type);
    }

    public enum DetectedType {
        JPEG("image/jpeg", "jpg"),
        PNG("image/png", "png"),
        WEBP("image/webp", "webp"),
        PDF("application/pdf", "pdf");

        private final String contentType;
        private final String extension;

        DetectedType(String contentType, String extension) {
            this.contentType = contentType;
            this.extension = extension;
        }

        public String contentType() {
            return contentType;
        }

        public String extension() {
            return extension;
        }
    }
}
