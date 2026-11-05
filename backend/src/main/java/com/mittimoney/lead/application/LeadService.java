package com.mittimoney.lead.application;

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
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LeadService {

    private final LeadRepository leadRepository;
    private final RateLimiter rateLimiter;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final Clock clock;

    @Transactional
    public Lead capture(String clientIp, String name, String email, String phone, String message, LeadType type) {
        rateLimiter.check("lead:" + clientIp, 5, Duration.ofHours(1));
        return leadRepository.save(new Lead(name.trim(), email.trim(), phone, message, type));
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
