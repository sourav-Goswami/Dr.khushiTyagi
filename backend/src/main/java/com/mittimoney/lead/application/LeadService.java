package com.mittimoney.lead.application;

import com.mittimoney.form.application.FormService;
import com.mittimoney.form.domain.Placement;
import com.mittimoney.lead.domain.Lead;
import com.mittimoney.lead.domain.LeadChannel;
import com.mittimoney.lead.domain.LeadOutcome;
import com.mittimoney.lead.domain.LeadRepository;
import com.mittimoney.lead.domain.LeadStatus;
import com.mittimoney.lead.domain.LeadType;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.security.RateLimiter;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LeadService {

    private final LeadRepository leadRepository;
    private final RateLimiter rateLimiter;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final FormService formService;
    private final Clock clock;

    /**
     * A request from the home page. A call request follows the Request a call form built in Admin → Forms: which of its
     * optional fields are required or hidden, and any extra questions, whose answers are kept with the lead.
     */
    @Transactional
    public Lead capture(String clientIp, String name, String email, String phone, String message, LeadType type,
                        Map<String, Object> answers, String locale) {
        rateLimiter.check("lead:" + clientIp, 5, Duration.ofHours(1));
        if (type != LeadType.CALLBACK) {
            return leadRepository.save(new Lead(name.trim(), email.trim(), phone, message, type));
        }
        Map<String, String> system = new HashMap<>();
        system.put("name", name);
        system.put("email", email);
        system.put("phone", phone);
        system.put("message", message);
        FormService.Checked checked = formService.check(Placement.CALLBACK, answers, system);
        String keptPhone = checked.hidden().contains("phone") || phone == null || phone.isBlank() ? null : phone.trim();
        String keptMessage = checked.hidden().contains("message") || message == null || message.isBlank() ? null : message.trim();
        // Written now: the answers that follow point at it.
        Lead lead = leadRepository.saveAndFlush(new Lead(name.trim(), email.trim(), keptPhone, keptMessage, type));
        formService.record(checked.formId(), checked.answers(), lead.getId(), null, locale);
        return lead;
    }

    /** A lead from a shared form set to add its responses to Leads; the form's own limiter already applied. */
    @Transactional
    public Lead fromForm(String name, String email, String phone, String message) {
        return leadRepository.saveAndFlush(new Lead(name.trim(), email.trim(), phone, message, LeadType.FORM));
    }

    @Transactional(readOnly = true)
    public Page<Lead> list(LeadStatus status, Pageable pageable) {
        return status == null ? leadRepository.findAllBy(pageable) : leadRepository.findByStatus(status, pageable);
    }

    @Transactional
    public Lead changeStatus(UUID id, LeadStatus status) {
        if (status == LeadStatus.CLOSED) {
            throw new BusinessRuleException("lead_report_required", "Closing a lead needs a report of what happened");
        }
        Lead lead = find(id);
        lead.changeStatus(status);
        return lead;
    }

    /** Closes a lead, or corrects the report on one already closed. The audit log keeps every earlier version. */
    @Transactional
    public Lead close(AuthenticatedUser actor, UUID id, LeadOutcome outcome, LeadChannel channel, String note, LocalDate followUpOn) {
        Lead lead = find(id);
        String closedBy = userRepository.findById(actor.id()).map(User::getFullName).orElse(actor.email());
        String trimmed = note.trim();
        lead.close(outcome, channel, trimmed, followUpOn, closedBy, clock.instant());
        String detail = outcome + " via " + channel + ": " + trimmed;
        auditService.record(actor, "LEAD_CLOSED", "Lead", id, detail.length() > 1000 ? detail.substring(0, 1000) : detail);
        return lead;
    }

    private Lead find(UUID id) {
        return leadRepository.findById(id).orElseThrow(() -> new NotFoundException("Lead"));
    }
}
