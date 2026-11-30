// src/components/billiard/hooks/useActiveTables.ts
import { useCallback, useEffect, useMemo, useState } from 'react';
import { billiardService } from '../services/billiard_service';
import { billiardErrorMessage } from '../utils/billiard';
import { useLiveRefetch } from './useBilliardLive';
import type { ActiveTable } from '../models/interfaces/Billiard';

/**
 * Live (playing) tables. The WebSocket says when to refetch; the poll is the safety net:
 * `pollMs` (default 30 s) while the socket is up, `downPollMs` (default 10 s) while it is down.
 */
export function useActiveTables(pollMs = 30000, downPollMs = 10000) {
  const [active, setActive] = useState<ActiveTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setActive(await billiardService.getActiveTables());
      setError(null);
    } catch (err) {
      setError(billiardErrorMessage(err, 'Failed to load live tables'));
    } finally {
      setLoading(false);
    }
  }, []);

  const live = useLiveRefetch(refetch, (m) => m.type === 'table.changed' || m.type === 'session.changed');

  useEffect(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    const t = setInterval(refetch, live ? pollMs : Math.min(pollMs, downPollMs));
    return () => clearInterval(t);
  }, [refetch, live, pollMs, downPollMs]);

  const byTableId = useMemo(() => new Map(active.map((a) => [a.table_id, a])), [active]);
  const bySessionId = useMemo(() => new Map(active.map((a) => [a.session_id, a])), [active]);

  return { active, byTableId, bySessionId, loading, error, live, refetch };
}
