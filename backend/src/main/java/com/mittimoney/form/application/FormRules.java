package com.mittimoney.form.application;

import com.mittimoney.form.domain.Answer;
import com.mittimoney.form.domain.FieldType;
import com.mittimoney.form.domain.FormContent;
import com.mittimoney.form.domain.FormContent.Condition;
import com.mittimoney.form.domain.FormContent.Field;
import com.mittimoney.form.domain.FormContent.Option;
import com.mittimoney.form.domain.FormContent.Settings;
import com.mittimoney.form.domain.FormContent.Text;
import com.mittimoney.form.domain.Placement;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.FieldErrorsException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * The two rule books of a form: what a valid design is (checked when an admin saves), and what a valid set of answers
 * is (checked on every submission, whatever the browser already checked).
 */
public final class FormRules {

    static final String PHONE_PATTERN = "^\\+?[0-9 ]{10,15}$";
    private static final Pattern PHONE = Pattern.compile(PHONE_PATTERN);
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final int MAX_RAW_ANSWERS = 80;
    private static final BigDecimal LARGEST = new BigDecimal("1000000000000000");
    private static final Map<String, String> SYSTEM_LABELS = Map.of(
            "name", "Name", "fullName", "Full name", "email", "Email", "phone", "Phone", "message", "Message",
            "password", "Password");

    private FormRules() {
    }

    // ---------------------------------------------------------------- design

    /** Returns the design tidied up (trimmed, built-in fields enforced), or explains what an admin must fix. */
    public static FormContent normalize(Placement placement, FormContent content) {
        Text title = content.title().trimmed();
        if (title.isBlank()) {
            throw invalid("form_title_required", "Give the form a title");
        }
        if (title.english().length() > 120) {
            throw invalid("form_title_too_long", "Keep the title under 120 characters");
        }
        Map<String, Placement.SystemField> expected = placement == null ? Map.of()
                : placement.systemFields().stream().collect(Collectors.toMap(Placement.SystemField::key, f -> f));

        List<Field> fields = new ArrayList<>();
        Set<String> ids = new HashSet<>();
        Set<String> seenSystem = new HashSet<>();
        Set<String> seenContact = new HashSet<>();
        for (Field raw : content.fields()) {
            Field field = raw.system() != null && expected.containsKey(raw.system())
                    ? systemField(expected.get(raw.system()), raw)
                    : customField(raw, placement, fields, seenContact);
            if (field.system() != null && !seenSystem.add(field.system())) {
                continue;
            }
            if (!ids.add(field.id())) {
                throw invalid("form_duplicate_question", "Two questions share the id \"" + field.id() + "\"");
            }
            fields.add(field);
        }
        if (placement != null) {
            for (Placement.SystemField missing : placement.systemFields()) {
                if (!seenSystem.contains(missing.key())) {
                    fields.add(systemField(missing, null));
                }
            }
        }
        if (fields.stream().noneMatch(f -> f.type() != FieldType.STATEMENT)) {
            throw invalid("form_needs_question", "Add at least one question");
        }

        Settings s = content.settings();
        boolean createLead = placement == null ? s.createLead() : placement == Placement.CALLBACK;
        if (placement == null && createLead) {
            boolean name = fields.stream().anyMatch(f -> "name".equals(f.contact()) && f.required());
            boolean email = fields.stream().anyMatch(f -> "email".equals(f.contact()) && f.required());
            if (!name || !email) {
                throw invalid("form_lead_needs_contact",
                        "To add responses to Leads, mark a required question as the person's name and another as their email");
            }
        }
        Settings settings = new Settings(trim(s.submitLabel()), trim(s.successTitle()), trim(s.successMessage()),
                s.layout() == null ? "classic" : s.layout(), createLead, s.theme() == null ? "brass" : s.theme());
        return new FormContent(title, trim(content.description()), List.copyOf(fields), settings);
    }

    private static Field systemField(Placement.SystemField spec, Field raw) {
        boolean required = spec.locked() || (raw != null && raw.required());
        boolean hidden = !spec.locked() && raw != null && raw.hidden();
        return new Field(spec.key(), spec.type(), raw == null ? Text.EMPTY : trim(raw.label()),
                raw == null ? Text.EMPTY : trim(raw.help()), raw == null ? Text.EMPTY : trim(raw.placeholder()),
                required && !hidden, hidden, spec.key(), null, null, null, null, null);
    }

    private static Field customField(Field raw, Placement placement, List<Field> earlier, Set<String> seenContact) {
        FieldType type = raw.type();
        Text label = trim(raw.label());
        if (label.isBlank()) {
            throw invalid("form_question_label", "Every question needs its wording");
        }
        List<Option> options = null;
        if (type.hasOptions()) {
            options = new ArrayList<>();
            Set<String> optionIds = new HashSet<>();
            for (Option option : raw.optionsOrEmpty()) {
                Text optionLabel = option.label().trimmed();
                if (optionLabel.isBlank()) {
                    throw invalid("form_option_label", "\"" + label.english() + "\" has an empty choice");
                }
                if (!optionIds.add(option.id())) {
                    throw invalid("form_option_duplicate", "\"" + label.english() + "\" has two identical choices");
                }
                options.add(new Option(option.id(), optionLabel));
            }
            if (options.isEmpty()) {
                throw invalid("form_options_required", "\"" + label.english() + "\" needs at least one choice");
            }
        }

        String contact = placement == null ? raw.contact() : null;
        if (contact != null && (!contactFits(contact, type) || !seenContact.add(contact))) {
            contact = null;
        }

        Double min = raw.min();
        Double max = raw.max();
        switch (type) {
            case RATING -> {
                min = null;
                max = max == null ? 5.0 : (double) Math.clamp(Math.round(max), 3, 10);
            }
            case MULTI_CHOICE -> {
                int count = options == null ? 0 : options.size();
                min = min == null || min <= 0 ? null : Math.min(Math.floor(min), count);
                max = max == null || max <= 0 ? null : Math.min(Math.floor(max), count);
                if (min != null && max != null && min > max) {
                    throw invalid("form_range", "\"" + label.english() + "\": the least boxes to tick is more than the most");
                }
            }
            case NUMBER -> {
                if (min != null && max != null && min > max) {
                    throw invalid("form_range", "\"" + label.english() + "\": the smallest number is bigger than the largest");
                }
            }
            case SHORT_TEXT, LONG_TEXT -> {
                min = null;
                max = max == null || max <= 0 ? null : Math.min(Math.floor(max), type == FieldType.SHORT_TEXT ? 300 : 4000);
            }
            default -> {
                min = null;
                max = null;
            }
        }

        Condition showIf = validCondition(raw.showIf(), earlier);
        boolean required = type != FieldType.STATEMENT && raw.required();
        return new Field(raw.id(), type, label, trim(raw.help()), trim(raw.placeholder()), required && !raw.hidden(),
                raw.hidden(), null, contact, options, min, max, showIf);
    }

    private static boolean contactFits(String contact, FieldType type) {
        return switch (contact) {
            case "name" -> type == FieldType.SHORT_TEXT;
            case "email" -> type == FieldType.EMAIL;
            case "phone" -> type == FieldType.PHONE;
            default -> false;
        };
    }

    /** A condition survives only if it points at an earlier choice question and one of its answers. */
    private static Condition validCondition(Condition condition, List<Field> earlier) {
        if (condition == null) {
            return null;
        }
        return earlier.stream()
                .filter(f -> f.id().equals(condition.field()) && f.system() == null)
                .filter(f -> f.type() == FieldType.YES_NO
                        ? Set.of("yes", "no").contains(condition.equals())
                        : f.type().hasOptions() && f.optionsOrEmpty().stream().anyMatch(o -> o.id().equals(condition.equals())))
                .findFirst()
                .map(f -> condition)
                .orElse(null);
    }

    private static Text trim(Text text) {
        return text == null ? Text.EMPTY : text.trimmed();
    }

    private static BusinessRuleException invalid(String code, String message) {
        return new BusinessRuleException(code, message);
    }

    // ---------------------------------------------------------------- answers

    /**
     * Checks a submission against the form and returns the answers to keep. {@code systemValues} are a placed form's
     * built-in fields, already checked for format by the request they arrived in; errors for them are keyed by their
     * own name, errors for the form's questions by {@code answers.<id>}.
     */
    public static List<Answer> validate(FormContent content, Map<String, Object> raw, Map<String, String> systemValues) {
        Map<String, Object> given = raw == null ? Map.of() : raw;
        if (given.size() > MAX_RAW_ANSWERS) {
            throw new BusinessRuleException("form_too_many_answers", "Too many answers");
        }
        Map<String, String> errors = new LinkedHashMap<>();
        Map<String, Object> accepted = new HashMap<>();
        List<Answer> answers = new ArrayList<>();
        for (Field field : content.fields()) {
            if (field.type() == FieldType.STATEMENT || field.hidden()) {
                continue;
            }
            if (field.system() != null) {
                String value = systemValues.get(field.system());
                boolean blank = value == null || value.isBlank();
                if (blank && field.required()) {
                    errors.put(field.system(), "This is required");
                } else if (!blank && !Placement.SECRET.contains(field.system())) {
                    answers.add(new Answer(field.system(), labelOf(field), field.type(), value.trim(), value.trim(), true));
                }
                continue;
            }
            if (!conditionMet(field.showIf(), accepted)) {
                continue;
            }
            String key = "answers." + field.id();
            Object value;
            try {
                value = parse(field, given.get(field.id()));
            } catch (IllegalArgumentException e) {
                errors.put(key, e.getMessage());
                continue;
            }
            if (value == null) {
                if (field.required()) {
                    errors.put(key, field.type() == FieldType.CONSENT ? "Please tick to agree" : "This question needs an answer");
                }
                continue;
            }
            accepted.put(field.id(), value);
            answers.add(new Answer(field.id(), labelOf(field), field.type(), value, display(field, value), false));
        }
        if (!errors.isEmpty()) {
            throw new FieldErrorsException(errors);
        }
        return answers;
    }

    /** Which built-in fields a placed form hides; their values are dropped rather than stored. */
    public static Set<String> hiddenSystemFields(FormContent content) {
        return content.fields().stream().filter(f -> f.system() != null && f.hidden()).map(Field::system).collect(Collectors.toSet());
    }

    static String labelOf(Field field) {
        String label = field.labelOrEmpty().english();
        return label.isEmpty() && field.system() != null ? SYSTEM_LABELS.getOrDefault(field.system(), field.system()) : label;
    }

    private static boolean conditionMet(Condition condition, Map<String, Object> accepted) {
        if (condition == null) {
            return true;
        }
        Object source = accepted.get(condition.field());
        if (source instanceof Collection<?> list) {
            return list.contains(condition.equals());
        }
        return source != null && condition.equals().equals(String.valueOf(source));
    }

    private static Object parse(Field field, Object raw) {
        if (raw == null) {
            return null;
        }
        return switch (field.type()) {
            case SHORT_TEXT, LONG_TEXT -> {
                String text = text(raw);
                int limit = field.max() != null ? field.max().intValue() : field.type() == FieldType.SHORT_TEXT ? 300 : 4000;
                if (text != null && text.length() > limit) {
                    throw new IllegalArgumentException("Keep it under " + limit + " characters");
                }
                yield text;
            }
            case EMAIL -> {
                String text = text(raw);
                if (text != null && (text.length() > 160 || !EMAIL.matcher(text).matches())) {
                    throw new IllegalArgumentException("Enter a valid email address");
                }
                yield text;
            }
            case PHONE -> {
                String text = text(raw);
                if (text != null && !PHONE.matcher(text).matches()) {
                    throw new IllegalArgumentException("Enter a valid phone number");
                }
                yield text;
            }
            case NUMBER -> {
                BigDecimal number = number(raw);
                if (number != null && field.min() != null && number.compareTo(BigDecimal.valueOf(field.min())) < 0) {
                    throw new IllegalArgumentException("Enter " + plain(field.min()) + " or more");
                }
                if (number != null && field.max() != null && number.compareTo(BigDecimal.valueOf(field.max())) > 0) {
                    throw new IllegalArgumentException("Enter " + plain(field.max()) + " or less");
                }
                yield number;
            }
            case DATE -> {
                String text = text(raw);
                if (text == null) {
                    yield null;
                }
                try {
                    yield LocalDate.parse(text).toString();
                } catch (DateTimeParseException e) {
                    throw new IllegalArgumentException("Pick a date");
                }
            }
            case SINGLE_CHOICE, DROPDOWN -> {
                String id = text(raw);
                if (id != null && field.optionsOrEmpty().stream().noneMatch(o -> o.id().equals(id))) {
                    throw new IllegalArgumentException("Pick one of the choices");
                }
                yield id;
            }
            case MULTI_CHOICE -> {
                if (!(raw instanceof Collection<?> list)) {
                    throw new IllegalArgumentException("Pick from the choices");
                }
                Set<String> valid = field.optionsOrEmpty().stream().map(Option::id).collect(Collectors.toSet());
                LinkedHashSet<String> picked = new LinkedHashSet<>();
                for (Object item : list) {
                    String id = Objects.toString(item, "");
                    if (!valid.contains(id)) {
                        throw new IllegalArgumentException("Pick from the choices");
                    }
                    picked.add(id);
                }
                if (picked.isEmpty()) {
                    yield null;
                }
                if (field.min() != null && picked.size() < field.min()) {
                    throw new IllegalArgumentException("Pick at least " + field.min().intValue());
                }
                if (field.max() != null && picked.size() > field.max()) {
                    throw new IllegalArgumentException("Pick at most " + field.max().intValue());
                }
                yield List.copyOf(picked);
            }
            case RATING -> {
                BigDecimal number = number(raw);
                int scale = field.max() == null ? 5 : field.max().intValue();
                if (number == null) {
                    yield null;
                }
                if (number.stripTrailingZeros().scale() > 0 || number.intValue() < 1 || number.intValue() > scale) {
                    throw new IllegalArgumentException("Pick from 1 to " + scale);
                }
                yield number.intValue();
            }
            case YES_NO -> {
                String text = raw instanceof Boolean b ? (b ? "yes" : "no") : text(raw);
                if (text != null && !text.equals("yes") && !text.equals("no")) {
                    throw new IllegalArgumentException("Answer yes or no");
                }
                yield text;
            }
            case CONSENT -> Boolean.TRUE.equals(raw) || "true".equals(raw) ? Boolean.TRUE : null;
            case STATEMENT -> null;
        };
    }

    private static String text(Object raw) {
        if (raw instanceof String s) {
            String trimmed = s.trim();
            return trimmed.isEmpty() ? null : trimmed;
        }
        if (raw instanceof Number || raw instanceof Boolean) {
            return raw.toString();
        }
        throw new IllegalArgumentException("This answer isn't in the right form");
    }

    private static BigDecimal number(Object raw) {
        String text = raw instanceof Number n ? n.toString() : text(raw);
        if (text == null) {
            return null;
        }
        BigDecimal number;
        try {
            number = text.length() > 30 ? null : new BigDecimal(text.replace(",", ""));
        } catch (NumberFormatException e) {
            number = null;
        }
        if (number == null || number.abs().compareTo(LARGEST) > 0) {
            throw new IllegalArgumentException("Enter a number");
        }
        return number;
    }

    private static String plain(Double value) {
        return BigDecimal.valueOf(value).stripTrailingZeros().toPlainString();
    }

    /** The answer as the desk reads it: choices by their English wording. */
    static String display(Field field, Object value) {
        Map<String, String> labels = field.optionsOrEmpty().stream()
                .collect(Collectors.toMap(Option::id, o -> o.label().english(), (a, b) -> a));
        return switch (field.type()) {
            case SINGLE_CHOICE, DROPDOWN -> labels.getOrDefault(String.valueOf(value), String.valueOf(value));
            case MULTI_CHOICE -> ((Collection<?>) value).stream()
                    .map(id -> labels.getOrDefault(String.valueOf(id), String.valueOf(id)))
                    .collect(Collectors.joining(", "));
            case YES_NO -> "yes".equals(value) ? "Yes" : "No";
            case CONSENT -> "Agreed";
            case RATING -> value + " / " + (field.max() == null ? 5 : field.max().intValue());
            case NUMBER -> ((BigDecimal) value).stripTrailingZeros().toPlainString();
            default -> String.valueOf(value);
        };
    }
}
