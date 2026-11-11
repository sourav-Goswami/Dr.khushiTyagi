# MittiMoney

Fractional co-ownership of premium Delhi NCR real estate. Each asset is held in its own SPV, split into equal
units; investors subscribe to units, earn the offering's guaranteed annual return (20 %) on what they invest (credited
nightly for a fixed term, then paid with the amount invested into their balance to withdraw or reinvest). Every word
and image on the public site is editable by admins, in English and Hindi.

```
mittimoney/
├── backend/            Java 21 · Spring Boot 4.1 · PostgreSQL · Flyway
├── frontend/           React 19 · Vite 8 · TypeScript · Tailwind 4 · Motion · TanStack Query
├── deploy/             release.sh (the Production workflow) · deploy.sh (manual fallback) · setup-apache.sh + apache/ (the edge)
├── docker-compose.yml  db · api · web (nginx, 127.0.0.1:3000)
└── .env.example        every runtime setting, documented
```

---

## How the money works

| Concept | Rule |
|---|---|
| **Unit price** | `asset value ÷ total units`, fixed when the offering is created. Terms lock once anyone subscribes. |
| **Minimum ticket** | `min units × unit price`. If fewer than `min units` remain, an investor may take exactly what is left. |
| **Ownership** | `units held ÷ total units`. |
| **Reservation** | Subscribing reserves units on the property (`units_reserved`) so the offering can never be oversold. Unpaid reservations expire after `RESERVATION_TTL` (48 h). |
| **Allotment** | A manager confirms the bank transfer (or Razorpay confirms automatically after signature verification) → reserved units become sold units and are credited to the investor's holding. When every unit is sold the offering becomes **FULLY_FUNDED**. |
| **Valuation** | Managers record independent valuations. `unit value = current valuation ÷ total units`; portfolios are marked to it. |
| **Guaranteed return & term** | Every offering guarantees an annual return (`promised_return`, 20 % across the book) for a term (`term_months`, default 12). A holding keeps the promise made when its first units were allotted (`holdings.promised_return`, `term_started_on`, `matures_on`); top-ups join the running term, and later edits to the offering don't change it. |
| **Daily credit** | Every night at 00:05 IST the job credits the day that just ended to every running term in a live offering: `cost basis × promised return ÷ 365`, truncated to paise, for the days after the term started through its maturity date. The maturity day tops the term up to the exact unrounded total, so a full term pays exactly the promise (₹10 L at 20 % for a year = ₹2,00,000.00). Credits are unique per investor / property / day; on start-up the job fills any missed days. |
| **Maturity** | The night after its maturity date a term matures: the amount invested + its returns are paid into the investor's **balance** (`maturities`), the units go back to the offering (a fully funded offering reopens), and the investment stops earning. |
| **Balance** | `matured money − withdrawals (paid or in progress) − money reinvested`. From the balance an investor withdraws to their bank or **reinvests** in any open offering (payment method `BALANCE`, allotted instantly, starting a new term). The app animates total value (balance + invested + returns so far) between credits. |
| **Onboarding** | Investors answer seven questions (mobile, residence, state for residents, date of birth — 18+, cities of interest, past investments — "Others" asks them to name it — and budget in ₹10 L brackets up to "Above ₹50 L"), mirroring mittimoney.com. Finishing unlocks investing and trading; there are no documents and no review queue. Investors whose budget answer predates the current brackets are asked that one question again. Managers see the answers on **Investors** to follow up. |
| **Withdrawal** | From the balance: any amount ≥ `MIN_WITHDRAWAL` (₹500); approved at once, the payments desk transfers it. **Early exit**: a whole running investment (amount invested + returns so far) before its term ends; it stops earning while reviewed, needs a manager's approval and then an admin's (a different person), and closes once paid. If rejected or cancelled the term resumes and is credited for the paused days. Bank details are asked for at the first withdrawal (`payout_accounts`). Balance spending is serialised per investor with an advisory lock. |
| **Exit** | Sale price − exit costs is distributed per unit (`÷ total units`, 6 dp, truncated; each payout truncated to paise); the property becomes **EXITED**, daily earnings stop and its exchange market closes (open trades cancelled, listed units unlocked). |
| **Exchange (retired)** | Investors reselling units to each other was retired on 31 Oct 2026; early withdrawal is the way out before a term ends. The `exchange/` code and tables remain but its API is off unless `EXCHANGE_ENABLED=true`, and the screens were removed. |
| **Total return** | Running investment value = amount invested + returns so far; total return = returns credited + exit proceeds. |

All counter changes lock the property row first (`SELECT … FOR UPDATE`), giving one lock order across
subscriptions, settlements and distributions.

### Lifecycles

```
Property      DRAFT ⇄ COMING_SOON ⇄ OPEN ──all units sold──▶ FULLY_FUNDED ──exit──▶ EXITED
Investment    PENDING_PAYMENT ─UTR─▶ PAYMENT_SUBMITTED ─confirm─▶ CONFIRMED
                     ├─cancel─▶ CANCELLED   ├─expire─▶ EXPIRED   └─reject─▶ REJECTED
Investment    ACTIVE ─term ends─▶ CLOSED (paid to balance)   ACTIVE ─early exit─▶ EXITING ─paid─▶ CLOSED (│ rejected/cancelled ─▶ ACTIVE)
Withdrawal    APPROVED ─pay─▶ PAID                                        (from the balance)
              AWAITING_MANAGER ─▶ AWAITING_ADMIN ─▶ APPROVED ─▶ PAID     (early exit)
              any open step ─▶ REJECTED (staff) | CANCELLED (investor)
```

---

## Roles & security

| Role | How it is created | Can |
|---|---|---|
| **ADMIN** | Bootstrapped from `ADMIN_EMAIL` / `ADMIN_PASSWORD` on first start | Everything a manager can, plus create managers, enable/disable accounts, read the audit trail |
| **MANAGER** | Created by an admin | Offerings, media, documents, valuations, subscription approvals, investor follow-up, withdrawals, exits, leads |
| **INVESTOR** | Self sign-up | Onboarding, subscribe, pay, portfolio, daily earnings & withdrawals |

* Short-lived JWT access tokens (15 min) kept **in memory only** in the browser; rotating refresh tokens in an
  `HttpOnly; SameSite=Strict` cookie, stored hashed, with reuse detection (a replayed token revokes every session).
* URL-level role boundaries (`/api/manage/**`, `/api/admin/**`) plus `@PreAuthorize` and ownership checks.
* BCrypt (cost 12), timing-safe login, per-IP rate limits on login, sign-up and lead forms.
* Uploads are validated by magic bytes, not by client-supplied type; offering documents are private and streamed
  only to signed-in users. Investors see their bank account masked; only the payments desk sees it in full.
* Every privileged or money-moving action writes an `audit_events` row in the same transaction.

---

## Backend layout

Package-by-feature; each feature has `domain` (entities + repositories), `application` (use-case services)
and `web` (controllers + request/response records).

```
com.mittimoney
├── shared/        base entity, errors (RFC 9457 problem+json), security, storage, audit, utils
├── auth/          login, sign-up, refresh, logout
├── user/          profile, admin user management
├── onboarding/    investor profile (onboarding answers), investor list for the desk
├── property/      catalogue, management, media, valuations
├── investment/    subscriptions, holdings, reservation expiry job
├── payment/       PaymentGateway port + Razorpay adapter
├── earnings/      nightly returns & maturity job, earnings ledger, balance, withdrawals & early exits
├── distribution/  exit distributions, payouts
├── exchange/      listings, trades, settlement — retired; API off unless EXCHANGE_ENABLED=true
├── portfolio/     portfolio valuation, activity ledger
├── lead/          site enquiries
├── platform/      stats for the site, manager and admin dashboards
├── site/          admin-editable public site: brand artwork, section layout, every line of copy, contact, FAQ…
└── bootstrap/     admin bootstrap + demo data seeder (local development only)
```

Schema changes go in `backend/src/main/resources/db/migration` as new Flyway files (next is `V9__…sql`); never edit
a migration that has already run. Hibernate only validates.

Conventions a new feature should follow:

* **Writes go through an `application` service** (`@Service`, `@Transactional`), which loads entities, calls their
  domain methods (rules live on the entity, e.g. `Property.reserve`, `Holding.lock`) and writes an audit event.
  Counter changes lock the property row first (see *How the money works*).
* **Reads may be assembled in `web`** by read-only `*Views` / `*ViewAssembler` classes
  (`@Transactional(readOnly = true)`) that turn entities into response records; controllers stay thin.
* **Requests and responses are Java records** (`*Requests`, `*Responses`) validated with Jakarta Bean Validation.
* **Errors** are thrown as `shared.error` exceptions with a stable `code`; they become RFC 9457 problem+json and the
  frontend translates them by `code` (`messages.errors`).
* Constructor injection only (`@RequiredArgsConstructor` + `final` fields); configuration is bound to
  `@ConfigurationProperties` records, with every setting in `application.yml` defaulting from an environment variable.

API docs: `http://<host>:3000/api/docs/ui`.

## Frontend layout

```
src/
├── app/            router (lazy routes, role guards), providers
├── api/            TanStack Query hooks per backend area + query keys
├── components/     ui kit, layouts (public site, app shell), brand
├── features/       landing · properties · auth · investor · manage · admin · account
├── i18n/           English + Hindi dictionaries, locale context, language picker
├── lib/            http client (silent refresh), formatting (₹ lakh/crore), rich text, razorpay
├── site/           admin-edited site content: copy schema, useSection, brand, layout, offering Hindi text
├── stores/         auth session (zustand)
└── types/api.ts    API contracts
```

## Languages (English · हिन्दी)

The public site, sign-in and the whole investor portal are available in English and Hindi; the manager and
admin consoles are always English (`LocaleScope locale="en"` in `AppShell`).

* `src/i18n/messages/en.ts` is the source of truth; `hi.ts` is typed as `Messages`, so a missing or
  mis-shaped translation fails the build.
* Components read copy with `const m = useMessages()` — e.g. `m.hero.explore`, `m.invest.unitsSubtitle(price, min)`.
  Interpolations are plain functions; inline emphasis is split into `titleBefore / titleEm / titleAfter`.
* Formatting helpers (`compactRupees`, `date`, `relativeTime`) and API error messages (by `code`) follow
  the active locale automatically.
* The visitor's choice is remembered per device (`localStorage: mm.locale`); first-time visitors whose
  browser is set to Hindi get Hindi.
* Devanagari uses Noto Serif / Noto Sans Devanagari as fallbacks in the display and body font stacks.

Offerings have optional Hindi fields (name, tagline, description, locality, city, state, highlights, tenant) entered
side by side in the offering form; in Hindi each field falls back to English when left blank
(`site/propertyText.ts`). Common property tags are translated via `messages.propertyTag`.

First-time visitors (outside the staff consoles) are asked to pick a language (`i18n/LanguagePicker.tsx`); the
browser's language is pre-selected and the choice is saved in `mm.locale`.

## Site content

Everything on the public site lives in one JSON document (`site_settings`, seeded by `V7`, extended by `V8`) that
admins edit at **Admin → Site content**, in English and Hindi side by side:

* **Brand** — logo variants, mark, favicon (uploaded to storage) and the footer wordmark.
* **Theme** — every colour on the platform (site, investor app, consoles). Colours are the CSS tokens in
  `styles/index.css` (`--color-brass`, …) listed in `site/theme.ts`; `content.theme` stores only those that differ
  from the built-in palette, and `ThemeSync` puts them on `<html>`. Never hard-code a colour in a component — use a
  token class (`bg-brass/15`), `var(--color-…)` in styles, or `usePalette()` for chart props. `public/theme-boot.js`
  paints the last published theme before the app loads.
* **Layout** — order and visibility of the landing sections; links to a hidden section disappear with it.
* **Copy** — every line of every section. The built-in text is in `i18n/messages`; admin edits are stored as
  overrides in `content.copy` and laid over it by `useSection('hero')`. Which fields exist, and how the editor shows
  them, is declared once in `site/copySchema.ts` — add a field there and it appears in the editor.
* **Records** — contact details, hero, story timeline, FAQ, footer tagline and social links.

Publishing takes effect immediately and is recorded in the audit trail; no release is needed.

## Receiving account

The bank account investors transfer subscription money to is kept in **Admin → Receiving account** (table
`receiving_account`, one row). A change applies to every bank transfer from the moment it's saved, so the page asks for
a new account number to be typed twice, checks the IFSC against the RBI directory (via Razorpay's public IFSC API,
from the admin's browser), shows a before → after review that must be ticked, refuses a save made over someone else's
newer change, and records the old and new account in the audit trail.

### Text formatting

Admin-entered text (site copy, offering tagline / description / highlights / tenant) supports a small, safe markup,
rendered by `lib/rich.tsx` — never as HTML. The editors have a toolbar and shortcuts for it.

| Write | Shows | Shortcut |
|---|---|---|
| `**bold**` or `*bold*` | **bold** | ⌘/Ctrl + B |
| `_italic_` | *italic* | ⌘/Ctrl + I |
| `==gold==` | brand-gold highlight | ⌘/Ctrl + E |
| `[label](https://…)` | link (https, mailto:, tel:, or a site path) | ⌘/Ctrl + K |
| `- item` at a line start (long fields) | bullet | toolbar |
| blank line (long fields) | new paragraph | |

Marks must hug their words (`**20%**`, not `** 20% **`); a lone `*` such as `₹64 Lakhs*` stays literal.

## Brand assets

The built-in artwork is in `frontend/public/brand/` (`logo.png`, `logo-light.png` for dark backgrounds,
`logo-stacked.png`, `logo-stacked-light.png`, `logo-mark.png`) and `frontend/public/` (favicons). Admins can replace
any of them under **Site content → Brand** without a release.

## Search & link previews

The app is client-rendered, so nginx puts each page's search tags into the HTML itself: `index.html` has two
server-side includes, `/api/public/seo/head/<page path>` (title, description, robots, canonical, `hreflang`, Open
Graph / X cards, an image preload, JSON-LD) and `/api/public/seo/body/<page path>` (a `<noscript>` headline, text and
links for crawlers that don't run JavaScript). `seo/application/SeoService` decides them from the site content and
the live offerings; if the API can't answer, the page keeps the fallback tags in `index.html`. In the browser,
`site/SeoSync.tsx` swaps the tags (everything marked `data-seo`) as visitors navigate or change language.

* **Pages.** Home, the offerings list and every public offering are indexed; sign-in/sign-up, unknown pages and the
  consoles carry `noindex` (the consoles are also disallowed in robots.txt).
* **Languages.** The Hindi version of any page is the same address with `?lang=hi` — it opens the site in Hindi and
  is linked from every page and the sitemap with `hreflang`. Crawlers never see the first-visit language picker.
* **Titles.** Each page leads with what people search for: "Fractional Real Estate Investment in Delhi NCR" on home,
  "Invest in Property in <cities>" on the list, "<name>, <city> — Invest from ₹X" on an offering (Hindi too). An admin
  title in Search & sharing still wins on home.
* **Structured data.** Every indexed page carries the Organization (contact point, area served) and a WebPage (or
  CollectionPage) with its last change. Home adds WebSite (+ FAQ when shown), the list an ItemList and breadcrumbs,
  each offering a RealEstateListing with its Offer and breadcrumbs.
* **Crawlable content.** Search engines render the app, which loads its text from `/api/public/`: robots.txt allows
  that path (the rest of `/api/` stays out). Blocking it once made Google index offerings as "This offering isn't
  listed". The `<noscript>` text on home also carries the FAQ and contact details. Footer legal text and the build
  badge are `data-nosnippet`.
* **Hindi pages** are served with `<html lang="hi">` (nginx sets it from `?lang=hi`).
* **Icons.** `favicon.ico` (16/32/48), 48/96/192/512 PNGs and a maskable icon, declared in the page and the manifest
  (served as `application/manifest+json`). Search engines show a favicon that is a multiple of 48px.
* **Files.** `/robots.txt` and `/sitemap.xml` (both languages, with photos; last change includes site-content edits)
  are written by the API.
* **IndexNow.** Bing and the other IndexNow engines are told within the hour when a page is added or changes
  (`seo/application/IndexNowNotifier`); its key is derived from `JWT_SECRET` and served at `/<key>.txt`. Only runs
  when `PUBLIC_URL` is an https address.
* **Share images.** Previews use a 1200×630 JPEG copy of the photo (`/api/media/share/…`, cached by nginx), since
  uploads are often WebP, which several apps won't show.
* **Admin.** *Site content → Search & sharing*: site name, home title and description (EN/HI), share image, and the
  Google / Bing verification codes, with live search-result and WhatsApp previews.
* **Address.** Canonical links use `PUBLIC_URL` when set (do set it once the site has its domain), else the address
  the request came in on.

## Analytics

**Staff → Analytics** (`/manage/analytics`) shows who is on the site and what interests them.

* **Who is recorded.** Every visitor, with no notice to accept. Staff (managers, admins) are never recorded, nor are
  bots.
* **What is recorded** (`analytics_sessions`, `analytics_events`, kept indefinitely): page views with the offering
  they're about and the time the page was visible, returns-calculator use, opening the invest flow, enquiries and
  sign-ups; per visit the device type / model, OS, browser, site language, screen, source (referrer or `utm_*`),
  landing page and an approximate country / state / city. **IP addresses are never stored** — the IP is looked up in
  an offline database (DB-IP "IP to City Lite", CC BY 4.0) and discarded. Signed-in visits are linked to the investor.
* **Live view.** Each open tab reports every 30 s (`PresenceRegistry`, in memory); "online" means heard from in
  the last 90 s.
* **Who sees what.** Managers: live visitors (investors by name, guests anonymous), offering performance, investor
  interest (with device type and city). Admins additionally: traffic overview, audience (device, OS, browser,
  place, language), sources and campaigns, every session.
* **Code.** Backend `analytics/` (collector, queries, dashboards); frontend `src/analytics/` (tracker,
  `track('CALCULATOR_USED', slug)` for actions) and `src/features/analytics/` (dashboards).
* **Location data.** `deploy/update-geoip.sh` downloads the database into `./geoip` (mounted read-only into the API);
  run it monthly from cron — the API picks up the new file within the hour. Without it, visits are recorded without
  a location.

---

## Run locally

Point the dev server at any backend with `API_PROXY=http://host:port npm run dev`.

```bash
# 1. Postgres
docker run -d --name mm-pg -e POSTGRES_DB=mittimoney -e POSTGRES_USER=mittimoney \
  -e POSTGRES_PASSWORD=mittimoney -p 5433:5432 postgres:17-alpine

# 2. API (storage falls back to ./data/uploads when no bucket is configured)
cd backend
DB_URL=jdbc:postgresql://localhost:5433/mittimoney ADMIN_PASSWORD=Admin12345 \
  SEED_DEMO_DATA=true DEMO_PASSWORD=Demo12345 mvn spring-boot:run

# 3. Web (proxies /api to :8080)
cd frontend && npm install && npm run dev   # http://localhost:5173
```

`SEED_DEMO_DATA=true` fills an empty database with demo offerings and example investors — local development only.
Demo logins when `DEMO_PASSWORD` is set too: `manager@mittimoney.com`, `investor@mittimoney.com`.

## Working on the code

```bash
# frontend
npm run typecheck      # strict TypeScript
npm run lint           # ESLint: TypeScript + React rules of hooks
npm run format         # Prettier (format:check in CI)
npm run build

# backend
mvn -DskipTests package
```

Both halves share `.editorconfig` (2 spaces; 4 for Java, XML and SQL). Before changing anything that touches live
data, take a `pg_dump` and rehearse on a local restore of it — real investors use the deployed app.

## Footer

Admin → Site content → Footer & social configures the whole footer, with a live preview of it on top: up to four
link columns, whether the contact column shows (and its title), the small print at the bottom left (`{year}` and
`{company}` are filled in), and any number of legal links at the bottom right. Each link, in a column or among the
legal ones, either goes to a page of the site (offerings, a home-page section, a shared form…), opens a web link,
email or phone number, shows text written in the console in a window over the page, opens an uploaded PDF in a
viewer window, or is just a label. Links can be hidden, reordered and written in English and Hindi. An open window
is in the address (`?doc=privacy`), so a policy can be linked to directly. Until the footer is first changed it is
the built-in one; *Back to the built-in footer* returns to it.

PDFs are checked by their bytes (10 MB at most), stored like other site files and served under
`/api/media/site/<id>.pdf`; they are the only site files the site's own pages may frame (`frame-ancestors 'self'`).
Phones get a card with an Open button instead of an embedded viewer.

## Forms

Admin → Forms builds forms with any mix of questions: short and long answers, email, phone, number, date, one choice,
many choices, dropdown, yes/no, star or 1–10 rating, an agreement box, and headings between sections. Each question
can be required or optional, carry help text and a placeholder in English and Hindi, and be shown only when an
earlier choice was answered a certain way.

- **Forms on the site.** *Request a call* (home page) and *Sign up* are forms too. Their built-in fields (name,
  email, phone, message / password) keep their exact look and can be moved and relabelled, but not removed; phone
  and message can be made required or hidden. Extra questions render in the same style. A call request's answers
  are kept with its lead (shown on the lead card in Leads); a sign-up's with the new account. Until the form design
  loads, or if it can't, the site falls back to the built-in fields alone. Passwords are never stored in responses.
- **Forms shared by link** live at `/f/<link>` with a colour, a one-page or one-question-at-a-time layout, and a
  thank-you screen. Drafts are invisible; closed forms show a polite note. With *Add each response to Leads*, a
  response also becomes a lead (the form needs a required question marked as the person's name and one as their
  email). Link previews use the form's title and description; the pages are `noindex`.
- **Responses** — totals, a 30-day chart, a summary per question, each response, and a spreadsheet download
  (UTF-8, so Hindi survives Excel). The API checks every answer against the form again, ignores answers to hidden
  questions, rate-limits by IP, and silently drops bots that fill a hidden decoy field.
- Answers are a snapshot (question wording included), so editing a form never rewrites old responses. Tables:
  `forms` (one JSON design per form) and `form_responses`.

## Festival looks

*Admin → Festivals* dresses the site for India's festivals — Diwali, Govardhan Puja, Bhai Dooj, Holi, Eid, Christmas,
New Year, Republic Day and more (24 in `frontend/src/festivals/calendar.ts`). On a festival day the public site (and,
if allowed, the investor app; never the staff consoles) takes the festival's accent colours, hangs a garland, plays its
animation (fireworks, diya sparks, gulal, snow, kites…) and shows a greeting card in English and Hindi.

* Each look (colours, decorations, animation, greeting) is in `frontend/src/festivals/looks.ts`; the accents are
  derived so they always pass the theme's readability checks.
* Fixed-date festivals repeat every year. Lunar ones carry suggested dates for 2026–27: check them on the admin page
  and set later years there. A year without dates shows nothing.
* Admins switch festivals on or off, change dates, and preview any look on the console or on the site
  (`/?festival=holi`). Their choices are one row in `festival_settings`; the animation code loads only on a festival day.
* Respects reduced motion (decorations stay, animation stops) and pauses while the tab is hidden.

## Deploy

The production stack runs on an OCI Always Free Ampere A1 VM:

* **PostgreSQL 17** in a container (OCI's managed PostgreSQL is not part of the free tier). Its data lives on the VM in
  `/home/ubuntu/postgres-mount`, outside Docker, owned by Postgres (uid 70, mode 700), so use `sudo` to look inside. On a
  new server, create it first with `sudo install -d -o 70 -g 70 -m 700 /home/ubuntu/postgres-mount`: the stack won't
  start without the folder, and deploys stop if it holds no database.
* **Staying Always Free:** Oracle can reclaim an instance when CPU, network and memory all stay under 20% for 7 days. The
  API holds a fixed 2 GB heap, which keeps memory use above that line. Check `MemoryUtilization` in OCI Monitoring after
  changing it.
* **Backups** are run by the API (`backup/`): a gzip `pg_dump` uploaded to object storage on the schedule set in
  *Admin → Backups* (days, time, bucket, folder, how many copies to keep — older ones are deleted after each
  success), or on demand with "Back up now". Every run is recorded (`backup_runs`); copies can be downloaded or
  deleted there. A scheduled run missed by a restart still starts within 6 hours. The API image carries the
  PostgreSQL 17 client for this.
* **OCI Object Storage** bucket `mittimoney-storage` (private, Standard tier, within the 20 GB free allowance)
  accessed through its S3-compatible API. Public property images are cached by nginx for 30 days to stay
  well under the free 50k requests/month.
* **https://mittimoney.com** — the web app and its API (`/api/*`) on one domain. The path a visit takes:
  Cloudflare (DNS, proxy, https) → **Apache** on the VM, port 80 → the web container on `127.0.0.1:3000`
  (nginx: static app, `/api` to the API container).
  * Cloudflare owns TLS: SSL mode *Flexible* (Cloudflare → origin is plain http) with *Always Use HTTPS* on, so
    the origin has no certificate and no port 443. Apache tells the app every visit was https.
  * The OCI security list admits port 80 from **Cloudflare's address ranges only**; 3000 is bound to localhost,
    so the app can't be reached around Apache. Open ports: 22 (SSH) and 80 (Cloudflare).
  * Apache serves only `mittimoney.com` (www redirects to it); the bare IP or any other host name gets 403
    (`deploy/apache/000-refuse.conf`). It passes on the visitor's address from `CF-Connecting-IP`.

```bash
cp .env.example .env   # on the server, then fill in secrets
sudo bash deploy/setup-apache.sh   # once on the server (re-run to refresh Cloudflare's address list)
```

**Deploying:** GitHub → Actions → **Production** → *Run workflow* on `main`. Nothing deploys on its own. On the
self-hosted runner on the VM, `deploy/release.sh` takes a database backup (`~/pre-deploy-backups`, last 7), updates
`/opt/mittimoney` (`.env` and `geoip/` stay), rebuilds the frontend and backend, waits for them to be healthy, and fails
the run unless both the server and the public site serve the new build. However the run ends, it removes every image no
container is using and trims Docker's build cache to 5 GB.

**Checking a deployment:** the build badge in the site footer and the console sidebar shows the workflow's run number.
Click it to compare the build of the website and the server, and see the commit and deploy time. The API reports its
build at `/api/public/build`; the page carries it in `<meta name="build-number">`. `deploy/deploy.sh`
(`SERVER=ubuntu@<server-ip>`) is a fallback that ships the working copy and shows as build "manual".

If Cloudflare adds address ranges, re-run `setup-apache.sh` and add them to the security list.
