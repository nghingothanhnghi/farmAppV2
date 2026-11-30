// src/hooks/usePackages.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { billiardService } from '../services/billiard_service';
import { useAlert } from '../contexts/alertContext';
import { billiardErrorMessage, getStatus } from '../utils/billiard';
import type {
  BilliardPackage,
  PackageCreatePayload,
  PackageUpdatePayload,
} from '../models/interfaces/Billiard';

export type SavePackageResult = true | { status?: number; message: string };

/**
 * Packages list + writes. Listing is open to any logged-in user of the club; create, change and
 * deactivate are manager/admin only (403 otherwise). `includeInactive` is for the manager screen:
 * the POS picker uses the default (active packages only).
 */
export function usePackages({ includeInactive = false, enabled = true } = {}) {
  const { setAlert } = useAlert();
  const [packages, setPackages] = useState<BilliardPackage[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const guard = useRef(false); // one write at a time

  const fetchPackages = useCallback(async () => {
    try {
      setPackages(await billiardService.getPackages(includeInactive));
      setError(null);
    } catch (err) {
      setError(billiardErrorMessage(err, 'Failed to load packages'));
    } finally {
      setLoading(false);
    }
  }, [includeInactive]);

  useEffect(() => {
    if (!enabled) return;
    setLoading(true);
    fetchPackages();
  }, [enabled, fetchPackages]);

  async function write<T>(fn: () => Promise<T>, okMessage: string, failMessage: string) {
    if (guard.current) return { ok: false as const, message: '' };
    guard.current = true;
    setSaving(true);
    try {
      await fn();
      setAlert({ type: 'success', message: okMessage });
      await fetchPackages();
      return { ok: true as const };
    } catch (err) {
      const status = getStatus(err);
      const message =
        status === 403 ? 'Only admins and managers can change packages.' : billiardErrorMessage(err, failMessage);
      if (status === 404) fetchPackages(); // removed elsewhere -> the list is stale
      return { ok: false as const, status, message };
    } finally {
      guard.current = false;
      setSaving(false);
    }
  }

  /** `id` null = create. Errors are returned (shown in the form) rather than alerted. */
  const savePackage = async (
    id: number | null,
    payload: PackageCreatePayload | PackageUpdatePayload,
  ): Promise<SavePackageResult> => {
    const r = await write(
      () =>
        id == null
          ? billiardService.createPackage(payload as PackageCreatePayload)
          : billiardService.updatePackage(id, payload),
      id == null ? 'Package created.' : 'Package updated.',
      'Failed to save package',
    );
    return r.ok ? true : { status: r.status, message: r.message };
  };

  const setActive = async (pkg: BilliardPackage, isActive: boolean): Promise<boolean> => {
    const r = await write(
      () => billiardService.updatePackage(pkg.id, { is_active: isActive }),
      isActive ? 'Package reactivated.' : 'Package deactivated.',
      'Failed to update package',
    );
    if (!r.ok && r.message) setAlert({ type: 'error', message: r.message });
    return r.ok;
  };

  /** DELETE only deactivates; existing bills are not affected. */
  const deactivate = async (id: number): Promise<boolean> => {
    const r = await write(
      () => billiardService.deactivatePackage(id),
      'Package deactivated. Existing bills are unchanged.',
      'Failed to deactivate package',
    );
    if (!r.ok && r.message) setAlert({ type: 'error', message: r.message });
    return r.ok;
  };

  return {
    packages,
    loading,
    error,
    saving,
    actions: { fetchPackages, savePackage, setActive, deactivate },
  };
}
