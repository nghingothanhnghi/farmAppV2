// src/components/billiard/hooks/useTables.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { billiardService } from '../services/billiard_service';
import { useAlert } from '../contexts/alertContext';
import { billiardErrorMessage, getStatus } from '../utils/billiard';
import { useLiveRefetch } from './useBilliardLive';
import type { BilliardTable, BulkStopResponse, SessionStart, StartTablePayload, TableCreate, TableStatusAction, TableUpdate } from '../models/interfaces/Billiard';

export type CreateTableError = { status?: number; message: string };
export type UpdateTableError = { status?: number; message: string };
export type DeactivateTableError = { status?: number; message: string };

export function useTables() {
  const { setAlert } = useAlert();
  const [tables, setTables] = useState<BilliardTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<number | null>(null);
  const [statusChangingId, setStatusChangingId] = useState<number | null>(null);
  const [bulkStopping, setBulkStopping] = useState(false);

  const guard = useRef(false); // blocks double-click double-submit

  const fetchTables = useCallback(async () => {
    try {
      setTables(await billiardService.getTables());
      setError(null);
    } catch (err) {
      setError(billiardErrorMessage(err, 'Failed to load tables'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTables();
  }, [fetchTables]);

  // A table was reserved, released, started or stopped elsewhere: reload the list.
  useLiveRefetch(fetchTables, (m) => m.type === 'table.changed' || m.type === 'session.changed');

  const createTable = async (data: TableCreate): Promise<true | CreateTableError> => {
    if (guard.current) return { message: '' };
    guard.current = true;
    setCreating(true);
    try {
      await billiardService.createTable(data);
      setAlert({ type: 'success', message: `Table "${data.name}" created.` });
      await fetchTables();
      return true;
    } catch (err) {
      const message = billiardErrorMessage(err, 'Failed to create table');
      const status = getStatus(err);
      if (status === 409) fetchTables(); // duplicate name: show the existing table
      else setAlert({ type: 'error', message }); // 409 is shown on the field instead
      return { status, message };
    } finally {
      guard.current = false;
      setCreating(false);
    }
  };

  const updateTable = async (
    tableId: number,
    data: TableUpdate,
  ): Promise<true | UpdateTableError> => {
    if (guard.current) return { message: '' };

    guard.current = true;
    setUpdating(true);

    try {
      await billiardService.updateTable(tableId, data);

      setAlert({
        type: 'success',
        message: `Table "${data.name ?? tables.find((t) => t.id === tableId)?.name ?? tableId}" updated.`,
      });

      await fetchTables();
      return true;
    } catch (err) {
      const message = billiardErrorMessage(err, 'Failed to update table');
      const status = getStatus(err);

      if (status === 409) fetchTables();
      else setAlert({ type: 'error', message });

      return { status, message };
    } finally {
      guard.current = false;
      setUpdating(false);
    }
  };

const deactivateTable = async (
  tableId: number,
): Promise<true | DeactivateTableError> => {
  if (guard.current) return { message: '' };

  guard.current = true;
  setDeactivatingId(tableId);

  try {
  
    const response = await billiardService.deactivateTable(tableId);

    setAlert({
      type: 'success',
      message: response.message,
    });

    await fetchTables();
    return true;
  } catch (err) {
    const message = billiardErrorMessage(err, 'Failed to deactivate table');
    const status = getStatus(err);

    setAlert({ type: 'error', message });

    if (status === 409 || status === 404) {
      await fetchTables();
    }

    return { status, message };
  } finally {
    guard.current = false;
    setDeactivatingId(null);
  }
};  

  const startTable = async (tableId: number, data?: StartTablePayload): Promise<SessionStart | null> => {
    if (guard.current) return null;
    guard.current = true;
    setStartingId(tableId);
    try {
      return await billiardService.startTable(tableId, data);
    } catch (err) {
      setAlert({ type: 'error', message: billiardErrorMessage(err, 'Failed to start table') });
      if (getStatus(err) === 409) fetchTables(); // table busy -> our list is stale
      return null;
    } finally {
      guard.current = false;
      setStartingId(null);
    }
  };

  // One call, one server stop time. Per-table failures come back inside the answer, so only a
  // whole-call error (403, 422, network) lands in the catch. The board reloads either way.
  const bulkStop = async (sessionIds: number[]): Promise<BulkStopResponse | null> => {
    if (guard.current) return null;
    guard.current = true;
    setBulkStopping(true);
    try {
      const res = await billiardService.bulkStopSessions(sessionIds);
      await fetchTables();
      return res;
    } catch (err) {
      setAlert({ type: 'error', message: billiardErrorMessage(err, 'Failed to stop tables') });
      fetchTables();
      return null;
    } finally {
      guard.current = false;
      setBulkStopping(false);
    }
  };

  const setTableStatus = async (tableId: number, action: TableStatusAction): Promise<boolean> => {
    if (guard.current) return false;
    guard.current = true;
    setStatusChangingId(tableId);
    try {
      await billiardService.setTableStatus(tableId, action);
      await fetchTables();
      setAlert({ type: 'success', message: `Table ${action === 'maintenance' ? 'set to maintenance' : action === 'reserve' ? 'reserved' : 'released'}.` });
      return true;
    } catch (err) {
      setAlert({ type: 'error', message: billiardErrorMessage(err, 'Failed to update table status') });
      if (getStatus(err) === 409 || getStatus(err) === 404) await fetchTables();
      return false;
    } finally {
      guard.current = false;
      setStatusChangingId(null);
    }
  };

  return { tables, loading, error, startingId, creating, updating, deactivatingId, statusChangingId, bulkStopping, actions: { fetchTables, createTable, updateTable, deactivateTable, startTable, setTableStatus, bulkStop } };
}
