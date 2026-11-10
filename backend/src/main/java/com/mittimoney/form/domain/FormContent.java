package com.mittimoney.form.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Everything an admin designs about a form: its questions in order, and how it looks and behaves. */
public record FormContent(@NotNull @Valid Text title,
                          @Valid Text description,
                          @NotNull @Size(max = 40) List<@NotNull @Valid Field> fields,
                          @NotNull @Valid Settings settings) {

    /** Copy in English and (optionally) Hindi; blank Hindi falls back to English on the site. */
    public record Text(@Size(max = 600) String en, @Size(max = 600) String hi) {

        public static final Text EMPTY = new Text("", "");

        public String english() {
            return en == null ? "" : en.trim();
        }

        @JsonIgnore
        public boolean isBlank() {
            return english().isEmpty();
        }

        public Text trimmed() {
            return new Text(english(), hi == null ? "" : hi.trim());
        }
    }

    /**
     * One question. {@code system} marks a built-in field of a placed form; {@code contact} marks the questions a
     * shared form uses to make a lead (name, email, phone). {@code min}/{@code max} mean: the range of a number, the
     * scale of a rating, how many boxes may be ticked, or the length of a text answer.
     */
    public record Field(@NotBlank @Pattern(regexp = "^[a-zA-Z][a-zA-Z0-9_-]{0,39}$") String id,
                        @NotNull FieldType type,
                        @Valid Text label,
                        @Valid Text help,
                        @Valid Text placeholder,
                        Boolean required,
                        Boolean hidden,
                        @Pattern(regexp = "^[a-zA-Z]{1,20}$") String system,
                        @Pattern(regexp = "^(name|email|phone)$") String contact,
                        @Size(max = 30) List<@NotNull @Valid Option> options,
                        Double min,
                        Double max,
                        @Valid Condition showIf) {

        /** Leaving out a yes/no setting means no. */
        public Field {
            required = Boolean.TRUE.equals(required);
            hidden = Boolean.TRUE.equals(hidden);
        }

        public List<Option> optionsOrEmpty() {
            return options == null ? List.of() : options;
        }

        public Text labelOrEmpty() {
            return label == null ? Text.EMPTY : label;
        }
    }

    public record Option(@NotBlank @Pattern(regexp = "^[a-zA-Z0-9_-]{1,40}$") String id, @NotNull @Valid Text label) {
    }

    /** Show the question only when an earlier choice question was answered with {@code equals} (an option id, or yes/no). */
    public record Condition(@NotBlank @Size(max = 40) String field, @NotBlank @Size(max = 40) String equals) {
    }

    /**
     * {@code layout} is how a shared form is presented: everything on one page ({@code classic}) or one question at a
     * time ({@code conversational}). {@code createLead} adds each response of a shared form to Leads.
     */
    public record Settings(@Valid Text submitLabel,
                           @Valid Text successTitle,
                           @Valid Text successMessage,
                           @Pattern(regexp = "^(classic|conversational)$") String layout,
                           Boolean createLead,
                           @Pattern(regexp = "^(brass|moss|terra|ink|sky|rose)$") String theme) {

        public Settings {
            createLead = Boolean.TRUE.equals(createLead);
        }
    }
}
