// src/services/emergencyStopService.ts
// Organisation-wide emergency stop. The server can only ask the controllers to stop;
// an actuator is stopped only when its status here is "confirmed".

import apiClient from '../api/client';
import type { EmergencyStop } from '../models/interfaces/EmergencyStop';

const URL = '/hydro/emergency-stop';

export const emergencyStopService = {
  async trigger(): Promise<EmergencyStop> {
    const response = await apiClient.post<EmergencyStop>(URL);
    return response.data;
  },

  async getActive(): Promise<EmergencyStop | null> {
    const response = await apiClient.get<EmergencyStop[]>(URL, { params: { active: true } });
    return response.data[0] ?? null;
  },

  async getHistory(limit = 20): Promise<EmergencyStop[]> {
    const response = await apiClient.get<EmergencyStop[]>(URL, { params: { limit } });
    return response.data;
  },

  async release(): Promise<void> {
    await apiClient.post(`${URL}/release`);
  },
};
