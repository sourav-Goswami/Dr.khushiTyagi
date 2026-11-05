package com.mittimoney.shared.audit;

import java.time.Instant;
import java.util.UUID;

public record AuditEventResponse(UUID id, String actorEmail, String action, String entityType, String entityId,
                                 String detail, Instant createdAt) {

    public static AuditEventResponse from(AuditEvent event) {
        return new AuditEventResponse(event.getId(), event.getActorEmail(), event.getAction(), event.getEntityType(),
                event.getEntityId(), event.getDetail(), event.getCreatedAt());
    }
}
