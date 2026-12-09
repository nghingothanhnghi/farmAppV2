
import { useCallback, useEffect, useRef, useState } from 'react';
import { billiardService } from '../services/billiard_service';
import { billiardErrorMessage } from '../utils/billiard';
import { useLiveRefetch } from './useBilliardLive';
import type {
  PaginatedSessions,
  SessionListParams,
} from '../models/interfaces/Billiard';

const PAGE_SIZE = 20;

const EMPTY_RESULT: PaginatedSessions = {
  results: [],
  total: 0,
};

export function useSessions(params: SessionListParams = {}) {
  const [data, setData] = useState<PaginatedSessions>(EMPTY_RESULT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Prevent an older request from overwriting a newer filter/page result.
  const requestId = useRef(0);

  const {
    payment_state,
    status,
    table_id,
    start_date,
    end_date,
    limit = PAGE_SIZE,
    offset = 0,
  } = params;

  const fetchSessions = useCallback(async () => {
    const currentRequest = ++requestId.current;

    try {
      setLoading(true);
      setError(null);

      const result = await billiardService.getSessions({
        payment_state,
        status,
        table_id,
        start_date,
        end_date,
        limit,
        offset,
      });

      // Ignore stale responses.
      if (currentRequest !== requestId.current) return;

      setData(result);
    } catch (err) {
      if (currentRequest !== requestId.current) return;

      setError(billiardErrorMessage(err, 'Failed to load sessions.'));
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [
    payment_state,
    status,
    table_id,
    start_date,
    end_date,
    limit,
    offset,
  ]);

  // Initial load and reload when filters or pagination change.
  useEffect(() => {
    fetchSessions();

    return () => {
      // Invalidate any request still running when dependencies change.
      requestId.current += 1;
    };
  }, [fetchSessions]);

  // Another cashier/controller changed a session: refresh the list.
  useLiveRefetch(
    () => fetchSessions(),
    (m) => m.type === 'session.changed',
    true,
  );

  return {
    sessions: data.results,
    total: data.total,
    loading,
    error,
    refetch: fetchSessions,
  };
}
