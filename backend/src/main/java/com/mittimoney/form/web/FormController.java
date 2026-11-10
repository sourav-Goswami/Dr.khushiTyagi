package com.mittimoney.form.web;

import com.mittimoney.form.application.FormService;
import com.mittimoney.form.application.FormSubmissionService;
import com.mittimoney.form.domain.FieldType;
import com.mittimoney.form.domain.FormContent;
import com.mittimoney.form.domain.FormStatus;
import com.mittimoney.form.domain.Placement;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.security.ClientIp;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Forms on the site and by link (public), and Admin → Forms. */
@RestController
@RequiredArgsConstructor
public class FormController {

    private final FormService formService;
    private final FormSubmissionService submissionService;

    // ---------------------------------------------------------------- public

    /** The form at a place on the site ({@code CALLBACK}, {@code SIGNUP}). */
    @GetMapping("/api/public/forms/placed/{placement}")
    public ResponseEntity<PublicForm> placed(@PathVariable Placement placement) {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic())
                .body(PublicForm.from(formService.placed(placement)));
    }

    @GetMapping("/api/public/forms/{slug}")
    public ResponseEntity<PublicForm> published(@PathVariable String slug) {
        FormService.Form form = formService.published(slug).orElseThrow(() -> new NotFoundException("Form"));
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic()).body(PublicForm.from(form));
    }

    @PostMapping("/api/public/forms/{slug}/responses")
    @ResponseStatus(HttpStatus.CREATED)
    public void submit(@PathVariable String slug, @Valid @RequestBody Submission request, HttpServletRequest http) {
        // A filled-in "website" box is a bot that fills every field; it gets the same answer, and nothing is kept.
        if (request.website() != null && !request.website().isBlank()) {
            return;
        }
        submissionService.submit(ClientIp.of(http), slug, request.answers(), request.locale());
    }

    // ---------------------------------------------------------------- admin

    @GetMapping("/api/admin/forms")
    public List<FormSummary> list() {
        return formService.list().stream().map(FormSummary::from).toList();
    }

    @PostMapping("/api/admin/forms")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminForm create(@AuthenticationPrincipal AuthenticatedUser admin, @Valid @RequestBody FormContent content) {
        return AdminForm.from(formService.create(admin, content));
    }

    @GetMapping("/api/admin/forms/{id}")
    public AdminForm get(@PathVariable UUID id) {
        return AdminForm.from(formService.get(id));
    }

    @PutMapping("/api/admin/forms/{id}")
    public AdminForm update(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable UUID id,
                            @Valid @RequestBody UpdateForm request) {
        return AdminForm.from(formService.update(admin, id, request.version(), request.slug(), request.status(), request.content()));
    }

    @PostMapping("/api/admin/forms/{id}/duplicate")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminForm duplicate(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable UUID id) {
        return AdminForm.from(formService.duplicate(admin, id));
    }

    @DeleteMapping("/api/admin/forms/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable UUID id) {
        formService.delete(admin, id);
    }

    /** Newest first, up to the latest 5,000 — enough for the summary charts and a spreadsheet export. */
    @GetMapping("/api/admin/forms/{id}/responses")
    public List<FormService.StoredResponse> responses(@PathVariable UUID id) {
        return formService.responses(id);
    }

    @DeleteMapping("/api/admin/forms/{id}/responses/{responseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteResponse(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable UUID id, @PathVariable UUID responseId) {
        formService.deleteResponse(admin, id, responseId);
    }

    // ---------------------------------------------------------------- shapes

    public record Submission(@Size(max = 80) Map<String, Object> answers,
                             @Pattern(regexp = "^(en|hi)$") String locale,
                             @Size(max = 200) String website) {
    }

    public record UpdateForm(long version, @Size(max = 80) String slug, FormStatus status, @NotNull @Valid FormContent content) {
    }

    public record PublicForm(String slug, Placement placement, FormStatus status, FormContent content) {
        static PublicForm from(FormService.Form form) {
            return new PublicForm(form.slug(), form.placement(), form.status(), form.content());
        }
    }

    public record AdminForm(UUID id, String slug, Placement placement, FormStatus status, FormContent content,
                            Instant createdAt, Instant updatedAt, long version) {
        static AdminForm from(FormService.Form f) {
            return new AdminForm(f.id(), f.slug(), f.placement(), f.status(), f.content(), f.createdAt(), f.updatedAt(), f.version());
        }
    }

    public record FormSummary(UUID id, String slug, Placement placement, FormStatus status, FormContent.Text title,
                              String theme, int questions, long responses, Instant lastResponseAt, List<Integer> trend,
                              Instant updatedAt) {
        static FormSummary from(FormService.Summary s) {
            FormService.Form f = s.form();
            int questions = (int) f.content().fields().stream().filter(x -> x.type() != FieldType.STATEMENT).count();
            return new FormSummary(f.id(), f.slug(), f.placement(), f.status(), f.content().title(), f.content().settings().theme(),
                    questions, s.responses(), s.lastResponseAt(), s.trend(), f.updatedAt());
        }
    }
}
