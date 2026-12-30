// src/hooks/useEmergencyStop.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { emergencyStopService } from '../services/emergencyStopService';
import type { EmergencyStop } from '../models/interfaces/EmergencyStop';

const POLL_MS = 5000;

export type EmergencyStopError = 'send' | 'release' | null;

/** The organisation's active stop, polled so a stop pressed by someone else shows up too. */
export const useEmergencyStop = (onChanged: () => void) => {
  const [stop, setStop] = useState<EmergencyStop | null>(null);
  const [notIncluded, setNotIncluded] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<EmergencyStopError>(null);
  const [outdated, setOutdated] = useState(false);
  const latest = useRef(0);   // a slow older response must not overwrite a newer one

  const refresh = useCallback(async () => {
    const request = ++latest.current;
    try {
      const active = await emergencyStopService.getActive();
      if (request !== latest.current) return;
      setStop(active);
      setOutdated(false);
    } catch {
      if (request === latest.current) setOutdated(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, POLL_MS);
    return () => clearInterval(interval);
  }, [refresh]);

  const trigger = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await emergencyStopService.trigger();
      latest.current++;
      setStop(result);
      setNotIncluded(result.not_included_device_ids ?? []);
      setOutdated(false);
      onChanged();
    } catch {
      setError('send');
      refresh();              // the request may have arrived even though the reply did not
    } finally {
      setBusy(false);
    }
  }, [onChanged, refresh]);

  const release = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      await emergencyStopService.release();
      setNotIncluded([]);
      onChanged();
    } catch {
      setError('release');
    } finally {
      await refresh();
      setBusy(false);
    }
  }, [onChanged, refresh]);

  return { stop, notIncluded, busy, error, outdated, trigger, release };
};
