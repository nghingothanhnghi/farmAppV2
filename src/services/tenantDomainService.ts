// src/services/tenantDomainService.ts
// Tenant admin: custom public CMS domains (backend permission `tenant.domain.manage`).
import apiClient from '../api/client';

export type TenantDomainStatus = 'pending' | 'active' | 'disabled';

export interface TenantDomain {
  id: string;
  hostname: string;
  status: TenantDomainStatus;
  is_primary: boolean;
  verified_at?: string | null;
  /** DNS record the tenant must publish to prove ownership. */
  verification: {
    method: string;
    record_name: string;
    expected_value: string;
  };
}

export interface TenantDomainCreate {
  hostname: string;
}

/** `enabled: true` on a disabled domain returns it to `pending`. */
export interface TenantDomainUpdate {
  is_primary?: boolean;
  enabled?: boolean;
}

const BASE = '/tenants/me/domains';

export async function getTenantDomains(): Promise<TenantDomain[]> {
  const response = await apiClient.get<TenantDomain[]>(BASE);
  return response.data;
}

export async function addTenantDomain(data: TenantDomainCreate): Promise<TenantDomain> {
  const response = await apiClient.post<TenantDomain>(BASE, data);
  return response.data;
}

/** Rejects with 422 while the TXT record cannot be found. */
export async function verifyTenantDomain(id: string): Promise<TenantDomain> {
  const response = await apiClient.post<TenantDomain>(`${BASE}/${id}/verify`);
  return response.data;
}

export async function updateTenantDomain(id: string, data: TenantDomainUpdate): Promise<TenantDomain> {
  const response = await apiClient.patch<TenantDomain>(`${BASE}/${id}`, data);
  return response.data;
}

export async function deleteTenantDomain(id: string): Promise<void> {
  await apiClient.delete(`${BASE}/${id}`);
}
