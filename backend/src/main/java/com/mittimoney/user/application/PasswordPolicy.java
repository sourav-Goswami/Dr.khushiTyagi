package com.mittimoney.user.application;

import com.mittimoney.shared.error.BusinessRuleException;

import java.util.regex.Pattern;

public final class PasswordPolicy {

    public static final String DESCRIPTION = "at least 8 characters with an uppercase letter, a lowercase letter and a number";
    private static final Pattern STRONG = Pattern.compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,72}$");

    private PasswordPolicy() {
    }

    public static void enforce(String password) {
        if (password == null || !STRONG.matcher(password).matches()) {
            throw new BusinessRuleException("WEAK_PASSWORD", "Password must have " + DESCRIPTION);
        }
    }
}
