-- =====================================================================
-- Rental income accrues daily instead of being declared each quarter.
-- Each night every holder is credited their share of the previous day's
-- net rent; investors withdraw the balance to their verified bank account.
-- Exit proceeds are still paid through distributions.
-- =====================================================================

DELETE FROM distributions WHERE type = 'RENTAL';
ALTER TABLE distributions DROP CONSTRAINT distributions_type_check;
ALTER TABLE distributions ADD CONSTRAINT distributions_type_check CHECK (type IN ('EXIT'));

-- A holding earns from the day after its first units were allotted.
UPDATE holdings h
SET created_at = f.first_allotted_at
FROM (SELECT investor_id, property_id, MIN(decided_at) AS first_allotted_at
      FROM investments
      WHERE status = 'CONFIRMED'
      GROUP BY investor_id, property_id) f
WHERE f.investor_id = h.investor_id
  AND f.property_id = h.property_id
  AND f.first_allotted_at < h.created_at;

CREATE TABLE earnings (
    id             UUID PRIMARY KEY,
    investor_id    UUID          NOT NULL REFERENCES users (id),
    property_id    UUID          NOT NULL REFERENCES properties (id),
    accrual_date   DATE          NOT NULL,
    units          INTEGER       NOT NULL CHECK (units > 0),
    rate_per_unit  NUMERIC(18,6) NOT NULL CHECK (rate_per_unit > 0),
    amount         NUMERIC(18,2) NOT NULL CHECK (amount >= 0),
    created_at     TIMESTAMPTZ   NOT NULL,
    CONSTRAINT ux_earnings_day UNIQUE (investor_id, property_id, accrual_date)
);
CREATE INDEX ix_earnings_investor_date ON earnings (investor_id, accrual_date DESC);
CREATE INDEX ix_earnings_date ON earnings (accrual_date);

-- One row per accrued day, so the job knows where to resume after downtime.
CREATE TABLE earning_runs (
    accrual_date  DATE PRIMARY KEY,
    credits       INTEGER       NOT NULL,
    total         NUMERIC(18,2) NOT NULL,
    completed_at  TIMESTAMPTZ   NOT NULL
);

CREATE TABLE withdrawals (
    id                   UUID PRIMARY KEY,
    reference            VARCHAR(30)   NOT NULL UNIQUE,
    investor_id          UUID          NOT NULL REFERENCES users (id),
    amount               NUMERIC(18,2) NOT NULL CHECK (amount > 0),
    status               VARCHAR(20)   NOT NULL CHECK (status IN ('REQUESTED', 'PAID', 'REJECTED', 'CANCELLED')),
    bank_account_holder  VARCHAR(120)  NOT NULL,
    bank_account_number  VARCHAR(20)   NOT NULL,
    bank_ifsc            VARCHAR(11)   NOT NULL,
    payment_reference    VARCHAR(100),
    rejection_reason     VARCHAR(500),
    decided_at           TIMESTAMPTZ,
    decided_by           UUID REFERENCES users (id),
    created_at           TIMESTAMPTZ   NOT NULL,
    updated_at           TIMESTAMPTZ   NOT NULL,
    version              BIGINT        NOT NULL DEFAULT 0
);
CREATE INDEX ix_withdrawals_investor ON withdrawals (investor_id, created_at DESC);
CREATE INDEX ix_withdrawals_status ON withdrawals (status, created_at);
