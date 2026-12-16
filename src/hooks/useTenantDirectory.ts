// src/hooks/useTenantDirectory.ts
// super_admin only: client_id -> tenant name, loaded once from GET /tenants and cached for the session.
import { useCallback, useEffect, useState } from 'react';
import { getTenants } from '../services/tenantService';
import type { Tenant } from '../models/interfaces/Tenant';

const PAGE = 100;

let cache: Tenant[] | null = null;
let inflight: Promise<Tenant[]> | null = null;

async function loadAll(): Promise<Tenant[]> {
  const all: Tenant[] = [];
  for (let skip = 0; ; skip += PAGE) {
    const page = await getTenants({ skip, limit: PAGE });
    all.push(...page);
    if (page.length < PAGE) break;
  }
  return all;
}

/** Call after a tenant is created/renamed so the next read refetches. */
export const invalidateTenantDirectory = () => {
  cache = null;
  inflight = null;
};

export function useTenantDirectory(enabled: boolean) {
  const [tenants, setTenants] = useState<Tenant[]>(cache ?? []);
  const [loading, setLoading] = useState(enabled && cache === null);

  const load = useCallback(async () => {
    if (cache) {
      setTenants(cache);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      inflight ??= loadAll();
      cache = await inflight;
      setTenants(cache);
    } catch {
      inflight = null; // allow a retry on next mount
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);

  const nameOf = useCallback(
    (clientId?: string | null) => (clientId ? tenants.find((t) => t.id === clientId)?.name ?? clientId : ''),
    [tenants],
  );

  return { tenants, loading, nameOf, reload: load };
}
