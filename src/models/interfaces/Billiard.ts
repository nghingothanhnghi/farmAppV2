// src/models/interfaces/Billiard.ts
// Response shapes inferred from the API spec. Money = decimal STRINGS (no float math).

export type TableStatus = 'available' | 'playing' | 'reserved' | 'maintenance';

// for purpose filtering by group
export const TABLE_STATUSES: TableStatus[] = [
  'available',
  'playing',
  'reserved',
  'maintenance',
];

export type PaymentMethod = 'cash' | 'bank_transfer' | 'stripe';

/** Method shown on a bill: a single method, or `split` when several lines were used. */
export type BillPaymentMethod = PaymentMethod | 'split';
/** Method of one payment line (Stripe cannot be part of a split). */
export type LineMethod = 'cash' | 'bank_transfer';
export type LineStatus = 'pending' | 'completed' | 'cancelled' | 'voided' | 'failed';

/** Present only on a pending bank_transfer line. */
export interface TransferInstruction {
  bank_code: string | null;
  account_no: string | null;
  account_name: string | null;
  amount: string;
  /** e.g. "PAY7L2" - the bank feed matches the payment by this memo. */
  memo: string;
  /** Draw as a QR code; null when no bank account is configured. */
  qr_payload: string | null;
  /** Hosted QR image fallback. */
  qr_image_url: string | null;
  /** Timestamp without offset = UTC. */
  expires_at: string | null;
}

export interface PaymentLine {
  id: number;
  method: LineMethod;
  amount: string;
  status: LineStatus;
  cash_tendered: string | null;
  change_given: string | null;
  payment_reference: string | null;
  note: string | null;
  confirmed_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
  transfer: TransferInstruction | null;
}

/** Body of POST /sessions/{id}/pay for a single method. */
export interface PayOnePayload {
  payment_method: PaymentMethod;
  /** Only with payment_method "cash". Leave out for an exact payment. */
  cash_tendered?: number;
}

export interface SplitLinePayload {
  method: LineMethod;
  amount: number;
  cash_tendered?: number;
  note?: string;
}

/** Body of POST /sessions/{id}/pay for a split: 1-6 lines that add up to balance_due. */
export interface PaySplitPayload {
  payments: SplitLinePayload[];
}

/** Never both shapes at once. */
export type PayPayload = PayOnePayload | PaySplitPayload;

export interface BilliardTable {
  id: number;
  name: string;
  status: TableStatus;
  hourly_rate: string;
}

export interface TableCreate {
  name: string;
  hourly_rate: string;
}

export interface TableUpdate {
  name?: string;
  hourly_rate?: string;
}

export interface TableDeactivateResponse {
  message: string;
  id: number;
  is_active: boolean;
}

/** Optional controls accepted when a cashier opens a table. */
export interface StartTablePayload {
  /** Countdown only (1-1440); billing continues to use the real elapsed time. */
  planned_minutes?: number;
  /** An active package owned by this club. Never send together with planned_minutes (422). */
  package_id?: number;
}

/* TableStatusAction is a command the frontend sends to Backend change that state: */
export type TableStatusAction = 'reserve' | 'maintenance' | 'release';

export interface SessionCancelPayload {
  /** Required by the API; at least three characters. */
  reason: string;
}

/** POST /sessions/bulk-stop: 1 to 20 distinct session ids. */
export interface BulkStopPayload {
  session_ids: number[];
}

/** `stopped` and `already_stopped` carry the bill; `failed` means that table was not changed. */
export type BulkStopStatus = 'stopped' | 'already_stopped' | 'failed';

export interface BulkStopResult {
  session_id: number;
  status: BulkStopStatus;
  bill: BillResponse | null;
  /** Only when `status` is `failed`. */
  error?: string | null;
  /** HTTP status the single stop would have returned (404 unknown or other club, 409 wrong state). */
  error_status?: number | null;
}

export interface BulkStopResponse {
  /** One stop time for every table. null when nothing was stopped. */
  stopped_at: string | null;
  stopped_count: number;
  already_stopped_count: number;
  failed_count: number;
  /** Same order as the ids that were sent. */
  results: BulkStopResult[];
}

/** Send exactly one of amount or percent. Zero amount removes a discount. */
export interface SessionDiscountPayload {
  amount?: number;
  percent?: number;
  /** Required for a non-zero discount; optional when amount is zero (remove). */
  reason?: string;
}

export interface ActiveTable {
  table_id: number;      // mapped from `id`
  table_name?: string;   // mapped from `name`
  session_id: number;
  start_time: string; // UTC ISO
  elapsed_minutes: number;
  /** Rate of the pricing rule frozen at session start (may differ from the table's own rate). */
  hourly_rate?: string;
  /** Not exposed by the backend yet - rendered only when present. */
  pricing_rule_name?: string | null;
  current_table_fee: string;
  current_product_fee: string;
  /** Discount currently applied to the running subtotal. */
  current_discount?: string;
  current_total: string;
  ends_at?: string | null;
  remaining_seconds?: number | null;
  is_overtime?: boolean;
  /** Session started with a package (frozen name). */
  package_name?: string | null;
  /** Minutes beyond the package so far. */
  overtime_minutes?: number | null;
  /** A controller asked for a package the server could not apply: payment is blocked until resolved. */
  needs_billing_review?: boolean;
  requested_package_id?: number | null;
  billing_review_reason?: string | null;
  currency?: string; // not sent; falls back to DEFAULT_CURRENCY
}

export interface SessionStart {
  session_id: number;
  table_id: number;
  start_time: string;
  /** Set for timed play and package starts. */
  ends_at?: string | null;
  opened_by: number | string;
}

export interface BillItem {
  id?: number;
  product_id?: number | null; // null once the product is deleted; row is a snapshot
  variant_id?: number | null;
  product_name: string;
  quantity: number;
  unit_price: string;
  total_price: string;
  /** Free units included by the session's package (unit_price "0.00"). */
  from_package?: boolean;
}

/** Known billing policies. Old bills may carry `rounded_hour`; unknown values must still render. */
export type BillingPolicy = 'per_minute' | 'hourly' | 'block' | 'minimum_hour' | 'rounded_hour';

/** Params frozen with the session. Both keys are optional; the object may be empty or null. */
export type PricingParams = {
  block_minutes?: number;
  min_minutes?: number;
  [key: string]: unknown;
};

export type BillState = 'active' | 'stopped' | 'pending' | 'paid' | 'cancelled';

export interface BillResponse {
  session_id: number;
  table_id: number;
  table_name?: string;
  start_time: string;
  end_time?: string | null; // null/absent => still running
  duration_minutes?: number;
  /** Rate of the rule picked at session start - NOT necessarily the table's own rate. */
  hourly_rate?: string;
  /** BillingPolicy, but typed loosely so an unexpected value never breaks the UI. */
  billing_policy?: BillingPolicy | (string & {});
  /** e.g. "Happy hour". null = no rule matched, or session older than pricing rules. */
  pricing_rule_name?: string | null;
  /** e.g. {"block_minutes": 30}. {} or null when none. */
  pricing_params?: PricingParams | null;
  total_table_fee: string;
  total_product_fee: string;
  items: BillItem[];
  grand_total: string;
  /** `active`, `completed`, or `cancelled`; payment_state is kept for payment UI. */
  status?: 'active' | 'completed' | 'cancelled' | (string & {});
  cancel_reason?: string | null;
  discount?: string;
  /** Present when the discount was entered as a percentage. */
  discount_percent?: string | null;
  discount_reason?: string | null;
  discounted_by?: string | null;
  cancelled_at?: string | null;
  cancelled_by?: string | null;
  ends_at?: string | null;
  planned_minutes?: number | null;
  /** Package snapshot frozen at start. The package price covers table time only. */
  package_name?: string | null;
  package_price?: string | null;
  package_minutes?: number | null;
  /** Minutes beyond the package, billed by the normal rule. null until stopped. */
  overtime_minutes?: number | null;
  /** true: payment is blocked (409) until a user with the resolve permission decides. */
  needs_billing_review?: boolean;
  /** What the controller asked for. History: never overwritten. */
  requested_package_id?: number | null;
  billing_review_reason?: string | null;
  billing_review_resolution?: BillingReviewAction | null;
  billing_review_note?: string | null;
  billing_reviewed_by?: string | null;
  billing_reviewed_at?: string | null;
  /** Set once resolved: the bill before and after the decision. */
  billing_review_audit?: BillingReviewAudit | null;
  currency: string;
  payment_state?: string; // "unpaid" | "pending" | "paid"
  payment_method?: BillPaymentMethod | null;
  payment_reference?: string | null;
  paid_at?: string | null;
  /** Sum of completed payment lines. Absent on responses from older backends. */
  amount_paid?: string;
  /** grand_total - amount_paid. */
  balance_due?: string;
  /** Empty on bills paid before the payment module. */
  payments?: PaymentLine[];
  opened_by?: string | null;
  stopped_by?: string | null;
  paid_by?: string | null;
  
}

export interface PayResponse extends BillResponse {
  gateway?: { client_secret?: string; [key: string]: unknown } | null;
}

/** One entry of the audit trail: GET /sessions/{id}/pay/events. */
export type PaymentEventType =
  | 'line_created'
  | 'cash_received'
  | 'transfer_awaiting'
  | 'transfer_confirmed'
  | 'transfer_auto_confirmed'
  | 'transfer_assigned_from_bank'
  | 'line_cancelled'
  | 'line_expired'
  | 'line_failed'
  | 'line_voided'
  | 'order_paid';

export interface PaymentEvent {
  id: number;
  line_id: number | null;
  /** Typed loosely so an event the UI does not know yet still renders. */
  event_type: PaymentEventType | (string & {});
  /** null = the system (e.g. the bank feed). */
  actor_id: number | null;
  data: Record<string, unknown> | null;
  created_at: string;
}

export interface AddItemPayload {
  product_id: number;
  variant_id?: number;
  quantity: number;
}

/**
 * POST /sessions/{id}/items. The top-level fields are the paid line when there is one (else the free
 * line); `lines` lists every line the call created, free first.
 */
export interface AddItemResponse extends BillItem {
  lines?: BillItem[];
}

// --- Packages (/billiard/packages) -------------------------------------------

export interface PackageItem {
  product_id: number;
  product_name?: string | null;
  /** Free units per session. */
  included_quantity: number;
}

export interface BilliardPackage {
  id: number;
  name: string;
  duration_minutes: number; // 1..1440
  /** Table time only, for the whole duration. Decimal string. */
  price: string;
  is_active: boolean;
  items: PackageItem[];
  created_at?: string | null;
}

/** POST body. */
export interface PackageCreatePayload {
  name: string;
  duration_minutes: number;
  price: number;
  items: Array<Pick<PackageItem, 'product_id' | 'included_quantity'>>;
  is_active?: boolean;
}

/** PUT body. `items` omitted keeps the list; a list REPLACES all items. */
export type PackageUpdatePayload = Partial<PackageCreatePayload>;

// --- Billing review (/sessions/billing-review) -------------------------------

export type BillingReviewAction = 'assign_package' | 'confirm_normal_pricing';

export interface BillingReviewAudit {
  action: BillingReviewAction;
  resolver_roles?: string[];
  requested_package_id?: number | null;
  reason?: string | null;
  [key: string]: unknown;
}

/** GET /sessions/billing-review row. */
export interface BillingReviewItem {
  session_id: number;
  table_id: number;
  table_name: string;
  status: string;
  start_time: string;
  requested_package_id?: number | null;
  reason?: string | null;
  grand_total: string;
}

/** POST /sessions/{id}/billing-review. */
export type BillingReviewRequest =
  | { action: 'assign_package'; package_id: number }
  | { action: 'confirm_normal_pricing'; note: string };

// --- Live updates (WS /ws/billiard) ------------------------------------------

export type RealtimeMessage =
  | { type: 'ready'; client_id: string; ping_seconds: number }
  | { type: 'ping' }
  | { type: 'table.changed'; table_id: number; version: number }
  | { type: 'session.changed'; session_id: number; table_id: number }
  | { type: 'game.changed'; game_id: number; session_id: number }
  | { type: 'device.status'; device_id: string; status: 'online' | 'offline' };

export interface UsageRow {
  table_id?: number;
  table_name: string;
  times_played: number;
  total_minutes: number;
  /** Paid sessions only; before discounts. */
  table_revenue: string;
  /** Paid sessions only; before discounts. */
  product_revenue: string;
  /** Discounts on paid sessions only. */
  discount_total: string;
  total_revenue: string;
  unpaid_total: string;
}

export interface UsageTotals {
  table_id?: number;
  table_name?: string;
  times_played: number;
  total_minutes: number;
  table_revenue: string;
  product_revenue: string;
  discount_total: string;
  total_revenue: string;
  unpaid_total: string;
}

export interface UsageReport {
  rows: UsageRow[];
  totals?: UsageTotals | null;
}

// --- Controller status (/billiard/controller/status) ------------------------

/** Status reported for the central controller that accepts table button events. */
export type BilliardControllerStatus = 'online' | 'offline' | 'syncing' | 'error';

/** Manager/admin-only controller health snapshot. Device credentials are never exposed. */
export interface BilliardController {
  device_id: string;
  name: string;
  status: BilliardControllerStatus;
  firmware_version?: string | null;
  last_seen?: string | null;
  /** Highest controller event sequence already applied by the server. */
  last_applied_seq: number;
  /** When the server last recorded the controller going online or offline; null if never recorded. */
  status_changed_at?: string | null;
  /** Latest fault the controller reported ("code: message"); null if none. */
  last_error?: string | null;
  last_error_at?: string | null;
}

/**
 * Controller registration. Shapes follow the written backend spec;
 * NOT yet verified against /docs (candidate fields beyond device_id are optional).
 */
export interface HydroCandidate {
  device_id: string;
  name?: string | null;
}

export interface ControllerRegisterPayload {
  device_id: string;
  name?: string;
}

/** `api_key` is returned only by register. Show it once; it is never exposed again. */
export interface ControllerRegisterResponse {
  device_id: string;
  name?: string | null;
  api_key: string;
}

// --- Pricing rules (/billiard/pricing-rules) ---------------------------------
// Shapes follow the written backend spec; NOT yet verified against /docs.

export type PricingRuleType = 'per_minute' | 'hourly' | 'block' | 'minimum_hour';

export const PRICING_RULE_TYPES: PricingRuleType[] = ['per_minute', 'hourly', 'block', 'minimum_hour'];

export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export const DAYS_OF_WEEK: DayOfWeek[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export interface PricingRuleParams {
  block_minutes?: number; // rule_type = block, 1..1440
  min_minutes?: number;   // rule_type = minimum_hour, 1..1440
}

export interface PricingRule {
  id: number;
  name: string;
  rule_type: PricingRuleType;
  hourly_rate?: string | null;   // overrides the table's rate when set
  params?: PricingRuleParams | null;
  table_id?: number | null;      // null/empty = all tables
  days_of_week?: string | null;  // "mon,tue" or empty = every day
  start_time?: string | null;    // club-local; sent together with end_time
  end_time?: string | null;      // end < start = overnight window
  priority: number;              // 0..1000, higher wins
  is_active: boolean;
  created_at?: string;           // read-only
}

export type PricingRulePayload = Omit<PricingRule, 'id' | 'created_at'>;

export interface PricingQuoteParams {
  table_id: number;
  minutes: number;
  /** Optional. No timezone = club-local time. */
  at?: string;
  /** Optional: price the table time with this package instead. */
  package_id?: number;
}

/** GET /billiard/pricing-rules/quote - confirmed against a real response. */
export interface PricingQuote {
  table_id: number;
  minutes: number;
  /** Moment priced, with a UTC offset, e.g. "2026-10-10T14:35:08+07:00". */
  at: string;
  /** Winning rule; null/absent when nothing matched and the table's own rate applies. */
  rule_id?: number | null;
  rule_name?: string | null;
  rule_type?: string | null;
  hourly_rate?: string | null;
  params?: PricingRuleParams | null;
  /** Only when the request had package_id. */
  package_id?: number | null;
  package_name?: string | null;
  package_price?: string | null;
  package_minutes?: number | null;
  /** Minutes beyond the package, billed by the rule. */
  overtime_minutes?: number | null;
  /** Table time only (package price + overtime when a package was priced). */
  fee: string;
  currency?: string; // not sent today; falls back to DEFAULT_CURRENCY
}

// --- Game scoring (/sessions/{id}/games, /games/{id}/...) --------------------
// Scoring never touches billing or the session timer.

/** `cancelled` is read-only in the UI. Unknown values must still render. */
export type GameStatus = 'active' | 'completed' | 'cancelled';

export type ScorePlayer = 'A' | 'B';

export interface Game {
  id: number;
  session_id: number;
  game_number: number;
  start_time: string;            // naive UTC (see parseUtc)
  end_time: string | null;
  player_a_score: number;
  player_b_score: number;
  status: GameStatus;
}

export interface ScorePayload {
  player: ScorePlayer;
  delta: number; // -10..10, never 0
}

/** POST /games/{id}/new = finish the current game + start the next one at 0:0. */
export interface NewGameResponse {
  finished: Game;
  started: Game;
}

/** GET /sessions `payment_state`. `pending` = waiting transfer, unconfirmed card, or part-paid bill. */
export type SessionPaymentState = 'unpaid' | 'pending' | 'paid';

/** GET /sessions `status`. The server default is `completed`; "all statuses" does not exist. */
export type SessionListStatus = 'completed' | 'active' | 'cancelled';

/** One row of GET /sessions. A summary only: no items, no payment lines, no balance_due. */
export interface SessionListItem {
  session_id: number;
  table_id: number;
  table_name: string;
  /**
   * Not sent by the backend today (GET /sessions has no club field). Optional so a super admin
   * view can show it as soon as the backend adds it.
   */
  club_name?: string | null;
  status: SessionListStatus | (string & {});
  payment_state: SessionPaymentState | (string & {});
  /** null until a payment starts. */
  payment_method?: BillPaymentMethod | null;
  end_time?: string | null;
  /** Decimal string, e.g. "150000.00". */
  grand_total: string;
  needs_billing_review: boolean;
}

export interface PaginatedSessions {
  results: SessionListItem[];
  /** Rows matching the filters (not the page size). */
  total: number;
}

/** Filters only (no paging): the hook owns limit/offset. */
export interface SessionListFilters {
  payment_state?: SessionPaymentState;
  status?: SessionListStatus;
  table_id?: number;
  /** ISO date-time WITH offset. Filters on end time; included. */
  start_date?: string;
  /** ISO date-time WITH offset. Filters on end time; NOT included (use next-day midnight). */
  end_date?: string;
}

export interface SessionListParams extends SessionListFilters {
  /** 1 to 200, server default 50. */
  limit?: number;
  offset?: number;
}
