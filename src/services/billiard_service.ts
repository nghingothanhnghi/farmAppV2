// src/components/billiard/services/billiard_service.ts
// Uses the shared axios client (Bearer token + 401 handling already wired).
import apiClient from '../api/client';
import type {
  ActiveTable,
  AddItemPayload,
  AddItemResponse,
  BilliardPackage,
  BilliardTable,
  BillingReviewItem,
  BillingReviewRequest,
  PackageCreatePayload,
  PackageUpdatePayload,
  BilliardController,
  BillResponse,
  BulkStopResponse,
  ControllerRegisterPayload,
  ControllerRegisterResponse,
  Game,
  HydroCandidate,
  NewGameResponse,
  PayResponse,
  PayPayload,
  PaymentEvent,
  PricingQuote,
  PricingQuoteParams,
  PricingRule,
  PricingRulePayload,
  ScorePayload,
  SessionStart,
  StartTablePayload,
  TableStatusAction,
  SessionCancelPayload,
  SessionDiscountPayload,
  TableCreate,
  TableUpdate,
  TableDeactivateResponse,
  UsageReport,
  PaginatedSessions,
  SessionListParams,
} from '../models/interfaces/Billiard';

export const billiardService = {
  // --- Tables ---
  async createTable(data: TableCreate): Promise<BilliardTable> {
    const res = await apiClient.post('/tables', data);
    return res.data;
  },

  async updateTable(
    tableId: number,
    data: TableUpdate,
  ): Promise<BilliardTable> {
    const res = await apiClient.patch(`/tables/${tableId}`, data);
    return res.data;
  },

  async deactivateTable(
    tableId: number,
  ): Promise<TableDeactivateResponse> {
    const res = await apiClient.delete(`/tables/${tableId}`);
    return res.data;
  },

  async getTables(): Promise<BilliardTable[]> {
    const res = await apiClient.get('/tables');
    return Array.isArray(res.data) ? res.data : [];
  },

  async getActiveTables(): Promise<ActiveTable[]> {
    const res = await apiClient.get('/tables/active');
    const list: Array<Partial<ActiveTable> & { id?: number; name?: string }> =
      Array.isArray(res.data) ? res.data : [];
    return list.map((r) => ({
      ...r,
      table_id: r.table_id ?? r.id,
      table_name: r.table_name ?? r.name,
    })) as ActiveTable[];
  },

  async startTable(tableId: number, data?: StartTablePayload): Promise<SessionStart> {
    const res = await apiClient.post(`/tables/${tableId}/start`, data);
    return res.data;
  },

  /** Manager/admin table-state controls. They deliberately store no reservation details. */
  async setTableStatus(tableId: number, action: TableStatusAction): Promise<BilliardTable> {
    const res = await apiClient.post(`/tables/${tableId}/${action}`);
    return res.data;
  },

  // --- Sessions ---
  async getSessions(params: SessionListParams = {}): Promise<PaginatedSessions> {
    const res = await apiClient.get('/sessions', {
      params: {
        ...params,
        // Don't send empty filters.
        ...(params.payment_state ? {} : { payment_state: undefined }),
        ...(params.status ? {} : { status: undefined }),
      },
    });

    return {
      results: res.data?.results ?? [],
      total: res.data?.total ?? 0,
    };
  },

  async getSession(sessionId: number): Promise<BillResponse> {
    const res = await apiClient.get(`/sessions/${sessionId}`);
    return res.data;
  },

  async addItem(sessionId: number, payload: AddItemPayload): Promise<AddItemResponse> {
    const res = await apiClient.post(`/sessions/${sessionId}/items`, payload);
    return res.data;
  },

  async stopSession(sessionId: number): Promise<BillResponse> {
    const res = await apiClient.post(`/sessions/${sessionId}/stop`);
    return res.data;
  },

  /** Stops several tables with one server stop time (1 to 20 ids). A table that cannot be stopped comes back as `failed`; the call itself still succeeds. */
  async bulkStopSessions(sessionIds: number[]): Promise<BulkStopResponse> {
    const res = await apiClient.post('/sessions/bulk-stop', { session_ids: sessionIds });
    return res.data;
  },

  /** Cancel is for an accidentally opened active session, never a completed bill. */
  async cancelSession(sessionId: number, payload: SessionCancelPayload): Promise<BillResponse> {
    const res = await apiClient.post(`/sessions/${sessionId}/cancel`, payload);
    return res.data;
  },

  /** Manager/admin only. The backend snapshots the resolved monetary discount. */
  async setDiscount(sessionId: number, payload: SessionDiscountPayload): Promise<BillResponse> {
    const res = await apiClient.post(`/sessions/${sessionId}/discount`, payload);
    return res.data;
  },

  /** Needs `billiard.billing_review.view`. A 403 means the user may not see the list. */
  async getBillingReviews(): Promise<BillingReviewItem[]> {
    const res = await apiClient.get('/sessions/billing-review');
    return Array.isArray(res.data) ? res.data : [];
  },

  /** Needs `billiard.billing_review.resolve`. All-or-nothing: a 500 saved nothing, so a retry is safe. */
  async resolveBillingReview(sessionId: number, payload: BillingReviewRequest): Promise<BillResponse> {
    const res = await apiClient.post(`/sessions/${sessionId}/billing-review`, payload);
    return res.data;
  },

  async extendSession(sessionId: number, minutes: number): Promise<BillResponse> {
    const res = await apiClient.post(`/sessions/${sessionId}/extend`, { minutes });
    return res.data;
  },

  // Never send the bill total: a single payment charges the server's grand_total/balance_due;
  // a split sends lines that must add up exactly to balance_due.
  async paySession(sessionId: number, payload: PayPayload): Promise<PayResponse> {
    const res = await apiClient.post(`/sessions/${sessionId}/pay`, payload);
    return res.data;
  },

  /** "Received": the cashier confirms a waiting bank-transfer line. */
  async confirmLine(sessionId: number, lineId: number, note?: string): Promise<BillResponse> {
    const res = await apiClient.post(
      `/sessions/${sessionId}/pay/lines/${lineId}/confirm`,
      note ? { note } : undefined
    );
    return res.data;
  },

  async cancelLine(sessionId: number, lineId: number, reason?: string): Promise<BillResponse> {
    const res = await apiClient.post(
      `/sessions/${sessionId}/pay/lines/${lineId}/cancel`,
      reason ? { reason } : undefined
    );
    return res.data;
  },

  /** Manager only. A paid bill can go back to pending/unpaid afterwards. */
  async voidLine(sessionId: number, lineId: number, reason: string): Promise<BillResponse> {
    const res = await apiClient.post(`/sessions/${sessionId}/pay/lines/${lineId}/void`, { reason });
    return res.data;
  },

  /** Audit trail of every payment action on a bill (for a "history" panel). */
  async getPaymentEvents(sessionId: number): Promise<PaymentEvent[]> {
    const res = await apiClient.get(`/sessions/${sessionId}/pay/events`);
    return Array.isArray(res.data) ? res.data : [];
  },

  async confirmPayment(sessionId: number): Promise<BillResponse> {
    const res = await apiClient.post(`/sessions/${sessionId}/pay/confirm`);
    return res.data;
  },

  // --- Games (scoring) ---
  async getGames(sessionId: number): Promise<Game[]> {
    const res = await apiClient.get(`/sessions/${sessionId}/games`);
    return Array.isArray(res.data) ? res.data : [];
  },

  async startGame(sessionId: number): Promise<Game> {
    const res = await apiClient.post(`/sessions/${sessionId}/games`);
    return res.data;
  },

  async scoreGame(gameId: number, payload: ScorePayload): Promise<Game> {
    const res = await apiClient.post(`/games/${gameId}/score`, payload);
    return res.data;
  },

  async resetGame(gameId: number): Promise<Game> {
    const res = await apiClient.post(`/games/${gameId}/reset`);
    return res.data;
  },

  async finishGame(gameId: number): Promise<Game> {
    const res = await apiClient.post(`/games/${gameId}/finish`);
    return res.data;
  },

  async newGame(gameId: number): Promise<NewGameResponse> {
    const res = await apiClient.post(`/games/${gameId}/new`);
    return res.data;
  },

  // --- Reports ---
  async getUsageReport(startDate: string, endDate: string): Promise<UsageReport> {
    const res = await apiClient.get('/reports/tables/usage', {
      params: { start_date: startDate, end_date: endDate },
    });
    const d = res.data;
    if (Array.isArray(d)) return { rows: d };
    return { rows: d?.rows ?? d?.items ?? d?.results ?? [], totals: d?.totals ?? null };
  },

  // --- Controller health (manager/admin) ---
  async getControllerStatus(): Promise<BilliardController[]> {
    const res = await apiClient.get('/billiard/controller/status');
    return Array.isArray(res.data) ? res.data : [];
  },

  async getControllerCandidates(): Promise<HydroCandidate[]> {
    const res = await apiClient.get('/billiard/controller/hydro-candidates');
    const d = res.data;
    const list: unknown[] = Array.isArray(d) ? d : d?.items ?? d?.candidates ?? [];
    // Tolerate plain string ids as well as objects.
    return list
      .map((c) => (typeof c === 'string' ? { device_id: c } : (c as HydroCandidate)))
      .filter((c) => !!c?.device_id);
  },

  async registerController(data: ControllerRegisterPayload): Promise<ControllerRegisterResponse> {
    const res = await apiClient.post('/billiard/controller/register', data);
    return res.data;
  },

  // --- Pricing rules ---
  async getPricingRules(): Promise<PricingRule[]> {
    const res = await apiClient.get('/billiard/pricing-rules');
    const d = res.data;
    return Array.isArray(d) ? d : d?.items ?? d?.rules ?? d?.results ?? [];
  },

  async createPricingRule(data: PricingRulePayload): Promise<PricingRule> {
    const res = await apiClient.post('/billiard/pricing-rules', data);
    return res.data;
  },

  async updatePricingRule(id: number, data: PricingRulePayload): Promise<PricingRule> {
    const res = await apiClient.put(`/billiard/pricing-rules/${id}`, data);
    return res.data;
  },

  async deletePricingRule(id: number): Promise<void> {
    await apiClient.delete(`/billiard/pricing-rules/${id}`);
  },

  /** Preview only - writes nothing. `at` without a timezone is club-local time. */
  async getPricingQuote({ table_id, minutes, at, package_id }: PricingQuoteParams): Promise<PricingQuote> {
    const res = await apiClient.get('/billiard/pricing-rules/quote', {
      params: { table_id, minutes, ...(at ? { at } : {}), ...(package_id ? { package_id } : {}) },
    });
    return res.data;
  },

  // --- Packages (list/get: any user of the club; write: manager/admin) ---
  async getPackages(includeInactive = false): Promise<BilliardPackage[]> {
    const res = await apiClient.get('/billiard/packages', {
      params: includeInactive ? { include_inactive: true } : undefined,
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  async createPackage(data: PackageCreatePayload): Promise<BilliardPackage> {
    const res = await apiClient.post('/billiard/packages', data);
    return res.data;
  },

  /** Send `items` only when the list changed: a list replaces all items, omitting it keeps them. */
  async updatePackage(id: number, data: PackageUpdatePayload): Promise<BilliardPackage> {
    const res = await apiClient.put(`/billiard/packages/${id}`, data);
    return res.data;
  },

  /** Deactivates only (history is kept). Reactivate with updatePackage(id, { is_active: true }). */
  async deactivatePackage(id: number): Promise<BilliardPackage> {
    const res = await apiClient.delete(`/billiard/packages/${id}`);
    return res.data;
  },
};
