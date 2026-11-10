package com.mittimoney.form.application;

import com.mittimoney.form.domain.Answer;
import com.mittimoney.form.domain.FormContent;
import com.mittimoney.form.domain.FormStatus;
import com.mittimoney.lead.application.LeadService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.RateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/** Someone answering a shared form (one opened from its link). */
@Service
@RequiredArgsConstructor
public class FormSubmissionService {

    private static final int MAX_PER_HOUR = 12;

    private final FormService formService;
    private final LeadService leadService;
    private final RateLimiter rateLimiter;

    /** {@code leadId} is set when the form adds its responses to Leads. */
    public record Receipt(UUID responseId, UUID leadId) {
    }

    @Transactional
    public Receipt submit(String clientIp, String slug, Map<String, Object> answers, String locale) {
        rateLimiter.check("form:" + clientIp, MAX_PER_HOUR, Duration.ofHours(1));
        FormService.Form form = formService.published(slug).orElseThrow(() -> new NotFoundException("Form"));
        if (form.status() != FormStatus.OPEN) {
            throw new BusinessRuleException("form_closed", "This form is no longer taking responses");
        }
        FormContent content = form.content();
        List<Answer> accepted = FormRules.validate(content, answers, Map.of());
        if (accepted.isEmpty()) {
            throw new BusinessRuleException("form_empty", "Answer at least one question before sending");
        }
        UUID leadId = null;
        if (content.settings().createLead()) {
            String name = contact(content, accepted, "name");
            String email = contact(content, accepted, "email");
            if (name != null && email != null) {
                String title = content.title().english();
                leadId = leadService.fromForm(name.length() > 120 ? name.substring(0, 120) : name, email,
                        contact(content, accepted, "phone"), "Answered the form “" + title + "”").getId();
            }
        }
        return new Receipt(formService.record(form.id(), accepted, leadId, null, locale), leadId);
    }

    private static String contact(FormContent content, List<Answer> answers, String role) {
        return content.fields().stream()
                .filter(f -> role.equals(f.contact()))
                .findFirst()
                .flatMap(f -> answers.stream().filter(a -> a.field().equals(f.id())).findFirst())
                .map(a -> Objects.toString(a.value(), null))
                .orElse(null);
    }
}
