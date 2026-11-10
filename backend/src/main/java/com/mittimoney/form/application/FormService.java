package com.mittimoney.form.application;

import com.mittimoney.form.domain.Answer;
import com.mittimoney.form.domain.FormContent;
import com.mittimoney.form.domain.FormStatus;
import com.mittimoney.form.domain.Placement;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.ConflictException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.util.IndianTime;
import com.mittimoney.shared.util.Slugs;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * Forms and their responses. The public side reads a form on every visit to the home page and sign-up, so published
 * forms are kept in memory and forgotten whenever an admin changes one.
 */
@Service
@RequiredArgsConstructor
public class FormService {

    public static final int TREND_DAYS = 14;
    private static final Pattern SLUG = Pattern.compile("^[a-z0-9]+(?:-[a-z0-9]+)*$");
    private static final int EXPORT_LIMIT = 5000;
    private static final TypeReference<List<Answer>> ANSWERS = new TypeReference<>() {
    };

    private final JdbcClient jdbc;
    private final JsonMapper jsonMapper;
    private final AuditService auditService;
    private final Clock clock;

    private final Map<String, Form> cache = new ConcurrentHashMap<>();

    public record Form(UUID id, String slug, Placement placement, FormStatus status, FormContent content,
                       Instant createdAt, Instant updatedAt, long version) {
    }

    /** A form with how much it's been used: total responses, the latest one, and a count per day for the last two weeks. */
    public record Summary(Form form, long responses, Instant lastResponseAt, List<Integer> trend) {
    }

    public record StoredResponse(UUID id, List<Answer> answers, UUID leadId, UUID userId, String locale, Instant createdAt) {
    }

    /** What someone answered on a form that also made them a lead. */
    public record LeadAnswers(UUID formId, String formTitle, List<Answer> answers) {
    }

    // ---------------------------------------------------------------- public

    /** A placed form as the site shows it. Placed forms always exist (seeded), and are always live. */
    @Transactional(readOnly = true)
    public Form placed(Placement placement) {
        return cached("placement:" + placement, () -> jdbc
                        .sql(SELECT + " WHERE placement = ?").param(placement.name()).query(this::form).optional())
                .orElseThrow(() -> new NotFoundException("Form"));
    }

    /** A shared form, unless it's still a draft. */
    @Transactional(readOnly = true)
    public Optional<Form> published(String slug) {
        if (slug == null || slug.length() > 80 || !SLUG.matcher(slug).matches()) {
            return Optional.empty();
        }
        return cached("slug:" + slug, () -> jdbc
                        .sql(SELECT + " WHERE slug = ? AND placement IS NULL AND status <> 'DRAFT'").param(slug)
                        .query(this::form).optional());
    }

    /** Checks a placed form's answers; the built-in fields come from the request itself. */
    @Transactional(readOnly = true)
    public Checked check(Placement placement, Map<String, Object> answers, Map<String, String> systemValues) {
        Form form = placed(placement);
        return new Checked(form.id(), FormRules.validate(form.content(), answers, systemValues),
                FormRules.hiddenSystemFields(form.content()));
    }

    /** Answers that passed, and which built-in fields the form hides (their values are not kept). */
    public record Checked(UUID formId, List<Answer> answers, java.util.Set<String> hidden) {
    }

    @Transactional
    public UUID record(UUID formId, List<Answer> answers, UUID leadId, UUID userId, String locale) {
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                        INSERT INTO form_responses (id, form_id, answers, lead_id, user_id, locale, created_at)
                        VALUES (?, ?, ?::jsonb, ?, ?, ?, ?)""")
                .params(id, formId, jsonMapper.writeValueAsString(answers), leadId, userId,
                        "hi".equals(locale) ? "hi" : "en", Timestamp.from(clock.instant()))
                .update();
        return id;
    }

    /** The extra answers behind each lead that came through a form, keyed by lead. */
    @Transactional(readOnly = true)
    public Map<UUID, LeadAnswers> answersForLeads(Collection<UUID> leadIds) {
        Map<UUID, LeadAnswers> result = new HashMap<>();
        if (leadIds.isEmpty()) {
            return result;
        }
        jdbc.sql("""
                        SELECT r.lead_id, r.form_id, f.content -> 'title' ->> 'en' AS title, r.answers::text AS answers
                        FROM form_responses r JOIN forms f ON f.id = r.form_id
                        WHERE r.lead_id = ANY (?) ORDER BY r.created_at""")
                .param(leadIds.toArray(UUID[]::new))
                .query((rs, n) -> result.put(rs.getObject("lead_id", UUID.class), new LeadAnswers(
                        rs.getObject("form_id", UUID.class), rs.getString("title"), answers(rs.getString("answers")))))
                .list();
        return result;
    }

    // ---------------------------------------------------------------- admin

    @Transactional(readOnly = true)
    public List<Summary> list() {
        LocalDate today = IndianTime.today(clock);
        LocalDate first = today.minusDays(TREND_DAYS - 1);
        Map<UUID, int[]> trends = new HashMap<>();
        jdbc.sql("""
                        SELECT form_id, (created_at AT TIME ZONE 'Asia/Kolkata')::date AS day, COUNT(*) AS n
                        FROM form_responses WHERE created_at >= ? GROUP BY 1, 2""")
                .param(Timestamp.from(IndianTime.startOf(first)))
                .query((rs, n) -> {
                    int index = (int) (rs.getDate("day").toLocalDate().toEpochDay() - first.toEpochDay());
                    if (index >= 0 && index < TREND_DAYS) {
                        trends.computeIfAbsent(rs.getObject("form_id", UUID.class), k -> new int[TREND_DAYS])[index] = rs.getInt("n");
                    }
                    return null;
                })
                .list();
        return jdbc.sql("""
                        SELECT f.*, f.content::text AS content_json,
                               (SELECT COUNT(*) FROM form_responses r WHERE r.form_id = f.id) AS responses,
                               (SELECT MAX(r.created_at) FROM form_responses r WHERE r.form_id = f.id) AS last_response
                        FROM forms f ORDER BY f.placement NULLS LAST, f.updated_at DESC""")
                .query((rs, n) -> {
                    Form form = form(rs, n);
                    Timestamp last = rs.getTimestamp("last_response");
                    int[] trend = trends.getOrDefault(form.id(), new int[TREND_DAYS]);
                    return new Summary(form, rs.getLong("responses"), last == null ? null : last.toInstant(),
                            Arrays.stream(trend).boxed().toList());
                })
                .list();
    }

    @Transactional(readOnly = true)
    public Form get(UUID id) {
        return jdbc.sql(SELECT + " WHERE id = ?").param(id).query(this::form).optional()
                .orElseThrow(() -> new NotFoundException("Form"));
    }

    @Transactional
    public Form create(AuthenticatedUser admin, FormContent content) {
        FormContent clean = FormRules.normalize(null, content);
        UUID id = UUID.randomUUID();
        String slug = freeSlug(Slugs.of(clean.title().english()), null);
        Timestamp now = Timestamp.from(clock.instant());
        jdbc.sql("""
                        INSERT INTO forms (id, slug, placement, status, content, created_at, updated_at, updated_by)
                        VALUES (?, ?, NULL, 'DRAFT', ?::jsonb, ?, ?, ?)""")
                .params(id, slug, json(clean), now, now, admin.id())
                .update();
        auditService.record(admin, "FORM_CREATED", "Form", id, clean.title().english());
        forgetAfterCommit();
        return get(id);
    }

    @Transactional
    public Form duplicate(AuthenticatedUser admin, UUID id) {
        Form source = get(id);
        if (source.placement() != null) {
            throw new BusinessRuleException("form_placed", "This form belongs to its place on the site and can't be copied");
        }
        FormContent content = source.content();
        FormContent.Text title = new FormContent.Text(trimTo(content.title().english() + " (copy)", 120), content.title().hi());
        return create(admin, new FormContent(title, content.description(), content.fields(), content.settings()));
    }

    @Transactional
    public Form update(AuthenticatedUser admin, UUID id, long version, String slug, FormStatus status, FormContent content) {
        Form current = get(id);
        if (current.version() != version) {
            throw new ConflictException("CONCURRENT_UPDATE", "Someone else saved this form a moment ago. Reload to see their changes.");
        }
        FormContent clean = FormRules.normalize(current.placement(), content);
        String newSlug = current.slug();
        FormStatus newStatus = FormStatus.OPEN;
        if (current.placement() == null) {
            newStatus = status == null ? current.status() : status;
            String wanted = slug == null || slug.isBlank() ? current.slug() : slug.trim().toLowerCase();
            if (wanted.length() < 3 || wanted.length() > 80 || !SLUG.matcher(wanted).matches()) {
                throw new BusinessRuleException("form_slug", "The link can use small letters, numbers and dashes (3–80)");
            }
            if (!wanted.equals(current.slug()) && !freeSlug(wanted, id).equals(wanted)) {
                throw new BusinessRuleException("form_slug_taken", "Another form already uses this link");
            }
            newSlug = wanted;
        }
        int updated = jdbc.sql("""
                        UPDATE forms SET slug = ?, status = ?, content = ?::jsonb, updated_at = ?, updated_by = ?, version = version + 1
                        WHERE id = ? AND version = ?""")
                .params(newSlug, newStatus.name(), json(clean), Timestamp.from(clock.instant()), admin.id(), id, version)
                .update();
        if (updated == 0) {
            throw new ConflictException("CONCURRENT_UPDATE", "Someone else saved this form a moment ago. Reload to see their changes.");
        }
        String detail = clean.title().english() + " · " + newStatus + " · " + clean.fields().size() + " question(s)";
        auditService.record(admin, "FORM_UPDATED", "Form", id, detail);
        forgetAfterCommit();
        return get(id);
    }

    @Transactional
    public void delete(AuthenticatedUser admin, UUID id) {
        Form form = get(id);
        if (form.placement() != null) {
            throw new BusinessRuleException("form_placed", "This form belongs to its place on the site and can't be deleted");
        }
        long responses = jdbc.sql("SELECT COUNT(*) FROM form_responses WHERE form_id = ?").param(id).query(Long.class).single();
        jdbc.sql("DELETE FROM forms WHERE id = ?").param(id).update();
        auditService.record(admin, "FORM_DELETED", "Form", id, form.content().title().english() + " with " + responses + " response(s)");
        forgetAfterCommit();
    }

    @Transactional(readOnly = true)
    public List<StoredResponse> responses(UUID formId) {
        get(formId);
        return jdbc.sql("""
                        SELECT id, answers::text AS answers, lead_id, user_id, locale, created_at FROM form_responses
                        WHERE form_id = ? ORDER BY created_at DESC LIMIT ?""")
                .params(formId, EXPORT_LIMIT)
                .query((rs, n) -> new StoredResponse(rs.getObject("id", UUID.class), answers(rs.getString("answers")),
                        rs.getObject("lead_id", UUID.class), rs.getObject("user_id", UUID.class), rs.getString("locale"),
                        rs.getTimestamp("created_at").toInstant()))
                .list();
    }

    @Transactional
    public void deleteResponse(AuthenticatedUser admin, UUID formId, UUID responseId) {
        int deleted = jdbc.sql("DELETE FROM form_responses WHERE id = ? AND form_id = ?").params(responseId, formId).update();
        if (deleted == 0) {
            throw new NotFoundException("Response");
        }
        auditService.record(admin, "FORM_RESPONSE_DELETED", "Form", formId, "Response " + responseId);
    }

    // ---------------------------------------------------------------- helpers

    private static final String SELECT = "SELECT f.*, f.content::text AS content_json FROM forms f";

    private Form form(ResultSet rs, int n) throws SQLException {
        String placement = rs.getString("placement");
        return new Form(rs.getObject("id", UUID.class), rs.getString("slug"),
                placement == null ? null : Placement.valueOf(placement), FormStatus.valueOf(rs.getString("status")),
                jsonMapper.readValue(rs.getString("content_json"), FormContent.class),
                rs.getTimestamp("created_at").toInstant(), rs.getTimestamp("updated_at").toInstant(), rs.getLong("version"));
    }

    /** Only forms that exist are remembered, so made-up links can't fill the memory. */
    private Optional<Form> cached(String key, java.util.function.Supplier<Optional<Form>> load) {
        Form hit = cache.get(key);
        if (hit != null) {
            return Optional.of(hit);
        }
        Optional<Form> loaded = load.get();
        loaded.ifPresent(form -> cache.put(key, form));
        return loaded;
    }

    private List<Answer> answers(String json) {
        return jsonMapper.readValue(json, ANSWERS);
    }

    private String json(FormContent content) {
        return jsonMapper.writeValueAsString(content);
    }

    /** {@code wanted}, or {@code wanted-2}, {@code -3}… whichever no other form uses. */
    private String freeSlug(String wanted, UUID self) {
        String base = trimTo(wanted.isBlank() ? "form" : wanted, 70).replaceAll("-+$", "");
        if (base.length() < 3) {
            base = (base + "-form").replaceAll("^-", "");
        }
        List<String> taken = new ArrayList<>(jdbc.sql("SELECT slug FROM forms WHERE slug LIKE ? AND id IS DISTINCT FROM ?")
                .params(base + "%", self).query(String.class).list());
        if (!taken.contains(base)) {
            return base;
        }
        for (int i = 2; ; i++) {
            String candidate = base + "-" + i;
            if (!taken.contains(candidate)) {
                return candidate;
            }
        }
    }

    private static String trimTo(String text, int max) {
        return text.length() > max ? text.substring(0, max) : text;
    }

    private void forgetAfterCommit() {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                cache.clear();
            }
        });
    }
}
