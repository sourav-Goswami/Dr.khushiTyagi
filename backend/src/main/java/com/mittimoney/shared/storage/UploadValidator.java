package com.mittimoney.shared.storage;

import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.storage.FileKind.DetectedType;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Optional;

/**
 * Validates uploads by their actual bytes (magic numbers) rather than trusting the client-sent
 * content type or file extension.
 */
@Component
public class UploadValidator {

    private static final long MAX_SIZE_BYTES = 10L * 1024 * 1024;

    public DetectedType validate(MultipartFile file, FileKind kind) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("FILE_REQUIRED", "Please choose a file to upload");
        }
        if (file.getSize() > MAX_SIZE_BYTES) {
            throw new BusinessRuleException("FILE_TOO_LARGE", "File exceeds the 10 MB limit");
        }
        DetectedType type = detect(file)
                .filter(kind::accepts)
                .orElseThrow(() -> new BusinessRuleException("UNSUPPORTED_FILE",
                        kind == FileKind.IMAGE ? "Upload a JPG, PNG or WebP image"
                                : kind == FileKind.DOCUMENT ? "Upload a PDF document"
                                : "Upload a PDF, JPG, PNG or WebP file"));
        return type;
    }

    public static String safeFileName(String original) {
        if (original == null || original.isBlank()) {
            return "file";
        }
        String name = original.replaceAll("[^A-Za-z0-9._-]", "_");
        return name.length() > 120 ? name.substring(name.length() - 120) : name;
    }

    private Optional<DetectedType> detect(MultipartFile file) {
        byte[] header = new byte[12];
        try (InputStream in = file.getInputStream()) {
            int read = in.readNBytes(header, 0, header.length);
            if (read < 4) {
                return Optional.empty();
            }
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        if (matches(header, 0, 0xFF, 0xD8, 0xFF)) {
            return Optional.of(DetectedType.JPEG);
        }
        if (matches(header, 0, 0x89, 0x50, 0x4E, 0x47)) {
            return Optional.of(DetectedType.PNG);
        }
        if (matches(header, 0, 'R', 'I', 'F', 'F') && matches(header, 8, 'W', 'E', 'B', 'P')) {
            return Optional.of(DetectedType.WEBP);
        }
        if (matches(header, 0, '%', 'P', 'D', 'F')) {
            return Optional.of(DetectedType.PDF);
        }
        return Optional.empty();
    }

    private static boolean matches(byte[] data, int offset, int... expected) {
        for (int i = 0; i < expected.length; i++) {
            if ((data[offset + i] & 0xFF) != expected[i]) {
                return false;
            }
        }
        return true;
    }
}
