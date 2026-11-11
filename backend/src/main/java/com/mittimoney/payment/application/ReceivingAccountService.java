package com.mittimoney.payment.application;

import com.mittimoney.payment.domain.ReceivingAccount;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.ConflictException;
import com.mittimoney.shared.security.AuthenticatedUser;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * The account investors pay into. Changing it redirects every bank transfer from then on, so each change is checked
 * against the version the admin started from and recorded in the audit trail with the old and new account.
 */
@Service
@RequiredArgsConstructor
public class ReceivingAccountService {

    private final JdbcClient jdbc;
    private final AuditService auditService;
    private final Clock clock;

    /** The account, when and by whom it was last changed. */
    public record Current(ReceivingAccount account, Instant updatedAt, String updatedBy) {
    }

    @Transactional(readOnly = true)
    public ReceivingAccount account() {
        return current().account();
    }

    @Transactional(readOnly = true)
    public Current current() {
        return jdbc.sql("""
                        SELECT r.account_name, r.account_number, r.ifsc, r.bank_name, r.branch, r.updated_at, u.full_name
                        FROM receiving_account r LEFT JOIN users u ON u.id = r.updated_by
                        WHERE r.id = 1""")
                .query((rs, n) -> new Current(
                        new ReceivingAccount(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5)),
                        rs.getTimestamp(6).toInstant(), rs.getString(7)))
                .single();
    }

    /**
     * @param basedOn when the account the admin edited was last changed; a different value means someone else changed it
     *                since, and their change must not be silently overwritten
     */
    @Transactional
    public Current save(AuthenticatedUser admin, ReceivingAccount account, Instant basedOn) {
        Current before = current();
        // Postgres keeps microseconds; the browser round-trips milliseconds.
        if (basedOn == null || !before.updatedAt().truncatedTo(ChronoUnit.MILLIS).equals(basedOn.truncatedTo(ChronoUnit.MILLIS))) {
            throw new ConflictException("CONCURRENT_UPDATE", "Someone else changed the account a moment ago. Reload to see it.");
        }
        if (before.account().equals(account)) {
            return before;
        }
        jdbc.sql("""
                        UPDATE receiving_account SET account_name = ?, account_number = ?, ifsc = ?, bank_name = ?, branch = ?,
                            updated_at = ?, updated_by = ?
                        WHERE id = 1""")
                .params(account.accountName(), account.accountNumber(), account.ifsc(), account.bankName(), account.branch(),
                        Timestamp.from(clock.instant()), admin.id())
                .update();
        auditService.record(admin, "RECEIVING_ACCOUNT_CHANGED", "ReceivingAccount", 1,
                "%s → %s".formatted(before.account().summary(), account.summary()));
        return current();
    }
}
