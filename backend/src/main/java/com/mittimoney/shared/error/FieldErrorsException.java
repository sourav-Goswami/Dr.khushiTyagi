package com.mittimoney.shared.error;

import lombok.Getter;
import org.springframework.http.HttpStatus;

import java.util.Map;

/** Answers that fail rules only known at run time (a form's own questions); reported like bean-validation errors. */
@Getter
public class FieldErrorsException extends ApiException {

    private final Map<String, String> errors;

    public FieldErrorsException(Map<String, String> errors) {
        super(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Some answers need another look");
        this.errors = java.util.Collections.unmodifiableMap(new java.util.LinkedHashMap<>(errors));
    }
}
