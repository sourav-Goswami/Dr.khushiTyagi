-- =====================================================================
-- A short investor profile replaces document-based KYC: residence, state,
-- date of birth and investment preferences (the mobile number lives on
-- users.phone). Bank details are asked for only when an investor first
-- withdraws earnings, and live in payout_accounts.
-- =====================================================================

CREATE TABLE investor_profiles (
    id                    UUID PRIMARY KEY,
    user_id               UUID          NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    residence_status      VARCHAR(10)   NOT NULL CHECK (residence_status IN ('INDIAN', 'NRI')),
    indian_state          VARCHAR(60),
    date_of_birth         DATE          NOT NULL,
    preferred_cities      VARCHAR(40)[] NOT NULL DEFAULT '{}',
    previous_investments  VARCHAR(40)[] NOT NULL DEFAULT '{}',
    -- Null only for investors carried over from the old KYC flow, who were never asked.
    investment_budget     VARCHAR(20) CHECK (investment_budget IN ('BELOW_25L', 'FROM_25L_TO_50L', 'ABOVE_50L')),
    completed_at          TIMESTAMPTZ   NOT NULL,
    created_at            TIMESTAMPTZ   NOT NULL,
    updated_at            TIMESTAMPTZ   NOT NULL,
    version               BIGINT        NOT NULL DEFAULT 0
);
CREATE INDEX ix_investor_profiles_completed ON investor_profiles (completed_at DESC);

CREATE TABLE payout_accounts (
    id              UUID PRIMARY KEY,
    user_id         UUID         NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    account_holder  VARCHAR(120) NOT NULL,
    account_number  VARCHAR(20)  NOT NULL,
    ifsc            VARCHAR(11)  NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL,
    updated_at      TIMESTAMPTZ  NOT NULL,
    version         BIGINT       NOT NULL DEFAULT 0
);

-- Carry verified investors over so nobody has to start again.
INSERT INTO investor_profiles (id, user_id, residence_status, indian_state, date_of_birth, completed_at,
                               created_at, updated_at)
SELECT gen_random_uuid(), user_id, 'INDIAN', state, date_of_birth, COALESCE(reviewed_at, NOW()), NOW(), NOW()
FROM kyc_profiles
WHERE status = 'VERIFIED' AND date_of_birth IS NOT NULL;

INSERT INTO payout_accounts (id, user_id, account_holder, account_number, ifsc, created_at, updated_at)
SELECT gen_random_uuid(), user_id, bank_account_holder, bank_account_number, bank_ifsc, NOW(), NOW()
FROM kyc_profiles
WHERE status = 'VERIFIED' AND bank_account_number IS NOT NULL AND bank_ifsc IS NOT NULL;

DROP TABLE kyc_documents;
DROP TABLE kyc_profiles;
