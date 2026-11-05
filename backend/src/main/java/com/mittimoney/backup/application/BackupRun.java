package com.mittimoney.backup.application;

import java.time.Instant;
import java.util.UUID;

/** One backup attempt. {@code stage} is set while it runs: DUMPING, UPLOADING or PRUNING. */
public record BackupRun(UUID id, Trigger trigger, Status status, String stage, Instant startedAt, Instant finishedAt,
                        UUID triggeredBy, String triggeredByName, String bucket, String objectKey, Long sizeBytes,
                        Integer pruned, String error) {

    public enum Trigger { SCHEDULED, MANUAL }

    public enum Status { RUNNING, SUCCEEDED, FAILED }
}
