package com.mittimoney.form.domain;

import java.util.List;
import java.util.Set;

/**
 * A spot on the site where a form already lives. Its built-in fields feed the existing request (a lead, an account),
 * so they can be moved and relabelled but never removed; only the optional ones can be made required or hidden.
 */
public enum Placement {
    CALLBACK(List.of(
            new SystemField("name", FieldType.SHORT_TEXT, true),
            new SystemField("email", FieldType.EMAIL, true),
            new SystemField("phone", FieldType.PHONE, false),
            new SystemField("message", FieldType.LONG_TEXT, false))),
    SIGNUP(List.of(
            new SystemField("fullName", FieldType.SHORT_TEXT, true),
            new SystemField("email", FieldType.EMAIL, true),
            new SystemField("phone", FieldType.PHONE, false),
            new SystemField("password", FieldType.SHORT_TEXT, true)));

    /** Never stored in a response, whatever the form says. */
    public static final Set<String> SECRET = Set.of("password");

    private final List<SystemField> systemFields;

    Placement(List<SystemField> systemFields) {
        this.systemFields = systemFields;
    }

    public List<SystemField> systemFields() {
        return systemFields;
    }

    /** A built-in field. A {@code locked} one is always shown and always required. */
    public record SystemField(String key, FieldType type, boolean locked) {
    }
}
