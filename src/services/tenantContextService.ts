// src/services/tenantContextService.ts
// The tenant the signed-in account is acting in, and what it may do there.
import apiClient from '../api/client';

export interface TenantChoice {
  client_id: string;
  name: string;
  is_active: boolean;
  is_home: boolean;
  is_current: boolean;
  roles: string[];
}

export async function getMyTenants(): Promise<TenantChoice[]> {
  const response = await apiClient.get<TenantChoice[]>('/auth/my-tenants');
  return response.data;
}

/** Returns a new access token that acts in `clientId`. */
export async function switchTenant(clientId: string): Promise<string> {
  const response = await apiClient.post<{ access_token: string }>('/auth/switch-tenant', { client_id: clientId });
  return response.data.access_token;
}

export async function getMyPermissions(): Promise<string[]> {
  const response = await apiClient.get<{ permissions: string[] }>('/roles/my/permissions');
  return response.data.permissions;
}
