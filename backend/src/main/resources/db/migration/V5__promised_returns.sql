-- =====================================================================
-- Daily credits are the promised return on the amount invested, not rent.
--   • Each offering promises an annual return and a lock-in period.
--   • A holding keeps the promise made when its units were first allotted
--     (rate and lock-in end date), so later edits to the offering don't
--     change what an existing investor was promised.
--   • Every night each holding is credited cost basis × rate ÷ 365.
--   • Returns can be withdrawn freely once the lock-in ends; earlier
--     withdrawals need a manager's and then an admin's approval.
-- =====================================================================

-- ---------- Offerings ----------
ALTER TABLE properties RENAME COLUMN target_irr TO promised_return;
ALTER TABLE properties ADD COLUMN lock_in_months INTEGER NOT NULL DEFAULT 12
    CHECK (lock_in_months BETWEEN 0 AND 120);
ALTER TABLE properties DROP COLUMN operating_cost_percent;

-- ---------- The promise each holding carries ----------
ALTER TABLE holdings ADD COLUMN promised_return NUMERIC(5,2);
ALTER TABLE holdings ADD COLUMN locked_until DATE;
UPDATE holdings h
SET promised_return = p.promised_return,
    locked_until = ((h.created_at AT TIME ZONE 'Asia/Kolkata')::date + make_interval(months => p.lock_in_months))::date
FROM properties p
WHERE p.id = h.property_id;
ALTER TABLE holdings ALTER COLUMN promised_return SET NOT NULL;
ALTER TABLE holdings ALTER COLUMN locked_until SET NOT NULL;

-- ---------- Re-base the daily ledger (it was rent-based) ----------
-- The job rebuilds every day from each holding's start on the next start-up.
DELETE FROM earnings;
DELETE FROM earning_runs;
ALTER TABLE earnings DROP COLUMN rate_per_unit;
ALTER TABLE earnings ADD COLUMN principal NUMERIC(18,2) NOT NULL CHECK (principal > 0);
ALTER TABLE earnings ADD COLUMN annual_rate NUMERIC(5,2) NOT NULL CHECK (annual_rate > 0);

-- ---------- Withdrawals: early ones need two approvals ----------
ALTER TABLE withdrawals DROP CONSTRAINT withdrawals_status_check;
UPDATE withdrawals SET status = 'APPROVED' WHERE status = 'REQUESTED';
ALTER TABLE withdrawals ADD CONSTRAINT withdrawals_status_check
    CHECK (status IN ('AWAITING_MANAGER', 'AWAITING_ADMIN', 'APPROVED', 'PAID', 'REJECTED', 'CANCELLED'));
ALTER TABLE withdrawals ADD COLUMN early BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE withdrawals ADD COLUMN manager_approved_by UUID REFERENCES users (id);
ALTER TABLE withdrawals ADD COLUMN manager_approved_at TIMESTAMPTZ;
ALTER TABLE withdrawals ADD COLUMN admin_approved_by UUID REFERENCES users (id);
ALTER TABLE withdrawals ADD COLUMN admin_approved_at TIMESTAMPTZ;
