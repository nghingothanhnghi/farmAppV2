// src/hooks/useTenants.ts
// super_admin: paged + searchable tenant list and the platform writes (create, rename, modules, suspend).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../contexts/alertContext';
import { createTenant, getKnownModules, getTenants, updateTenant } from '../services/tenantService';
import { invalidateTenantDirectory } from './useTenantDirectory';
import { toApiFailure, type ApiFailure } from '../utils/tenantErrors';
import type { Tenant, TenantCreate, TenantPlatformUpdate } from '../models/interfaces/Tenant';

export type WriteResult = true | ApiFailure;

interface Options {
  search: string;
  page: number; // 1-based
  pageSize: number;
}

export function useTenants({ search, page, pageSize }: Options) {
  const { t } = useTranslation();
  const { setAlert } = useAlert();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [knownModules, setKnownModules] = useState<string[]>([]);
  const guard = useRef(false); // one write at a time

  const fetchTenants = useCallback(async () => {
    setLoading(true);
    try {
      // The API returns a bare array (no total): ask for one extra row to know whether there is a next page.
      const rows = await getTenants({
        skip: (page - 1) * pageSize,
        limit: pageSize + 1,
        search: search.trim() || undefined,
      });
      setHasMore(rows.length > pageSize);
      setTenants(rows.slice(0, pageSize));
      setError(null);
    } catch (err) {
      setError(toApiFailure(err, t, 'tenant.errors.load_failed').message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, t]);

  useEffect(() => {
    fetchTenants();
  }, [fetchTenants]);

  useEffect(() => {
    getKnownModules()
      .then(setKnownModules)
      .catch(() => setKnownModules([]));
  }, []);

  async function write(fn: () => Promise<unknown>, okMessage: string): Promise<WriteResult> {
    if (guard.current) return { message: '', fieldErrors: {} };
    guard.current = true;
    setSaving(true);
    try {
      await fn();
      invalidateTenantDirectory();
      setAlert({ type: 'success', message: okMessage });
      await fetchTenants();
      return true;
    } catch (err) {
      const failure = toApiFailure(err, t, 'tenant.errors.save_failed');
      if (failure.status === 404) fetchTenants(); // gone -> the list is stale
      return failure;
    } finally {
      guard.current = false;
      setSaving(false);
    }
  }

  const create = (data: TenantCreate) =>
    write(() => createTenant(data), t('tenant.messages.invitation_sent', { email: data.admin_email }));

  const update = (tenantId: string, data: TenantPlatformUpdate, okMessage: string) =>
    write(() => updateTenant(tenantId, data), okMessage);

  return {
    tenants,
    hasMore,
    loading,
    error,
    saving,
    knownModules,
    actions: { fetchTenants, create, update },
  };
}
