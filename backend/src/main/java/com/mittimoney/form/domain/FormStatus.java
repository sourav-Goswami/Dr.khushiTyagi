package com.mittimoney.form.domain;

/** DRAFT forms are invisible to the public, OPEN ones take responses, CLOSED ones show a "no longer accepting" note. */
public enum FormStatus {
    DRAFT, OPEN, CLOSED
}
