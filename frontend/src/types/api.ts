/**
 * API contracts mirrored from the Spring Boot backend (the `web` packages' response records).
 * Monetary values are rupees serialised as JSON numbers.
 */

export type Role = 'ADMIN' | 'MANAGER' | 'INVESTOR';
export type UserStatus = 'ACTIVE' | 'DISABLED';

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
  lastLoginAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: User;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiProblem {
  status: number;
  code: string;
  detail: string;
  errors?: Record<string, string>;
}

// ---------------------------------------------------------------- properties

export type PropertyStatus = 'DRAFT' | 'COMING_SOON' | 'OPEN' | 'FULLY_FUNDED' | 'EXITED';
export type PropertyType = 'APARTMENT' | 'VILLA' | 'PENTHOUSE' | 'FARMHOUSE' | 'BUNGALOW' | 'COMMERCIAL' | 'LAND';

export interface PropertySummary {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  locality: string;
  city: string;
  state: string;
  type: PropertyType;
  status: PropertyStatus;
  tag?: string;
  coverImageUrl?: string;
  assetValue: number;
  currentValuation: number;
  unitPrice: number;
  unitValue: number;
  totalUnits: number;
  minUnits: number;
  minInvestment: number;
  unitsSold: number;
  unitsAvailable: number;
  fundedPercent: number;
  subscribedPercent: number;
  /** Rental yield of the asset (informational). */
  grossYield: number;
  /** Annual return promised on the amount invested, credited daily. */
  promisedReturn: number;
  /** How long an investment earns before it matures into the investor's balance. */
  termMonths: number;
  holdingPeriodYears: number;
  areaSqft?: number;
  bedrooms?: number;
  bathrooms?: number;
  featured: boolean;
  /** Hindi versions of the card text; missing ones show the English. */
  hi?: PropertyHindiSummary;
}

export interface PropertyHindiSummary {
  name?: string;
  tagline?: string;
  locality?: string;
  city?: string;
  state?: string;
}

/** Hindi text for an offering, as entered on the offering form; blank fields show the English. */
export interface PropertyHindi extends PropertyHindiSummary {
  description?: string;
  tenant?: string;
  highlights: string[];
}

/** Hindi names of public offerings, for screens that only know a property by id or slug. */
export interface PropertyHindiName {
  id: string;
  slug: string;
  englishName: string;
  name?: string;
  locality?: string;
  city?: string;
}

export interface PropertyDetail {
  summary: PropertySummary;
  description?: string;
  highlights: string[];
  images: { id: string; url: string; sortOrder: number }[];
  documents: { id: string; title: string; fileName: string; sizeBytes: number; uploadedAt: string }[];
  targetMultiple?: number;
  tenant?: string;
  monthlyRent?: number;
  investorCount: number;
  fundedAt?: string;
  exitedAt?: string;
  valuations: { valuedOn: string; valuation: number; note?: string }[];
  distributions: { periodLabel: string; type: DistributionType; perUnitAmount: number; netAmount: number; declaredAt: string }[];
  hi?: { description?: string; tenant?: string; highlights: string[] };
}

export interface CapTableEntry {
  investorId: string;
  investorName: string;
  investorEmail: string;
  units: number;
  ownershipPercent: number;
  costBasis: number;
}

export interface PropertyUpsert {
  name: string;
  tagline?: string;
  description?: string;
  locality: string;
  city: string;
  state: string;
  type: PropertyType;
  tag?: string;
  grossYield: number;
  promisedReturn: number;
  termMonths: number;
  targetMultiple?: number;
  holdingPeriodYears: number;
  areaSqft?: number;
  bedrooms?: number;
  bathrooms?: number;
  tenant?: string;
  monthlyRent?: number;
  featured: boolean;
  highlights: string[];
  assetValue: number;
  totalUnits: number;
  minUnits: number;
  hi: PropertyHindi;
}

// ---------------------------------------------------------------- investments

export type InvestmentStatus = 'PENDING_PAYMENT' | 'PAYMENT_SUBMITTED' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED';
export type PaymentMethod = 'BANK_TRANSFER' | 'RAZORPAY' | 'BALANCE';

export interface Investment {
  id: string;
  reference: string;
  propertyId: string;
  propertySlug?: string;
  propertyName?: string;
  propertyImageUrl?: string;
  units: number;
  unitPrice: number;
  amount: number;
  status: InvestmentStatus;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  rejectionReason?: string;
  expiresAt: string;
  createdAt: string;
  paymentSubmittedAt?: string;
  decidedAt?: string;
  investor?: { id: string; name: string; email: string };
}

export interface GatewayCheckout {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  name: string;
  email: string;
  contact?: string;
}

export interface SubscriptionResult {
  investment: Investment;
  checkout?: GatewayCheckout;
}

/** The bank account investors transfer subscription money to (Admin → Receiving account). */
export interface ReceivingAccount {
  accountName: string;
  accountNumber: string;
  ifsc: string;
  bankName: string;
  branch: string;
}

export interface ReceivingAccountState {
  account: ReceivingAccount;
  updatedAt: string;
  updatedBy?: string | null;
}

export interface PaymentOptions {
  bankTransfer: ReceivingAccount;
  online: { enabled: boolean; maxAmount?: number };
}

// ---------------------------------------------------------------- portfolio

export interface Position {
  propertyId: string;
  slug: string;
  name: string;
  locality: string;
  imageUrl?: string;
  status: PropertyStatus;
  /** Identifies the running investment (for an early exit). */
  holdingId: string;
  investmentStatus: 'ACTIVE' | 'EXITING' | 'CLOSED';
  /** The promise this investment carries (fixed when its units were first allotted). */
  promisedReturn: number;
  termStartedOn: string;
  maturesOn: string;
  units: number;
  lockedUnits: number;
  ownershipPercent: number;
  costBasis: number;
  unitValue: number;
  currentValue: number;
  dailyEarning: number;
  earned: number;
  exitProceeds: number;
  totalReturn: number;
  totalReturnPercent: number;
}

export interface Portfolio {
  invested: number;
  currentValue: number;
  earned: number;
  exitProceeds: number;
  dailyEarning: number;
  totalReturn: number;
  totalReturnPercent: number;
  positions: Position[];
}

export type ActivityType =
  'SUBSCRIPTION' | 'REINVESTMENT' | 'DAILY_EARNINGS' | 'MATURED' | 'WITHDRAWAL' | 'EARLY_EXIT' | 'EXIT_PROCEEDS' | 'UNITS_BOUGHT' | 'UNITS_SOLD';

export interface ActivityItem {
  /** Absent for daily-earnings rows, which summarise a day across properties. */
  id?: string;
  type: ActivityType;
  propertyName?: string;
  propertySlug?: string;
  detail: string;
  amount: number;
  direction: 'IN' | 'OUT';
  status: string;
  at: string;
  propertyCount?: number;
}

// ---------------------------------------------------------------- earnings

export interface EarningsSummary {
  /** Matured money: withdraw it or reinvest it. */
  balance: number;
  withdrawalsInProgress: number;
  withdrawn: number;
  reinvested: number;
  /** Amount invested in running terms, and the returns they have been credited so far. */
  invested: number;
  growing: number;
  runningInvestments: number;
  nextMaturityOn?: string;
  nextMaturityAmount?: number;
  /** What running terms are credited per day; the live counter grows at this rate. */
  dailyRate: number;
  totalEarned: number;
  creditedThrough: string;
  /** Start of the first day not yet credited. */
  accruingSince: string;
  minWithdrawal: number;
  recentDays: { day: string; amount: number; properties: number }[];
  byMonth: { month: string; amount: number }[];
}

export interface CompletedTerm {
  id: string;
  propertyName: string;
  propertySlug: string;
  units: number;
  principal: number;
  returns: number;
  total: number;
  startedOn: string;
  maturedOn: string;
}

export type WithdrawalStatus = 'AWAITING_MANAGER' | 'AWAITING_ADMIN' | 'APPROVED' | 'PAID' | 'REJECTED' | 'CANCELLED';

export interface Withdrawal {
  id: string;
  reference: string;
  amount: number;
  status: WithdrawalStatus;
  /** An early exit of a whole investment — needs a manager's and then an admin's approval. */
  early: boolean;
  propertyName?: string;
  principal?: number;
  returns?: number;
  managerApprovedAt?: string;
  adminApprovedAt?: string;
  bankAccountHolder: string;
  bankAccountNumber: string;
  bankIfsc: string;
  paymentReference?: string;
  rejectionReason?: string;
  requestedAt: string;
  decidedAt?: string;
  investorId?: string;
  investorName?: string;
  investorEmail?: string;
}

// ---------------------------------------------------------------- onboarding

export type ResidenceStatus = 'INDIAN' | 'NRI';
export type InvestmentBudget = 'BELOW_10L' | 'FROM_10L_TO_20L' | 'FROM_20L_TO_30L' | 'FROM_30L_TO_40L' | 'FROM_40L_TO_50L' | 'ABOVE_50L';
export type PreviousInvestment = 'STOCKS' | 'MUTUAL_FUNDS' | 'GOLD' | 'REAL_ESTATE' | 'FIXED_DEPOSITS' | 'CRYPTO' | 'OTHER' | 'NONE';

/** The investor's onboarding answers; `completed` unlocks investing. */
export interface InvestorProfile {
  completed: boolean;
  mobile?: string;
  residenceStatus?: ResidenceStatus;
  indianState?: string;
  dateOfBirth?: string;
  preferredCities: string[];
  previousInvestments: PreviousInvestment[];
  /** The investor's own words when they picked OTHER. */
  previousInvestmentsOther?: string;
  investmentBudget?: InvestmentBudget;
  completedAt?: string;
}

export interface OnboardingAnswers {
  /** 10 digits, without +91. */
  mobile: string;
  residenceStatus: ResidenceStatus;
  indianState?: string;
  dateOfBirth: string;
  preferredCities: string[];
  previousInvestments: PreviousInvestment[];
  previousInvestmentsOther?: string;
  investmentBudget: InvestmentBudget;
}

export interface InvestorRow {
  userId: string;
  fullName: string;
  email: string;
  phone?: string;
  joinedAt: string;
  onboarded: boolean;
  residenceStatus?: ResidenceStatus;
  indianState?: string;
  preferredCities: string[];
  previousInvestments: PreviousInvestment[];
  previousInvestmentsOther?: string;
  investmentBudget?: InvestmentBudget;
  onboardedAt?: string;
  invested: number;
}

export interface PayoutAccount {
  accountHolder: string;
  /** Masked, e.g. "•••• 1510". */
  accountNumber: string;
  ifsc: string;
}

// ---------------------------------------------------------------- distributions

export type DistributionType = 'EXIT';

export interface DistributionSummary {
  id: string;
  propertyId: string;
  propertyName?: string;
  type: DistributionType;
  periodLabel: string;
  grossAmount: number;
  expenses: number;
  netAmount: number;
  perUnitAmount: number;
  status: 'DECLARED' | 'PAID';
  note?: string;
  declaredAt: string;
  paidAt?: string;
}

export interface DistributionDetail {
  distribution: DistributionSummary;
  payouts: {
    id: string;
    investorId: string;
    investorName?: string;
    investorEmail?: string;
    units: number;
    amount: number;
    status: 'PENDING' | 'PAID';
    paidAt?: string;
  }[];
}

export interface MyPayout {
  id: string;
  propertyId: string;
  propertyName: string;
  propertySlug: string;
  type: DistributionType;
  periodLabel: string;
  units: number;
  perUnitAmount: number;
  amount: number;
  status: 'PENDING' | 'PAID';
  declaredAt: string;
  paidAt?: string;
}

// ---------------------------------------------------------------- platform

export interface PublicStats {
  assetsUnderManagement: number;
  liveProperties: number;
  investors: number;
  returnsCredited: number;
  averagePromisedReturn: number;
}

export interface ManagerQueues {
  newInvestors: number;
  paymentsToVerify: number;
  awaitingPayment: number;
  tradesToSettle: number;
  withdrawalsToPay: number;
  earlyWithdrawalsToReview: number;
  earlyWithdrawalsForAdmin: number;
  newLeads: number;
  capitalRaised: number;
}

export interface AdminOverview {
  platform: PublicStats;
  queues: ManagerQueues;
  usersByRole: Partial<Record<Role, number>>;
  capitalRaisedByMonth: { month: string; amount: number }[];
}

export interface AuditEvent {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  detail?: string;
  createdAt: string;
}

export type LeadType = 'CONTACT' | 'CALLBACK' | 'FORM';
export type LeadStatus = 'NEW' | 'CONTACTED' | 'CLOSED';
export type LeadOutcome = 'INVESTED' | 'INTERESTED_LATER' | 'NOT_INTERESTED' | 'NOT_REACHABLE' | 'WRONG_DETAILS' | 'OTHER';
export type LeadChannel = 'PHONE' | 'WHATSAPP' | 'EMAIL' | 'IN_PERSON';

export interface ClosingReport {
  outcome: LeadOutcome;
  channel: LeadChannel;
  note: string;
  followUpOn?: string;
  closedAt: string;
  closedBy: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message?: string;
  type: LeadType;
  status: LeadStatus;
  createdAt: string;
  closingReport?: ClosingReport;
  /** The form the lead came through, with the answers beyond name, email, phone and message. */
  form?: { formId: string; title: string; answers: FormAnswer[] };
}

// ---------------------------------------------------------------- forms

export type FieldType =
  | 'SHORT_TEXT'
  | 'LONG_TEXT'
  | 'EMAIL'
  | 'PHONE'
  | 'NUMBER'
  | 'DATE'
  | 'SINGLE_CHOICE'
  | 'MULTI_CHOICE'
  | 'DROPDOWN'
  | 'RATING'
  | 'YES_NO'
  | 'CONSENT'
  | 'STATEMENT';

export type FormPlacement = 'CALLBACK' | 'SIGNUP';
export type FormStatus = 'DRAFT' | 'OPEN' | 'CLOSED';
export type FormTheme = 'brass' | 'moss' | 'terra' | 'ink' | 'sky' | 'rose';

export interface FormOption {
  id: string;
  label: LocalizedText;
}

/**
 * One question. `system` marks a built-in field of a placed form (name, email…), `contact` the questions a shared form
 * turns into a lead. `min`/`max`: a number's range, a rating's scale, how many boxes to tick, or a text's length.
 */
export interface FormField {
  id: string;
  type: FieldType;
  label?: LocalizedText;
  help?: LocalizedText;
  placeholder?: LocalizedText;
  required?: boolean;
  hidden?: boolean;
  system?: string;
  contact?: 'name' | 'email' | 'phone';
  options?: FormOption[];
  min?: number;
  max?: number;
  showIf?: { field: string; equals: string };
}

export interface FormSettings {
  submitLabel?: LocalizedText;
  successTitle?: LocalizedText;
  successMessage?: LocalizedText;
  layout?: 'classic' | 'conversational';
  createLead?: boolean;
  theme?: FormTheme;
}

export interface FormContent {
  title: LocalizedText;
  description?: LocalizedText;
  fields: FormField[];
  settings: FormSettings;
}

export interface PublicForm {
  slug: string;
  placement?: FormPlacement;
  status: FormStatus;
  content: FormContent;
}

export interface AdminForm extends PublicForm {
  id: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface FormSummary {
  id: string;
  slug: string;
  placement?: FormPlacement;
  status: FormStatus;
  title: LocalizedText;
  theme?: FormTheme;
  questions: number;
  responses: number;
  lastResponseAt?: string;
  /** Responses per day, oldest first, ending today (India time). */
  trend: number[];
  updatedAt: string;
}

export interface FormAnswer {
  field: string;
  label: string;
  type: FieldType;
  value: string | number | boolean | string[];
  display: string;
  system: boolean;
}

export interface FormResponse {
  id: string;
  answers: FormAnswer[];
  leadId?: string;
  userId?: string;
  locale?: string;
  createdAt: string;
}

/** Answers keyed by question id, as the browser holds them while someone fills a form in. */
export type AnswerValues = Record<string, string | string[] | number | boolean | undefined>;

/** A piece of public-site copy in both languages; a blank Hindi version falls back to English. */
export interface LocalizedText {
  en: string;
  hi: string;
}

/** The public site's admin-editable content. */
export interface SiteContent {
  /** Uploaded artwork; blank keeps the built-in files. `wordmark` is the large word across the footer. */
  brand: {
    logoUrl: string;
    logoLightUrl: string;
    stackedUrl: string;
    stackedLightUrl: string;
    markUrl: string;
    faviconUrl: string;
    wordmark: string;
  };
  company: {
    name: string;
    email: string;
    phone: string;
    /** Digits with country code, e.g. 919218467500; empty hides WhatsApp. */
    whatsapp: string;
    address: LocalizedText;
    mapUrl: string;
  };
  hero: {
    badgeLabel: LocalizedText;
    badge: LocalizedText;
    taglineLead: LocalizedText;
    taglineAccent: LocalizedText;
    /** May wrap one phrase in **double asterisks** to highlight it. */
    subtitle: LocalizedText;
    imageUrl: string;
  };
  footerTagline: LocalizedText;
  social: { instagram: string; linkedin: string; youtube: string; x: string; facebook: string };
  story: { year: string; title: LocalizedText; body: LocalizedText }[];
  faq: { q: LocalizedText; a: LocalizedText }[];
  /** Landing sections in display order; the hero is always first and the footer last. */
  layout: { id: string; visible: boolean }[];
  /** Per-section overrides of the built-in landing copy (see `site/copySchema.ts`). */
  copy: Record<string, Record<string, unknown>>;
  /** Colours that differ from the built-in palette, by token (`brass: '#2f8f8a'`) — see `site/theme.ts`. */
  theme?: Record<string, string>;
  /** Search results and link previews; blanks fall back to the hero. Absent on content saved before it existed. */
  seo?: SiteSeo;
  /** The footer as configured in Site content; absent means the built-in footer. */
  footer?: SiteFooter;
}

/** What a footer link does: go to a page, open a website, show text in a window, open a PDF, or nothing. */
export type FooterLinkKind = 'PAGE' | 'URL' | 'TEXT' | 'FILE' | 'NONE';

export interface FooterLink {
  id: string;
  label: LocalizedText;
  kind: FooterLinkKind;
  href?: string;
  body?: LocalizedText;
  fileUrl?: string;
  fileName?: string;
  /** "Last updated" note shown with a text or a document. */
  updated?: string;
  hidden: boolean;
}

export interface FooterColumn {
  id: string;
  title: LocalizedText;
  links: FooterLink[];
}

export interface SiteFooter {
  /** Bottom-left line; `{year}` and `{company}` are filled in. */
  smallPrint: LocalizedText;
  contactTitle: LocalizedText;
  showContact: boolean;
  columns: FooterColumn[];
  legal: FooterLink[];
}

export interface SiteSeo {
  siteName: string;
  title: { en: string; hi?: string } | null;
  description: { en: string; hi?: string } | null;
  shareImageUrl: string;
  googleVerification: string;
  bingVerification: string;
}

// ---------------------------------------------------------------- analytics

export type AnalyticsAudience = 'ALL' | 'INVESTORS' | 'GUESTS';
export type AnalyticsDevice = 'MOBILE' | 'TABLET' | 'DESKTOP';

/** Dashboard filters; every field is optional (no dates = last 7 days). */
export interface AnalyticsParams {
  from?: string;
  to?: string;
  propertyId?: string;
  audience?: AnalyticsAudience;
  device?: AnalyticsDevice;
  os?: string;
  browser?: string;
  country?: string;
  region?: string;
  city?: string;
  source?: string;
  language?: string;
}

/** Fields after "admin" are only sent to admins. */
export interface LiveVisitor {
  sessionId: string;
  investor: boolean;
  userId?: string;
  name?: string;
  path: string;
  propertyId?: string;
  propertyName?: string;
  pageSince: string;
  lastSeen: string;
  deviceType: AnalyticsDevice;
  city?: string;
  language?: string;
  deviceModel?: string;
  os?: string;
  browser?: string;
  region?: string;
  country?: string;
  source?: string;
}

export interface LiveAnalytics {
  online: number;
  investors: number;
  guests: number;
  visitors: LiveVisitor[];
  pages: { path: string; propertyId?: string; propertyName?: string; viewers: number; investors: number }[];
  pulse: { minute: string; pageViews: number; visitors: number }[];
  at: string;
}

export interface AnalyticsTotals {
  visitors: number;
  sessions: number;
  pageViews: number;
  investors: number;
  propertyViews: number;
  investStarts: number;
  calculatorUses: number;
  leads: number;
  signUps: number;
  avgPageSeconds: number;
  avgSessionSeconds: number;
  bounceRate: number;
}

export interface AnalyticsFunnel {
  visitors: number;
  propertyViewers: number;
  investStarters: number;
  subscribers: number;
  confirmedInvestors: number;
  subscriptions: number;
  confirmedSubscriptions: number;
  confirmedAmount: number;
}

export interface AnalyticsOverview {
  current: AnalyticsTotals;
  previous: AnalyticsTotals;
  unit: 'hour' | 'day' | 'week' | 'month';
  series: { bucket: string; visitors: number; pageViews: number; investors: number }[];
  funnel: AnalyticsFunnel;
  subscriptions: { count: number; confirmed: number; confirmedAmount: number };
}

export interface PropertyAnalytics {
  id: string;
  name: string;
  slug: string;
  status: PropertyStatus;
  locality: string;
  city: string;
  imageUrl?: string;
  views: number;
  visitors: number;
  investors: number;
  avgSeconds: number;
  investStarts: number;
  calculatorUses: number;
  subscriptions: number;
  confirmed: number;
  confirmedAmount: number;
  conversion: number;
  trend: number[];
}

export type InterestSignal = 'HOT' | 'WARM' | 'BROWSING';

export interface InvestorAnalytics {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  sessions: number;
  pageViews: number;
  propertyViews: number;
  properties: number;
  investStarts: number;
  calculatorUses: number;
  propertySeconds: number;
  lastSeen: string;
  topPropertyId?: string;
  topPropertyName?: string;
  topPropertyViews: number;
  invested: boolean;
  score: number;
  signal: InterestSignal;
  online: boolean;
}

/** Fields after "admin" are only sent to admins. */
export interface AnalyticsSession {
  id: string;
  startedAt: string;
  lastSeenAt: string;
  pageViews: number;
  deviceType: AnalyticsDevice;
  city?: string;
  visitorId?: string;
  userId?: string;
  userName?: string;
  deviceModel?: string;
  os?: string;
  osVersion?: string;
  browser?: string;
  browserVersion?: string;
  country?: string;
  region?: string;
  language?: string;
  screen?: string;
  source?: string;
  referrerHost?: string;
  utmCampaign?: string;
  landingPath?: string;
}

export type AnalyticsEventType = 'PAGE_VIEW' | 'CALCULATOR_USED' | 'INVEST_START' | 'LEAD_SUBMITTED' | 'SIGN_UP';

export interface AnalyticsEvent {
  id: string;
  sessionId: string;
  type: AnalyticsEventType;
  path: string;
  propertyId?: string;
  propertyName?: string;
  at: string;
  durationMs?: number;
}

export interface PropertyInterest {
  propertyId: string;
  name: string;
  slug: string;
  imageUrl?: string;
  views: number;
  seconds: number;
  lastAt: string;
  investStarts: number;
  calculatorUses: number;
  invested: number;
}

export interface InvestorAnalyticsDetail {
  person: { id: string; name: string; email: string; phone?: string; role: Role; joinedAt: string; lastLoginAt?: string };
  stats?: InvestorAnalytics;
  interests: PropertyInterest[];
  sessions: AnalyticsSession[];
  timeline: AnalyticsEvent[];
  online: boolean;
  currentPath?: string;
}

export interface AnalyticsSlice {
  value: string;
  visitors: number;
  sessions: number;
  pageViews: number;
}

export interface AnalyticsOptions {
  values: Record<'os' | 'browser' | 'country' | 'region' | 'city' | 'source' | 'language', string[]>;
  properties: { id: string; name: string }[];
}

// ------------------------------------------------------------------ backups (admin)

export type Weekday = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export interface BackupSettings {
  enabled: boolean;
  /** India time, "03:00" (the server may add seconds). */
  runAt: string;
  days: Weekday[];
  /** Where backups go; `customBucket` is false when it's the site's own bucket. */
  bucket: string;
  customBucket?: boolean;
  /** Folder inside the bucket, e.g. "backups/" ("" = the bucket's top). */
  prefix: string;
  keep: number;
}

export interface BackupRun {
  id: string;
  trigger: 'SCHEDULED' | 'MANUAL';
  status: 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  stage?: 'DUMPING' | 'UPLOADING' | 'PRUNING' | null;
  startedAt: string;
  finishedAt?: string | null;
  triggeredByName?: string | null;
  bucket?: string | null;
  objectKey?: string | null;
  sizeBytes?: number | null;
  pruned?: number | null;
  error?: string | null;
}

export interface BackupFile {
  name: string;
  sizeBytes: number;
  lastModified: string;
}

export interface BackupOverview {
  settings: BackupSettings;
  defaultBucket: string;
  /** False in local development (backups go to a folder on disk). */
  remote: boolean;
  nextRunAt?: string | null;
  runs: BackupRun[];
  files: BackupFile[];
  totalBytes: number;
  filesError?: string | null;
}

export interface BackupConnectionCheck {
  ok: boolean;
  bucket: string;
  prefix: string;
  millis: number;
  backups: number;
  error?: string | null;
}

/** Festival looks (Admin → Festivals): the admin's switches over the calendar built into the web app. */
export interface FestivalWindow {
  start: string;
  end: string;
}

export interface FestivalConfig {
  enabled: boolean;
  dates: Record<string, FestivalWindow>;
}

export interface FestivalSettings {
  enabled: boolean;
  colours: boolean;
  effects: boolean;
  greeting: boolean;
  investorApp: boolean;
  festivals: Record<string, FestivalConfig>;
}
