package com.mittimoney.lead.application;

import com.mittimoney.lead.domain.Lead;
import com.mittimoney.lead.domain.LeadRepository;
import com.mittimoney.lead.domain.LeadStatus;
import com.mittimoney.lead.domain.LeadType;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.RateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LeadService {

    private final LeadRepository leadRepository;
    private final RateLimiter rateLimiter;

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
        Lead lead = leadRepository.findById(id).orElseThrow(() -> new NotFoundException("Lead"));
        lead.changeStatus(status);
        return lead;
    }
}
