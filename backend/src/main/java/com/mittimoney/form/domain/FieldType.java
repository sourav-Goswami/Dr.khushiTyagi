package com.mittimoney.form.domain;

/** The kinds of question a form can ask. {@link #STATEMENT} is a heading or note between questions, never answered. */
public enum FieldType {
    SHORT_TEXT, LONG_TEXT, EMAIL, PHONE, NUMBER, DATE,
    SINGLE_CHOICE, MULTI_CHOICE, DROPDOWN, RATING, YES_NO, CONSENT,
    STATEMENT;

    public boolean hasOptions() {
        return this == SINGLE_CHOICE || this == MULTI_CHOICE || this == DROPDOWN;
    }
}
