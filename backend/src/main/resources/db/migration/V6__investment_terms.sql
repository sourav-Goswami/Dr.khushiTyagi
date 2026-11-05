-- =====================================================================
-- Investments run for a fixed term (12 months by default).
--   • Returns are credited daily only during the term.
--   • When the term ends the investment matures: amount invested + returns
--     move to the investor's balance and the units go back to the offering.
--   • From the balance the investor withdraws to their bank or reinvests in
--     any open offering (payment method BALANCE), starting a new term.
--   • Taking a whole investment out before its term ends is an early exit:
--     it needs a manager's and then an admin's approval.
-- =====================================================================

ALTER TABLE properties RENAME COLUMN lock_in_months TO term_months;

ALTER TABLE holdings RENAME COLUMN locked_until TO matures_on;
ALTER TABLE holdings ADD COLUMN term_started_on DATE;
UPDATE holdings SET term_started_on = (created_at AT TIME ZONE 'Asia/Kolkata')::date;
ALTER TABLE holdings ALTER COLUMN term_started_on SET NOT NULL;
ALTER TABLE holdings ADD COLUMN status VARCHAR(10) NOT NULL DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE', 'EXITING', 'CLOSED'));
UPDATE holdings SET status = 'CLOSED' WHERE units = 0;

-- Credits only run for days inside a term (the day after it starts through its maturity date).
DELETE FROM earnings e
USING holdings h
WHERE e.investor_id = h.investor_id AND e.property_id = h.property_id AND e.accrual_date > h.matures_on;

-- Each completed term: what moved to the investor's balance.
CREATE TABLE maturities (
    id           UUID PRIMARY KEY,
    investor_id  UUID          NOT NULL REFERENCES users (id),
    property_id  UUID          NOT NULL REFERENCES properties (id),
    units        INTEGER       NOT NULL CHECK (units > 0),
    principal    NUMERIC(18,2) NOT NULL CHECK (principal >= 0),
    returns      NUMERIC(18,2) NOT NULL CHECK (returns >= 0),
    started_on   DATE          NOT NULL,
    matured_on   DATE          NOT NULL,
    created_at   TIMESTAMPTZ   NOT NULL
);
CREATE INDEX ix_maturities_investor ON maturities (investor_id, matured_on DESC);

-- Early exits name the investment they close and how the amount splits.
ALTER TABLE withdrawals ADD COLUMN holding_id UUID REFERENCES holdings (id);
ALTER TABLE withdrawals ADD COLUMN principal NUMERIC(18,2);
ALTER TABLE withdrawals ADD COLUMN returns NUMERIC(18,2);
ALTER TABLE withdrawals ADD COLUMN exit_requested_on DATE;
-- Returns-only early withdrawals from the previous model are no longer a thing.
UPDATE withdrawals SET status = 'CANCELLED', decided_at = NOW()
WHERE early AND status IN ('AWAITING_MANAGER', 'AWAITING_ADMIN', 'APPROVED');
UPDATE withdrawals SET early = FALSE WHERE holding_id IS NULL;

-- Reinvesting from the balance.
ALTER TABLE investments DROP CONSTRAINT investments_payment_method_check;
ALTER TABLE investments ADD CONSTRAINT investments_payment_method_check
    CHECK (payment_method IN ('BANK_TRANSFER', 'RAZORPAY', 'BALANCE'));
