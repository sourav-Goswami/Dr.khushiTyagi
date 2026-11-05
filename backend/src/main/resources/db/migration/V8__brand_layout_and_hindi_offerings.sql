-- =====================================================================
-- Feedback round (Oct 2026, part 2)
--   1. Offerings get Hindi versions of their customer-facing text. All
--      columns start empty: the site shows the English until a Hindi
--      version is entered, so existing offerings are unchanged.
--   2. Site content gains the brand artwork, the landing layout (which
--      sections show, in what order) and per-section copy overrides. Keys
--      are only added — anything an admin already published wins.
--   3. The brand is one word: "MittiMoney".
-- =====================================================================

-- ---------- 1. Hindi offerings ----------
ALTER TABLE properties
    ADD COLUMN name_hi        VARCHAR(160),
    ADD COLUMN tagline_hi     VARCHAR(255),
    ADD COLUMN description_hi TEXT,
    ADD COLUMN locality_hi    VARCHAR(120),
    ADD COLUMN city_hi        VARCHAR(80),
    ADD COLUMN state_hi       VARCHAR(80),
    ADD COLUMN tenant_hi      VARCHAR(160),
    ADD COLUMN highlights_hi  VARCHAR(200)[] NOT NULL DEFAULT '{}';

-- ---------- 2. Brand, layout and copy (existing keys win) ----------
UPDATE site_settings
SET content = jsonb_build_object(
        'brand', jsonb_build_object('logoUrl', '', 'logoLightUrl', '', 'stackedUrl', '', 'stackedLightUrl', '',
                                    'markUrl', '', 'faviconUrl', '', 'wordmark', 'mittimoney'),
        'layout', '[{"id": "marquee", "visible": true}, {"id": "manifesto", "visible": true},
                    {"id": "showcase", "visible": true}, {"id": "how", "visible": true},
                    {"id": "calculator", "visible": true}, {"id": "exchange", "visible": true},
                    {"id": "why", "visible": true}, {"id": "story", "visible": true},
                    {"id": "faq", "visible": true}, {"id": "contact", "visible": true}]'::jsonb,
        'copy', '{}'::jsonb)
    || content
WHERE id = 1;

-- ---------- 3. One word ----------
UPDATE site_settings SET content = REPLACE(content::text, 'Mitti Money', 'MittiMoney')::jsonb WHERE id = 1;
