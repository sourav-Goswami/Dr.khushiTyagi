package com.mittimoney.shared.audit;

import com.mittimoney.shared.security.AuthenticatedUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditEventRepository repository;

    /** Records an event inside the caller's transaction so it commits (or rolls back) with the change. */
    @Transactional
    public void record(AuthenticatedUser actor, String action, String entityType, Object entityId, String detail) {
        UUID actorId = actor == null ? null : actor.id();
        String actorEmail = actor == null ? "system" : actor.email();
        repository.save(new AuditEvent(actorId, actorEmail, action, entityType,
                entityId == null ? null : entityId.toString(), detail));
    }
}
