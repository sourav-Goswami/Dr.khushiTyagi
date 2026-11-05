import { useAuthStore } from '@/stores/authStore';
import { useLocaleStore } from '@/i18n/localeStore';

/*
 * The site's analytics tracker. It runs for every visitor except staff.
 *
 * - A visitor id (this browser) and a session id (until 30 minutes idle) are kept in localStorage.
 * - Page views and a few actions are queued and sent in small batches; when a page is left, the time it was
 *   actually visible is sent so "time on page" ignores background tabs.
 * - While the tab is visible it says "still here" every 30 s, which drives the live view.
 * - Requests use fetch(keepalive) so the last batch survives the tab closing; failures are dropped silently.
 */

export type TrackedEvent = 'PAGE_VIEW' | 'CALCULATOR_USED' | 'INVEST_START' | 'LEAD_SUBMITTED' | 'SIGN_UP';

const VISITOR_KEY = 'mm.vid';
const SESSION_KEY = 'mm.sid';
const IDLE_MS = 30 * 60_000;
const FLUSH_MS = 4_000;
const HEARTBEAT_MS = 30_000;
const ENDPOINT = '/api/public/analytics';

interface Session {
  id: string;
  lastActivity: number;
  landingPath: string;
  referrerHost?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

interface QueuedEvent {
  id: string;
  type: TrackedEvent;
  path: string;
  propertySlug?: string;
  at: number;
}

interface CurrentPage {
  eventId: string;
  path: string;
  propertySlug?: string;
  visibleSince: number | null;
  visibleMs: number;
}

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // non-critical
  }
};

/** A random UUID. `crypto.randomUUID` exists only on HTTPS pages, so it is built from `getRandomValues`, which works everywhere. */
function uuid(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function visitorId(): string {
  const saved = read(VISITOR_KEY);
  if (saved) return saved;
  const id = uuid();
  write(VISITOR_KEY, id);
  return id;
}

/** The offering a page is about: its detail page, or the invest flow for it. */
export function propertySlugOf(path: string): string | undefined {
  return /^\/(?:properties|app\/invest)\/([a-z0-9-]+)\/?$/.exec(path)?.[1];
}

class Tracker {
  private enabled = false;
  private queue: QueuedEvent[] = [];
  private leaves: { eventId: string; durationMs: number }[] = [];
  private page: CurrentPage | null = null;
  private flushTimer: number | undefined;
  private heartbeat: number | undefined;

  constructor() {
    if (typeof window === 'undefined') return;
    document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? this.hide() : this.show()));
    window.addEventListener('pagehide', () => this.hide());
  }

  /** Turns recording on or off (staff signed in, staff pages, …). Turning off drops anything queued. */
  setEnabled(enabled: boolean) {
    if (enabled === this.enabled) return;
    this.enabled = enabled;
    if (enabled) {
      this.heartbeat = window.setInterval(() => this.ping(), HEARTBEAT_MS);
    } else {
      window.clearInterval(this.heartbeat);
      window.clearTimeout(this.flushTimer);
      this.queue = [];
      this.leaves = [];
      this.page = null;
    }
  }

  /** A page was opened. The previous page's visible time is reported with the next batch. */
  pageView(path: string) {
    if (!this.enabled || this.page?.path === path) return;
    this.closePage();
    this.session(); // starts the session on its first page, so the landing page and referrer are this one
    const propertySlug = propertySlugOf(path);
    const eventId = this.push('PAGE_VIEW', path, propertySlug);
    this.page = { eventId, path, propertySlug, visibleSince: document.visibilityState === 'visible' ? Date.now() : null, visibleMs: 0 };
    if (path.startsWith('/app/invest/') && propertySlug) this.push('INVEST_START', path, propertySlug);
    this.schedule();
  }

  /** Something worth counting happened on the current page. */
  event(type: Exclude<TrackedEvent, 'PAGE_VIEW'>, propertySlug?: string) {
    if (!this.enabled) return;
    this.push(type, this.page?.path ?? location.pathname, propertySlug ?? this.page?.propertySlug);
    this.schedule();
  }

  private push(type: TrackedEvent, path: string, propertySlug?: string): string {
    const id = uuid();
    this.queue.push({ id, type, path, propertySlug, at: Date.now() });
    return id;
  }

  private closePage() {
    if (!this.page) return;
    const { eventId, visibleSince, visibleMs } = this.page;
    const total = visibleMs + (visibleSince ? Date.now() - visibleSince : 0);
    this.leaves.push({ eventId, durationMs: Math.round(total) });
    this.page = null;
  }

  private schedule() {
    window.clearTimeout(this.flushTimer);
    this.flushTimer = window.setTimeout(() => this.flush(), this.queue.length >= 10 ? 0 : FLUSH_MS);
  }

  private hide() {
    if (!this.enabled) return;
    if (this.page?.visibleSince) {
      this.page.visibleMs += Date.now() - this.page.visibleSince;
      this.page.visibleSince = null;
      // Report the time so far; a later report for the same page only ever raises it.
      this.leaves.push({ eventId: this.page.eventId, durationMs: Math.round(this.page.visibleMs) });
    }
    this.flush();
    this.send('/leave', this.visit());
  }

  private show() {
    if (!this.enabled) return;
    if (this.page && !this.page.visibleSince) this.page.visibleSince = Date.now();
    this.ping();
  }

  private ping() {
    if (this.enabled && document.visibilityState === 'visible') this.send('/ping', this.visit());
  }

  private flush() {
    window.clearTimeout(this.flushTimer);
    if (!this.enabled || (this.queue.length === 0 && this.leaves.length === 0)) return;
    const now = Date.now();
    const events = this.queue.splice(0).map(({ at, ...e }) => ({ ...e, ageMs: Math.max(0, now - at) }));
    const leaves = this.leaves.splice(0);
    this.send('/collect', { visit: this.visit(), events, leaves });
  }

  /** The session, renewed after 30 idle minutes; where the visit came from is captured once, at its start. */
  private session(): Session {
    const now = Date.now();
    let session: Session | null = null;
    try {
      session = JSON.parse(read(SESSION_KEY) ?? 'null');
    } catch {
      session = null;
    }
    if (!session || now - session.lastActivity > IDLE_MS) {
      const url = new URL(location.href);
      let referrerHost: string | undefined;
      try {
        const ref = document.referrer ? new URL(document.referrer) : null;
        referrerHost = ref && ref.host !== location.host ? ref.hostname : undefined;
      } catch {
        referrerHost = undefined;
      }
      session = {
        id: uuid(),
        lastActivity: now,
        landingPath: location.pathname,
        referrerHost,
        utmSource: url.searchParams.get('utm_source') ?? undefined,
        utmMedium: url.searchParams.get('utm_medium') ?? undefined,
        utmCampaign: url.searchParams.get('utm_campaign') ?? undefined,
      };
    }
    session.lastActivity = now;
    write(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  private visit() {
    const session = this.session();
    return {
      visitorId: visitorId(),
      sessionId: session.id,
      path: this.page?.path ?? location.pathname,
      propertySlug: this.page?.propertySlug,
      language: useLocaleStore.getState().locale,
      browserLanguage: navigator.language,
      screen: `${window.screen.width}x${window.screen.height}`,
      touch: navigator.maxTouchPoints > 1,
      referrerHost: session.referrerHost,
      utmSource: session.utmSource,
      utmMedium: session.utmMedium,
      utmCampaign: session.utmCampaign,
      landingPath: session.landingPath,
    };
  }

  private send(path: string, body: unknown) {
    const token = useAuthStore.getState().accessToken;
    void fetch(ENDPOINT + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
      keepalive: true,
      credentials: 'omit',
    }).catch(() => undefined);
  }
}

export const tracker = new Tracker();

/** Records an action on the current page, e.g. `track('CALCULATOR_USED', slug)`. A no-op for staff. */
export function track(type: Exclude<TrackedEvent, 'PAGE_VIEW'>, propertySlug?: string) {
  tracker.event(type, propertySlug);
}
