-- =====================================================================
-- Database backups run by the API (they used to be a sidecar container):
-- the schedule and where copies go are set in the admin console, and
-- every run — nightly or "Back up now" — is recorded.
-- =====================================================================

-- One row: the backup schedule and destination. A null bucket means the
-- bucket the site's files use (STORAGE_BUCKET).
CREATE TABLE backup_settings (
    id          SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    enabled     BOOLEAN      NOT NULL DEFAULT TRUE,
    run_at      TIME         NOT NULL DEFAULT '03:00',
    -- Days of the week it runs, Monday = bit 0 … Sunday = bit 6.
    days_mask   SMALLINT     NOT NULL DEFAULT 127 CHECK (days_mask BETWEEN 1 AND 127),
    bucket      VARCHAR(63),
    prefix      VARCHAR(200) NOT NULL DEFAULT 'backups/',
    keep_count  INT          NOT NULL DEFAULT 30 CHECK (keep_count BETWEEN 1 AND 365),
    updated_at  TIMESTAMPTZ,
    updated_by  UUID REFERENCES users (id)
);

INSERT INTO backup_settings (id) VALUES (1);

CREATE TABLE backup_runs (
    id            UUID PRIMARY KEY,
    trigger       VARCHAR(12)  NOT NULL CHECK (trigger IN ('SCHEDULED', 'MANUAL')),
    status        VARCHAR(12)  NOT NULL CHECK (status IN ('RUNNING', 'SUCCEEDED', 'FAILED')),
    -- While running: DUMPING, UPLOADING or PRUNING.
    stage         VARCHAR(12),
    started_at    TIMESTAMPTZ  NOT NULL,
    finished_at   TIMESTAMPTZ,
    triggered_by  UUID REFERENCES users (id),
    bucket        VARCHAR(63),
    object_key    VARCHAR(400),
    size_bytes    BIGINT,
    pruned        INT,
    error         TEXT
);

CREATE INDEX backup_runs_started_idx ON backup_runs (started_at DESC);
