-- Forms built in Admin → Forms. A form's questions and settings live in one JSON document; two forms are "placed" on
-- the site (the home page's Request a call, and Sign up) and keep their built-in fields, the rest are shared by link.
CREATE TABLE forms (
    id          UUID PRIMARY KEY,
    slug        VARCHAR(80)  NOT NULL,
    placement   VARCHAR(20)  CHECK (placement IN ('CALLBACK', 'SIGNUP')),
    status      VARCHAR(20)  NOT NULL CHECK (status IN ('DRAFT', 'OPEN', 'CLOSED')),
    content     JSONB        NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL,
    updated_at  TIMESTAMPTZ  NOT NULL,
    updated_by  UUID REFERENCES users (id) ON DELETE SET NULL,
    version     BIGINT       NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX ux_forms_slug ON forms (slug);
CREATE UNIQUE INDEX ux_forms_placement ON forms (placement) WHERE placement IS NOT NULL;

-- One row per submission. Answers are a snapshot (question text included), so editing a form later never rewrites
-- what someone answered. Passwords are never part of it.
CREATE TABLE form_responses (
    id          UUID PRIMARY KEY,
    form_id     UUID         NOT NULL REFERENCES forms (id) ON DELETE CASCADE,
    answers     JSONB        NOT NULL,
    lead_id     UUID REFERENCES leads (id) ON DELETE SET NULL,
    user_id     UUID REFERENCES users (id) ON DELETE SET NULL,
    locale      VARCHAR(5),
    created_at  TIMESTAMPTZ  NOT NULL
);
CREATE INDEX ix_form_responses_form ON form_responses (form_id, created_at DESC);
CREATE INDEX ix_form_responses_lead ON form_responses (lead_id) WHERE lead_id IS NOT NULL;

-- Leads can now also come from a shared form that's set to add its responses to Leads.
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_type_check;
ALTER TABLE leads ADD CONSTRAINT leads_type_check CHECK (type IN ('CONTACT', 'CALLBACK', 'FORM'));

-- The two placed forms start exactly as the site has them today: the built-in fields only, labels left blank so the
-- site keeps using its own wording (edited in Site content) until an admin writes their own here.
INSERT INTO forms (id, slug, placement, status, content, created_at, updated_at)
VALUES ('6d0f6c1e-0000-4000-8000-00000000ca11', 'request-a-call', 'CALLBACK', 'OPEN', '{
  "title": {"en": "Request a call", "hi": "कॉल का अनुरोध"},
  "description": {"en": "The form on the home page. Every request lands in Leads.", "hi": ""},
  "fields": [
    {"id": "name",    "type": "SHORT_TEXT", "system": "name",    "required": true,  "hidden": false},
    {"id": "email",   "type": "EMAIL",      "system": "email",   "required": true,  "hidden": false},
    {"id": "phone",   "type": "PHONE",      "system": "phone",   "required": false, "hidden": false},
    {"id": "message", "type": "LONG_TEXT",  "system": "message", "required": false, "hidden": false}
  ],
  "settings": {"layout": "classic", "createLead": true, "theme": "brass"}
}'::jsonb, now(), now()),
       ('6d0f6c1e-0000-4000-8000-0000000051a9', 'sign-up', 'SIGNUP', 'OPEN', '{
  "title": {"en": "Sign up", "hi": "साइन अप"},
  "description": {"en": "The form new investors fill in to create an account.", "hi": ""},
  "fields": [
    {"id": "fullName", "type": "SHORT_TEXT", "system": "fullName", "required": true,  "hidden": false},
    {"id": "email",    "type": "EMAIL",      "system": "email",    "required": true,  "hidden": false},
    {"id": "phone",    "type": "PHONE",      "system": "phone",    "required": false, "hidden": false},
    {"id": "password", "type": "SHORT_TEXT", "system": "password", "required": true,  "hidden": false}
  ],
  "settings": {"layout": "classic", "createLead": false, "theme": "brass"}
}'::jsonb, now(), now());
