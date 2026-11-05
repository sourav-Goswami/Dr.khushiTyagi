-- Visitor analytics: who visits (signed-in investors and guests), on what device, from roughly where, and what
-- they look at. Recorded only for visitors who accepted the analytics notice, and never for staff.
--
-- Kept indefinitely — there is deliberately no retention job. IP addresses are never stored: the request's IP is
-- used in memory to look up an approximate location (country / state / city) and then discarded.

CREATE TABLE analytics_sessions (
    id               UUID PRIMARY KEY,                       -- generated in the browser; a new one after 30 min idle
    visitor_id       UUID         NOT NULL,                  -- one per browser, kept across visits
    user_id          UUID REFERENCES users (id) ON DELETE SET NULL, -- the investor, once signed in
    started_at       TIMESTAMPTZ  NOT NULL,
    last_seen_at     TIMESTAMPTZ  NOT NULL,
    page_views       INTEGER      NOT NULL DEFAULT 0,
    device_type      VARCHAR(10)  NOT NULL CHECK (device_type IN ('MOBILE', 'TABLET', 'DESKTOP')),
    device_model     VARCHAR(60),
    os               VARCHAR(40),
    os_version       VARCHAR(20),
    browser          VARCHAR(40),
    browser_version  VARCHAR(20),
    country_code     VARCHAR(2),
    country          VARCHAR(80),
    region           VARCHAR(80),
    city             VARCHAR(80),
    language         VARCHAR(5),                             -- the site language chosen: en | hi
    browser_language VARCHAR(20),
    screen           VARCHAR(20),
    source           VARCHAR(40)  NOT NULL,                  -- Direct, Google, WhatsApp, Instagram, … (from referrer / utm)
    referrer_host    VARCHAR(255),
    utm_source       VARCHAR(120),
    utm_medium       VARCHAR(120),
    utm_campaign     VARCHAR(120),
    landing_path     VARCHAR(255) NOT NULL
);
CREATE INDEX ix_analytics_sessions_started ON analytics_sessions (started_at);
CREATE INDEX ix_analytics_sessions_visitor ON analytics_sessions (visitor_id);
CREATE INDEX ix_analytics_sessions_user ON analytics_sessions (user_id, last_seen_at DESC) WHERE user_id IS NOT NULL;

CREATE TABLE analytics_events (
    id           UUID PRIMARY KEY,                           -- generated in the browser, so a retry is a no-op
    session_id   UUID         NOT NULL REFERENCES analytics_sessions (id),
    visitor_id   UUID         NOT NULL,
    user_id      UUID REFERENCES users (id) ON DELETE SET NULL,
    type         VARCHAR(30)  NOT NULL CHECK (type IN ('PAGE_VIEW', 'CALCULATOR_USED', 'INVEST_START', 'LEAD_SUBMITTED', 'SIGN_UP')),
    path         VARCHAR(255) NOT NULL,
    property_id  UUID REFERENCES properties (id) ON DELETE SET NULL,
    occurred_at  TIMESTAMPTZ  NOT NULL,
    duration_ms  INTEGER CHECK (duration_ms >= 0)            -- time on the page (PAGE_VIEW), added when the visitor leaves it
);
CREATE INDEX ix_analytics_events_time ON analytics_events (occurred_at);
CREATE INDEX ix_analytics_events_property ON analytics_events (property_id, occurred_at) WHERE property_id IS NOT NULL;
CREATE INDEX ix_analytics_events_session ON analytics_events (session_id, occurred_at);
CREATE INDEX ix_analytics_events_user ON analytics_events (user_id, occurred_at DESC) WHERE user_id IS NOT NULL;

-- How visitors answered the analytics notice. Counts only — a visitor who declines leaves no other trace.
CREATE TABLE analytics_consent_daily (
    day       DATE    PRIMARY KEY,
    accepted  INTEGER NOT NULL DEFAULT 0,
    declined  INTEGER NOT NULL DEFAULT 0
);
