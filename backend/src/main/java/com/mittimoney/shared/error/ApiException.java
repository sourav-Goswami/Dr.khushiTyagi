package com.mittimoney.shared.error;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Base type for errors that are safe to expose to API clients. The {@code code} is a stable,
 * machine-readable identifier the frontend can switch on; the message is human-readable.
 */
@Getter
public abstract class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    protected ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}
