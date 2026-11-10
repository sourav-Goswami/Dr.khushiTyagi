package com.mittimoney.form.domain;

/**
 * One answer as it was given: the question's wording at the time, the stored value (text, option id(s), number, yes/no,
 * true) and a readable version of it for the desk. {@code system} answers are a placed form's built-in fields.
 */
public record Answer(String field, String label, FieldType type, Object value, String display, boolean system) {
}
