// src/services/inviteService.ts
import apiClient from '../api/client';
import type {
  Invite,
  InviteAccept,
  InviteCreate,
  InviteListQuery,
  InviteLookupResult,
  InviteMessage,
} from '../models/interfaces/Tenant';

/** admin / super_admin: send an invitation e-mail. `client_id` is only needed by super_admin. */
export async function createInvite(data: InviteCreate): Promise<InviteMessage> {
  const response = await apiClient.post<InviteMessage>('/invites', data);
  return response.data;
}

export async function getInvites(params: InviteListQuery = {}): Promise<Invite[]> {
  const response = await apiClient.get<Invite[]>('/invites', { params });
  return response.data;
}

export async function revokeInvite(inviteId: number, clientId?: string): Promise<InviteMessage> {
  const response = await apiClient.delete<InviteMessage>(`/invites/${inviteId}`, {
    params: clientId ? { client_id: clientId } : undefined,
  });
  return response.data;
}

/** Public. The token lives only in the URL / component state, never in storage. */
export async function lookupInvite(token: string): Promise<InviteLookupResult> {
  const response = await apiClient.post<InviteLookupResult>('/invites/lookup', { token });
  return response.data;
}

/** Signed in: the existing account joins the inviting tenant. */
export async function acceptInviteAsExisting(token: string): Promise<InviteMessage> {
  const response = await apiClient.post<InviteMessage>('/invites/accept-existing', { token });
  return response.data;
}

/** Public. */
export async function acceptInvite(data: InviteAccept): Promise<InviteMessage> {
  const response = await apiClient.post<InviteMessage>('/invites/accept', data);
  return response.data;
}
