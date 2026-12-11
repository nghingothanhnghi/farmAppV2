// src/hooks/useSessions.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { billiardService } from '../services/billiard_service';
import { billiardErrorMessage, getStatus } from '../utils/billiard';
import { useLiveRefetch } from './useBilliardLive';
import type {
  SessionListFilters,
  SessionListItem,
} from '../models/interfaces/Billiard';

const PAGE_SIZE = 50; // server default
const MAX_LIMIT = 200; // server maximum
const POLL_MS = 30_000; // guide: slow fallback while the screen is open

/** Same session can move between pages while paging: keep the first copy of each id. */
const mergeById = (a: SessionListItem[], b: SessionListItem[]) => {
  const seen = new Set(a.map((s) => s.session_id));
  return [...a, ...b.filter((s) => !seen.has(s.session_id))];
};

/**
 * Sessions list (GET /sessions, managers and admins only).
 *
 * - `filters` are the tab filters; changing them clears the rows and reloads from offset 0.
 * - "Load more" raises `offset` by the page size until `rows >= total`.
 * - A `session.changed` message (grouped 200 ms by `useLiveRefetch`) and a 30 s poll REFETCH the
 *   rows already loaded from offset 0. Rows are never patched: there is no message for
 *   "a session left this list".
 * - The first `403` sets `forbidden` and stops everything (the user is not a manager).
 * - An older response never overwrites a newer one (`requestId`), and a failed refresh keeps the
 *   rows on screen.
 */
export function useSessions(filters: SessionListFilters = {}, enabled = true) {
  const { payment_state, status, table_id, start_date, end_date } = filters;

  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(enabled); // first load of a filter set
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  const requestId = useRef(0);
  const loadedCount = useRef(0);

  const active = enabled && !forbidden;

  const load = useCallback(
    async (mode: 'reset' | 'refresh' | 'more') => {
      const id = ++requestId.current;
      const loaded = loadedCount.current;
      const offset = mode === 'more' ? loaded : 0;
      const limit =
        mode === 'more' ? PAGE_SIZE : Math.min(MAX_LIMIT, Math.max(PAGE_SIZE, loaded));

      if (mode === 'reset') setLoading(true);
      if (mode === 'more') setLoadingMore(true);

      try {
        const page = await billiardService.getSessions({
          payment_state,
          status,
          table_id,
          start_date,
          end_date,
          limit,
          offset,
        });
        if (id !== requestId.current) return; // stale

        setSessions((prev) => {
          const next = mode === 'more' ? mergeById(prev, page.results) : page.results;
          loadedCount.current = next.length;
          return next;
        });
        setTotal(page.total);
        setError(null);
      } catch (err) {
        if (id !== requestId.current) return;
        if (getStatus(err) === 403) {
          setForbidden(true);
          setSessions([]);
          setTotal(0);
          loadedCount.current = 0;
        } else {
          setError(billiardErrorMessage(err, 'Failed to load sessions.'));
        }
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [payment_state, status, table_id, start_date, end_date],
  );

  // New filter set: drop the old rows and start again from offset 0.
  useEffect(() => {
    if (!active) return;
    loadedCount.current = 0;
    setSessions([]);
    setTotal(0);
    load('reset');
    return () => {
      requestId.current += 1; // ignore anything still in flight for the old filters
    };
  }, [active, load]);

  const refresh = useCallback(() => load('refresh'), [load]);
  const loadMore = useCallback(() => load('more'), [load]);

  const live = useLiveRefetch(refresh, (m) => m.type === 'session.changed', active);

  // Fallback poll (also covers a missed WebSocket message). Skipped in a hidden tab.
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [active, refresh]);

  return {
    sessions,
    total,
    hasMore: sessions.length < total,
    loading,
    loadingMore,
    error,
    forbidden,
    live,
    loadMore,
    refetch: refresh,
  };
}

/**
 * Tab counter ("Unpaid (7)"): one cheap call with `limit=1`, read from `total`.
 * Kept in step with the same live message and poll as the list.
 */
export function useSessionCount(
  filters: Pick<SessionListFilters, 'payment_state' | 'status' | 'table_id' | 'start_date' | 'end_date'>,
  enabled = true,
) {
  const { payment_state, status, table_id, start_date, end_date } = filters;
  const [count, setCount] = useState<number | null>(null);
  const [stopped, setStopped] = useState(false);
  const requestId = useRef(0);
  const active = enabled && !stopped;

  const refetch = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const page = await billiardService.getSessions({
        payment_state,
        status,
        table_id,
        start_date,
        end_date,
        limit: 1,
      });
      if (id === requestId.current) setCount(page.total);
    } catch (err) {
      if (getStatus(err) === 403 && id === requestId.current) setStopped(true);
      // Other errors: keep the last count, the next poll retries.
    }
  }, [payment_state, status, table_id, start_date, end_date]);

  useLiveRefetch(refetch, (m) => m.type === 'session.changed', active);

  useEffect(() => {
    if (!active) return;
    refetch();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refetch();
    }, POLL_MS);
    return () => {
      clearInterval(timer);
      requestId.current += 1;
    };
  }, [active, refetch]);

  return { count, refetch };
}
