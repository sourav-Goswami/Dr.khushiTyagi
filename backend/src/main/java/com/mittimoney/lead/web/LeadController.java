package com.mittimoney.lead.web;

import com.mittimoney.form.application.FormService;
import com.mittimoney.form.domain.Answer;
import com.mittimoney.lead.application.LeadService;
import com.mittimoney.lead.domain.Lead;
import com.mittimoney.lead.domain.LeadChannel;
import com.mittimoney.lead.domain.LeadOutcome;
import com.mittimoney.lead.domain.LeadStatus;
import com.mittimoney.lead.domain.LeadType;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.security.ClientIp;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import com.mittimoney.user.web.UserRequests;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class LeadController {

    private final LeadService leadService;
    private final FormService formService;

    @PostMapping("/api/public/leads")
    @ResponseStatus(HttpStatus.CREATED)
    public void capture(@Valid @RequestBody CaptureLead request, HttpServletRequest http) {
        leadService.capture(ClientIp.of(http), request.name(), request.email(), request.phone(), request.message(), request.type(),
                request.answers(), request.locale());
    }

    @GetMapping("/api/manage/leads")
    public PageResponse<LeadResponse> list(@RequestParam(required = false) LeadStatus status,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size) {
        Page<Lead> leads = leadService.list(status, PageRequests.newestFirst(page, size));
        Map<UUID, FormService.LeadAnswers> answers = formService.answersForLeads(leads.map(Lead::getId).getContent());
        return PageResponse.of(leads, lead -> LeadResponse.from(lead, answers.get(lead.getId())));
    }

    @PatchMapping("/api/manage/leads/{id}")
    public LeadResponse changeStatus(@PathVariable UUID id, @Valid @RequestBody ChangeStatus request) {
        return withAnswers(leadService.changeStatus(id, request.status()));
    }

    /** Closes the lead with a report of what happened; on a closed lead it replaces the report. */
    @PutMapping("/api/manage/leads/{id}/closing-report")
    public LeadResponse close(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                              @Valid @RequestBody ClosingReportRequest request) {
        return withAnswers(leadService.close(actor, id, request.outcome(), request.channel(), request.note(), request.followUpOn()));
    }

    public record CaptureLead(@NotBlank @Size(max = 120) String name,
                              @NotBlank @Email @Size(max = 160) String email,
                              @Pattern(regexp = UserRequests.PHONE_PATTERN, message = "Enter a valid phone number") String phone,
                              @Size(max = 2000) String message,
                              @NotNull LeadType type,
                              @Size(max = 80) Map<String, Object> answers,
                              @Pattern(regexp = "^(en|hi)$") String locale) {
    }

    private LeadResponse withAnswers(Lead lead) {
        return LeadResponse.from(lead, formService.answersForLeads(List.of(lead.getId())).get(lead.getId()));
    }

    public record ChangeStatus(@NotNull LeadStatus status) {
    }

    public record ClosingReportRequest(@NotNull LeadOutcome outcome, @NotNull LeadChannel channel,
                                       @NotBlank @Size(max = 2000) String note, LocalDate followUpOn) {
    }

    public record ClosingReport(LeadOutcome outcome, LeadChannel channel, String note, LocalDate followUpOn,
                                Instant closedAt, String closedBy) {
    }

    /** The form a lead came through and the answers beyond the lead's own fields. */
    public record FormAnswers(UUID formId, String title, List<Answer> answers) {
    }

    /**
     * {@code closingReport} is absent on leads never closed with one; a reopened lead still shows its last report.
     * {@code form} is present when the person answered extra questions.
     */
    public record LeadResponse(UUID id, String name, String email, String phone, String message, LeadType type,
                               LeadStatus status, Instant createdAt, ClosingReport closingReport, FormAnswers form) {

        static LeadResponse from(Lead lead, FormService.LeadAnswers answers) {
            List<Answer> extra = answers == null ? List.of() : answers.answers().stream().filter(a -> !a.system()).toList();
            FormAnswers form = extra.isEmpty() ? null : new FormAnswers(answers.formId(), answers.formTitle(), extra);
            ClosingReport report = lead.getCloseOutcome() == null ? null : new ClosingReport(lead.getCloseOutcome(),
                    lead.getCloseChannel(), lead.getCloseNote(), lead.getFollowUpOn(), lead.getClosedAt(), lead.getClosedBy());
            return new LeadResponse(lead.getId(), lead.getName(), lead.getEmail(), lead.getPhone(), lead.getMessage(),
                    lead.getType(), lead.getStatus(), lead.getCreatedAt(), report, form);
        }
    }
}
