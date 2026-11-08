-- Festival looks: which festival themes the site shows, and on which dates. The festivals themselves (their colours,
-- animations and greetings) are built into the web app; this row holds only the admin's choices. Single row.
CREATE TABLE festival_settings (
    id          SMALLINT    PRIMARY KEY CHECK (id = 1),
    content     JSONB       NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL,
    updated_by  UUID        REFERENCES users (id)
);

INSERT INTO festival_settings (id, content, updated_at)
VALUES (1, '{"enabled": true, "colours": true, "effects": true, "greeting": true, "investorApp": true, "festivals": {}}', now());
