-- What happened when the desk contacted a lead, filled in when the lead is closed. Leads closed before this form
-- existed have no report. A reopened lead keeps its last report until it is closed again.
ALTER TABLE leads
    ADD COLUMN close_outcome  VARCHAR(30) CHECK (close_outcome IN
        ('INVESTED', 'INTERESTED_LATER', 'NOT_INTERESTED', 'NOT_REACHABLE', 'WRONG_DETAILS', 'OTHER')),
    ADD COLUMN close_channel  VARCHAR(20) CHECK (close_channel IN ('PHONE', 'WHATSAPP', 'EMAIL', 'IN_PERSON')),
    ADD COLUMN close_note     VARCHAR(2000),
    ADD COLUMN follow_up_on   DATE,
    ADD COLUMN closed_at      TIMESTAMPTZ,
    ADD COLUMN closed_by      VARCHAR(120);
