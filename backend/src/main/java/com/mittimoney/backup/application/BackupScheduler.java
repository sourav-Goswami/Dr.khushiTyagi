package com.mittimoney.backup.application;

import com.mittimoney.shared.util.IndianTime;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Checks once a minute whether the backup schedule set in the admin console says it's time. */
@Component
@RequiredArgsConstructor
public class BackupScheduler {

    private final BackupService backupService;

    @Scheduled(cron = "15 * * * * *", zone = IndianTime.ZONE_ID)
    void tick() {
        backupService.runScheduledIfDue();
    }
}
