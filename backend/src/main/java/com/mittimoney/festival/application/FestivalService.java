package com.mittimoney.festival.application;

import com.mittimoney.festival.domain.FestivalSettings;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.security.AuthenticatedUser;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.json.JsonMapper;

import java.sql.Timestamp;
import java.time.Clock;

/** Festival looks: one JSON row, read on every page load, so it's kept in memory and dropped when an admin saves. */
@Service
@RequiredArgsConstructor
public class FestivalService {

    private final JdbcClient jdbc;
    private final JsonMapper jsonMapper;
    private final AuditService auditService;
    private final Clock clock;

    private volatile FestivalSettings cached;

    @Transactional(readOnly = true)
    public FestivalSettings current() {
        FestivalSettings settings = cached;
        if (settings == null) {
            String json = jdbc.sql("SELECT content::text FROM festival_settings WHERE id = 1").query(String.class).single();
            settings = jsonMapper.readValue(json, FestivalSettings.class);
            cached = settings;
        }
        return settings;
    }

    @Transactional
    public FestivalSettings save(AuthenticatedUser admin, FestivalSettings settings) {
        jdbc.sql("UPDATE festival_settings SET content = ?::jsonb, updated_at = ?, updated_by = ? WHERE id = 1")
                .params(jsonMapper.writeValueAsString(settings), Timestamp.from(clock.instant()), admin.id())
                .update();
        long off = settings.festivals().values().stream().filter(f -> !f.enabled()).count();
        auditService.record(admin, "FESTIVALS_UPDATED", "FestivalSettings", 1,
                (settings.enabled() ? "on" : "off") + ", " + off + " festival(s) switched off");
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                cached = null;
            }
        });
        return settings;
    }
}
