// src/services/tenantService.ts
import apiClient from '../api/client';
import type {
  Tenant,
  TenantCreate,
  TenantListQuery,
  TenantPlatformUpdate,
  TenantRename,
} from '../models/interfaces/Tenant';

/** Any member: the caller's own tenant. */
export async function getMyTenant(): Promise<Tenant> {
  const response = await apiClient.get<Tenant>('/tenants/me');
  return response.data;
}

/** Tenant admin: rename the caller's own tenant. */
export async function renameMyTenant(data: TenantRename): Promise<Tenant> {
  const response = await apiClient.put<Tenant>('/tenants/me', data);
  return response.data;
}

/** super_admin: list all tenants (server-side search + paging). */
export async function getTenants(params: TenantListQuery = {}): Promise<Tenant[]> {
  const response = await apiClient.get<Tenant[]>('/tenants', { params });
  return response.data;
}

/** super_admin: create a tenant and e-mail an invitation to its first admin. */
export async function createTenant(data: TenantCreate): Promise<Tenant> {
  const response = await apiClient.post<Tenant>('/tenants', data);
  return response.data;
}

/** super_admin: business modules that can be switched on for a tenant. */
export async function getKnownModules(): Promise<string[]> {
  const response = await apiClient.get<string[]>('/tenants/modules');
  return response.data;
}

export async function getTenantById(tenantId: string): Promise<Tenant> {
  const response = await apiClient.get<Tenant>(`/tenants/${tenantId}`);
  return response.data;
}

/** super_admin: rename, suspend/reactivate or change the enabled modules. */
export async function updateTenant(tenantId: string, data: TenantPlatformUpdate): Promise<Tenant> {
  const response = await apiClient.patch<Tenant>(`/tenants/${tenantId}`, data);
  return response.data;
}
