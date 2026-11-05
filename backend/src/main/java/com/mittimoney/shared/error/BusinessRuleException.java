package com.mittimoney.shared.error;

import org.springframework.http.HttpStatus;

/** A request that is well-formed but violates a domain rule (e.g. not enough units available). */
public class BusinessRuleException extends ApiException {

    public BusinessRuleException(String code, String message) {
        super(HttpStatus.UNPROCESSABLE_CONTENT, code, message);
    }
}
