-- =====================================================================
-- Mitti Money — initial schema
-- Money is stored as NUMERIC(18,2) rupees; per-unit distribution rates
-- keep 6 decimals so pro-rata payouts don't drift.
-- =====================================================================

-- ---------- Identity ----------
CREATE TABLE users (
    id              UUID PRIMARY KEY,
    email           VARCHAR(160) NOT NULL,
    password_hash   VARCHAR(100) NOT NULL,
    full_name       VARCHAR(120) NOT NULL,
    phone           VARCHAR(20),
    role            VARCHAR(20)  NOT NULL CHECK (role IN ('ADMIN', 'MANAGER', 'INVESTOR')),
    status          VARCHAR(20)  NOT NULL CHECK (status IN ('ACTIVE', 'DISABLED')),
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL,
    updated_at      TIMESTAMPTZ  NOT NULL,
    version         BIGINT       NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX ux_users_email ON users (LOWER(email));
CREATE INDEX ix_users_role ON users (role);

CREATE TABLE refresh_tokens (
    id           UUID PRIMARY KEY,
    user_id      UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash   VARCHAR(64) NOT NULL UNIQUE,
    expires_at   TIMESTAMPTZ NOT NULL,
    revoked_at   TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL,
    updated_at   TIMESTAMPTZ NOT NULL,
    version      BIGINT      NOT NULL DEFAULT 0
);
CREATE INDEX ix_refresh_tokens_user ON refresh_tokens (user_id);

-- ---------- KYC ----------
CREATE TABLE kyc_profiles (
    id                    UUID PRIMARY KEY,
    user_id               UUID         NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    status                VARCHAR(20)  NOT NULL CHECK (status IN ('NOT_STARTED', 'PENDING', 'VERIFIED', 'REJECTED')),
    pan_number            VARCHAR(10),
    date_of_birth         DATE,
    address_line          VARCHAR(255),
    city                  VARCHAR(80),
    state                 VARCHAR(80),
    pincode               VARCHAR(6),
    bank_account_holder   VARCHAR(120),
    bank_account_number   VARCHAR(20),
    bank_ifsc             VARCHAR(11),
    rejection_reason      VARCHAR(500),
    submitted_at          TIMESTAMPTZ,
    reviewed_at           TIMESTAMPTZ,
    reviewed_by           UUID REFERENCES users (id),
    created_at            TIMESTAMPTZ  NOT NULL,
    updated_at            TIMESTAMPTZ  NOT NULL,
    version               BIGINT       NOT NULL DEFAULT 0
);
CREATE INDEX ix_kyc_profiles_status ON kyc_profiles (status);

CREATE TABLE kyc_documents (
    id             UUID PRIMARY KEY,
    user_id        UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    document_type  VARCHAR(30)  NOT NULL CHECK (document_type IN ('PAN_CARD', 'ADDRESS_PROOF', 'CANCELLED_CHEQUE')),
    storage_key    VARCHAR(300) NOT NULL,
    file_name      VARCHAR(200) NOT NULL,
    content_type   VARCHAR(100) NOT NULL,
    size_bytes     BIGINT       NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL,
    updated_at     TIMESTAMPTZ  NOT NULL,
    version        BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT ux_kyc_documents_user_type UNIQUE (user_id, document_type)
);

-- ---------- Properties ----------
CREATE TABLE properties (
    id                     UUID PRIMARY KEY,
    slug                   VARCHAR(120)  NOT NULL UNIQUE,
    name                   VARCHAR(160)  NOT NULL,
    tagline                VARCHAR(255),
    description            TEXT,
    locality               VARCHAR(120)  NOT NULL,
    city                   VARCHAR(80)   NOT NULL,
    state                  VARCHAR(80)   NOT NULL,
    property_type          VARCHAR(20)   NOT NULL CHECK (property_type IN ('APARTMENT', 'VILLA', 'PENTHOUSE', 'FARMHOUSE', 'BUNGALOW', 'COMMERCIAL', 'LAND')),
    status                 VARCHAR(20)   NOT NULL CHECK (status IN ('DRAFT', 'COMING_SOON', 'OPEN', 'FULLY_FUNDED', 'EXITED')),
    tag                    VARCHAR(30),
    asset_value            NUMERIC(18,2) NOT NULL CHECK (asset_value > 0),
    current_valuation      NUMERIC(18,2) NOT NULL CHECK (current_valuation > 0),
    total_units            INTEGER       NOT NULL CHECK (total_units > 0),
    unit_price             NUMERIC(18,2) NOT NULL CHECK (unit_price > 0),
    min_units              INTEGER       NOT NULL CHECK (min_units > 0),
    units_sold             INTEGER       NOT NULL DEFAULT 0,
    units_reserved         INTEGER       NOT NULL DEFAULT 0,
    gross_yield            NUMERIC(5,2)  NOT NULL,
    target_irr             NUMERIC(5,2)  NOT NULL,
    target_multiple        NUMERIC(5,2),
    holding_period_years   INTEGER       NOT NULL,
    area_sqft              NUMERIC(12,2),
    bedrooms               INTEGER,
    bathrooms              INTEGER,
    tenant                 VARCHAR(160),
    monthly_rent           NUMERIC(18,2),
    featured               BOOLEAN       NOT NULL DEFAULT FALSE,
    funded_at              TIMESTAMPTZ,
    exited_at              TIMESTAMPTZ,
    created_by             UUID REFERENCES users (id),
    created_at             TIMESTAMPTZ   NOT NULL,
    updated_at             TIMESTAMPTZ   NOT NULL,
    version                BIGINT        NOT NULL DEFAULT 0,
    CONSTRAINT ck_properties_units CHECK (units_sold >= 0 AND units_reserved >= 0 AND units_sold + units_reserved <= total_units),
    CONSTRAINT ck_properties_min_units CHECK (min_units <= total_units)
);
CREATE INDEX ix_properties_status ON properties (status);

CREATE TABLE property_highlights (
    property_id  UUID         NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    position     INTEGER      NOT NULL,
    highlight    VARCHAR(200) NOT NULL,
    PRIMARY KEY (property_id, position)
);

CREATE TABLE property_images (
    id           UUID PRIMARY KEY,
    property_id  UUID         NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    url          VARCHAR(500) NOT NULL,
    storage_key  VARCHAR(300),
    sort_order   INTEGER      NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ  NOT NULL,
    updated_at   TIMESTAMPTZ  NOT NULL,
    version      BIGINT       NOT NULL DEFAULT 0
);
CREATE INDEX ix_property_images_property ON property_images (property_id, sort_order);

CREATE TABLE property_documents (
    id            UUID PRIMARY KEY,
    property_id   UUID         NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    title         VARCHAR(160) NOT NULL,
    storage_key   VARCHAR(300) NOT NULL,
    file_name     VARCHAR(200) NOT NULL,
    content_type  VARCHAR(100) NOT NULL,
    size_bytes    BIGINT       NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL,
    updated_at    TIMESTAMPTZ  NOT NULL,
    version       BIGINT       NOT NULL DEFAULT 0
);
CREATE INDEX ix_property_documents_property ON property_documents (property_id);

CREATE TABLE valuations (
    id            UUID PRIMARY KEY,
    property_id   UUID          NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    valuation     NUMERIC(18,2) NOT NULL CHECK (valuation > 0),
    valued_on     DATE          NOT NULL,
    note          VARCHAR(500),
    created_by    UUID REFERENCES users (id),
    created_at    TIMESTAMPTZ   NOT NULL,
    updated_at    TIMESTAMPTZ   NOT NULL,
    version       BIGINT        NOT NULL DEFAULT 0
);
CREATE INDEX ix_valuations_property ON valuations (property_id, valued_on);

-- ---------- Primary subscriptions & ownership ----------
CREATE TABLE investments (
    id                    UUID PRIMARY KEY,
    reference             VARCHAR(30)   NOT NULL UNIQUE,
    investor_id           UUID          NOT NULL REFERENCES users (id),
    property_id           UUID          NOT NULL REFERENCES properties (id),
    units                 INTEGER       NOT NULL CHECK (units > 0),
    unit_price            NUMERIC(18,2) NOT NULL,
    amount                NUMERIC(18,2) NOT NULL,
    status                VARCHAR(20)   NOT NULL CHECK (status IN ('PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'EXPIRED')),
    payment_method        VARCHAR(20)   NOT NULL CHECK (payment_method IN ('BANK_TRANSFER', 'RAZORPAY')),
    payment_reference     VARCHAR(100),
    gateway_order_id      VARCHAR(100),
    gateway_payment_id    VARCHAR(100),
    rejection_reason      VARCHAR(500),
    expires_at            TIMESTAMPTZ   NOT NULL,
    payment_submitted_at  TIMESTAMPTZ,
    decided_at            TIMESTAMPTZ,
    decided_by            UUID REFERENCES users (id),
    created_at            TIMESTAMPTZ   NOT NULL,
    updated_at            TIMESTAMPTZ   NOT NULL,
    version               BIGINT        NOT NULL DEFAULT 0
);
CREATE INDEX ix_investments_investor ON investments (investor_id, created_at DESC);
CREATE INDEX ix_investments_status ON investments (status);
CREATE INDEX ix_investments_property ON investments (property_id);

CREATE TABLE holdings (
    id              UUID PRIMARY KEY,
    investor_id     UUID          NOT NULL REFERENCES users (id),
    property_id     UUID          NOT NULL REFERENCES properties (id),
    units           INTEGER       NOT NULL CHECK (units >= 0),
    locked_units    INTEGER       NOT NULL DEFAULT 0 CHECK (locked_units >= 0),
    cost_basis      NUMERIC(18,2) NOT NULL CHECK (cost_basis >= 0),
    created_at      TIMESTAMPTZ   NOT NULL,
    updated_at      TIMESTAMPTZ   NOT NULL,
    version         BIGINT        NOT NULL DEFAULT 0,
    CONSTRAINT ux_holdings_investor_property UNIQUE (investor_id, property_id),
    CONSTRAINT ck_holdings_locked CHECK (locked_units <= units)
);
CREATE INDEX ix_holdings_property ON holdings (property_id);

-- ---------- Distributions ----------
CREATE TABLE distributions (
    id               UUID PRIMARY KEY,
    property_id      UUID           NOT NULL REFERENCES properties (id),
    type             VARCHAR(10)    NOT NULL CHECK (type IN ('RENTAL', 'EXIT')),
    period_label     VARCHAR(40)    NOT NULL,
    gross_amount     NUMERIC(18,2)  NOT NULL CHECK (gross_amount >= 0),
    expenses         NUMERIC(18,2)  NOT NULL CHECK (expenses >= 0),
    net_amount       NUMERIC(18,2)  NOT NULL CHECK (net_amount >= 0),
    per_unit_amount  NUMERIC(18,6)  NOT NULL,
    status           VARCHAR(10)    NOT NULL CHECK (status IN ('DECLARED', 'PAID')),
    note             VARCHAR(500),
    declared_by      UUID REFERENCES users (id),
    paid_at          TIMESTAMPTZ,
    created_at       TIMESTAMPTZ    NOT NULL,
    updated_at       TIMESTAMPTZ    NOT NULL,
    version          BIGINT         NOT NULL DEFAULT 0
);
CREATE INDEX ix_distributions_property ON distributions (property_id, created_at DESC);

CREATE TABLE payouts (
    id               UUID PRIMARY KEY,
    distribution_id  UUID          NOT NULL REFERENCES distributions (id) ON DELETE CASCADE,
    investor_id      UUID          NOT NULL REFERENCES users (id),
    units            INTEGER       NOT NULL,
    amount           NUMERIC(18,2) NOT NULL,
    status           VARCHAR(10)   NOT NULL CHECK (status IN ('PENDING', 'PAID')),
    paid_at          TIMESTAMPTZ,
    created_at       TIMESTAMPTZ   NOT NULL,
    updated_at       TIMESTAMPTZ   NOT NULL,
    version          BIGINT        NOT NULL DEFAULT 0
);
CREATE INDEX ix_payouts_investor ON payouts (investor_id, created_at DESC);
CREATE INDEX ix_payouts_distribution ON payouts (distribution_id);

-- ---------- Secondary exchange ----------
CREATE TABLE exchange_listings (
    id               UUID PRIMARY KEY,
    seller_id        UUID          NOT NULL REFERENCES users (id),
    property_id      UUID          NOT NULL REFERENCES properties (id),
    units            INTEGER       NOT NULL CHECK (units > 0),
    units_remaining  INTEGER       NOT NULL CHECK (units_remaining >= 0),
    price_per_unit   NUMERIC(18,2) NOT NULL CHECK (price_per_unit > 0),
    status           VARCHAR(10)   NOT NULL CHECK (status IN ('ACTIVE', 'FILLED', 'CANCELLED')),
    created_at       TIMESTAMPTZ   NOT NULL,
    updated_at       TIMESTAMPTZ   NOT NULL,
    version          BIGINT        NOT NULL DEFAULT 0,
    CONSTRAINT ck_listing_remaining CHECK (units_remaining <= units)
);
CREATE INDEX ix_listings_status ON exchange_listings (status, property_id);

CREATE TABLE exchange_trades (
    id                 UUID PRIMARY KEY,
    reference          VARCHAR(30)   NOT NULL UNIQUE,
    listing_id         UUID          NOT NULL REFERENCES exchange_listings (id),
    buyer_id           UUID          NOT NULL REFERENCES users (id),
    seller_id          UUID          NOT NULL REFERENCES users (id),
    property_id        UUID          NOT NULL REFERENCES properties (id),
    units              INTEGER       NOT NULL CHECK (units > 0),
    price_per_unit     NUMERIC(18,2) NOT NULL,
    amount             NUMERIC(18,2) NOT NULL,
    status             VARCHAR(20)   NOT NULL CHECK (status IN ('PENDING_SETTLEMENT', 'SETTLED', 'CANCELLED')),
    payment_reference  VARCHAR(100),
    settled_at         TIMESTAMPTZ,
    settled_by         UUID REFERENCES users (id),
    created_at         TIMESTAMPTZ   NOT NULL,
    updated_at         TIMESTAMPTZ   NOT NULL,
    version            BIGINT        NOT NULL DEFAULT 0
);
CREATE INDEX ix_trades_status ON exchange_trades (status);
CREATE INDEX ix_trades_buyer ON exchange_trades (buyer_id);
CREATE INDEX ix_trades_seller ON exchange_trades (seller_id);

-- ---------- CRM & audit ----------
CREATE TABLE leads (
    id          UUID PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    email       VARCHAR(160) NOT NULL,
    phone       VARCHAR(20),
    message     VARCHAR(2000),
    type        VARCHAR(20)  NOT NULL CHECK (type IN ('CONTACT', 'CALLBACK')),
    status      VARCHAR(20)  NOT NULL CHECK (status IN ('NEW', 'CONTACTED', 'CLOSED')),
    created_at  TIMESTAMPTZ  NOT NULL,
    updated_at  TIMESTAMPTZ  NOT NULL,
    version     BIGINT       NOT NULL DEFAULT 0
);
CREATE INDEX ix_leads_status ON leads (status, created_at DESC);

CREATE TABLE audit_events (
    id           UUID PRIMARY KEY,
    actor_id     UUID REFERENCES users (id),
    actor_email  VARCHAR(160),
    action       VARCHAR(60)  NOT NULL,
    entity_type  VARCHAR(40)  NOT NULL,
    entity_id    VARCHAR(60),
    detail       VARCHAR(1000),
    created_at   TIMESTAMPTZ  NOT NULL,
    updated_at   TIMESTAMPTZ  NOT NULL,
    version      BIGINT       NOT NULL DEFAULT 0
);
CREATE INDEX ix_audit_events_created ON audit_events (created_at DESC);

CREATE SEQUENCE reference_seq START 1001;
