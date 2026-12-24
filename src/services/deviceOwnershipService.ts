// src/services/deviceOwnershipService.ts
// super_admin: which tenant owns which Android phone.
import apiClient from '../api/client';

/** The backend returns these as untyped dicts, so the generated schema has no type to alias. */
export interface RegisteredDevice {
  serial: string;
  name: string | null;
  client_id: string | null;
  status: string;
}

export async function getRegisteredDevices(): Promise<RegisteredDevice[]> {
  const response = await apiClient.get<{ devices: RegisteredDevice[] }>('/devices/registered/list');
  return response.data.devices;
}

/** Register the phones ADB sees right now, so they can be assigned. */
export async function syncDevices(): Promise<void> {
  const response = await apiClient.post<{ success?: boolean; error?: string }>('/devices/sync');
  // The endpoint answers 200 even when the sync itself failed.
  if (response.data.success === false) throw new Error(response.data.error);
}

/** Give a phone to a tenant; `null` takes it back. */
export async function setDeviceTenant(serial: string, clientId: string | null): Promise<void> {
  await apiClient.put(`/devices/${encodeURIComponent(serial)}/tenant`, null, {
    params: clientId ? { client_id: clientId } : undefined,
  });
}
