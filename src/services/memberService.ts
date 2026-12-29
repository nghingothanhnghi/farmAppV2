// src/services/memberService.ts
// Tenant-scoped member management. Prefer these over the global /roles/assign and DELETE /users/{id}:
// the server checks that the member belongs to the caller's tenant.
import apiClient from '../api/client';
import type { InviteMessage } from '../models/interfaces/Tenant';

export async function grantMemberRole(userId: number, roleName: string): Promise<InviteMessage> {
  const response = await apiClient.post<InviteMessage>(`/members/${userId}/roles`, { role: roleName });
  return response.data;
}

export async function removeMemberRole(userId: number, roleName: string): Promise<InviteMessage> {
  const response = await apiClient.delete<InviteMessage>(
    `/members/${userId}/roles/${encodeURIComponent(roleName)}`,
  );
  return response.data;
}

/** Ends a guest's membership. The account itself and its home tenant stay. */
export async function removeMember(userId: number): Promise<InviteMessage> {
  const response = await apiClient.delete<InviteMessage>(`/members/${userId}`);
  return response.data;
}

export async function setMemberActive(userId: number, isActive: boolean): Promise<InviteMessage> {
  const response = await apiClient.patch<InviteMessage>(`/members/${userId}/status`, { is_active: isActive });
  return response.data;
}
