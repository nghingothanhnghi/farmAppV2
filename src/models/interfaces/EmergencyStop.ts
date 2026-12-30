// src/models/interfaces/EmergencyStop.ts

export type EmergencyActuatorStatus = 'pending' | 'confirmed' | 'not_executed' | 'failed';

export type EmergencyStopOutcome =
  | 'awaiting_confirmation'
  | 'all_confirmed'
  | 'incomplete'
  | 'no_devices'
  | 'no_actuators';

export interface EmergencyStopActuator {
  actuator_id: number;
  type: string;
  name: string | null;
  status: EmergencyActuatorStatus;
  detail: string | null;
  confirmed_at: string | null;
}

export interface EmergencyStopDevice {
  device_id: number;
  device_name: string;
  online: boolean;
  online_at_request: boolean;
  last_seen_at: string | null;
  actuators: EmergencyStopActuator[];
}

export interface EmergencyStop {
  id: number;
  outcome: EmergencyStopOutcome;
  initiated_by: { id: number; username: string };
  created_at: string;
  active: boolean;
  released_at: string | null;
  released_by: string | null;
  counts: Record<EmergencyActuatorStatus, number>;
  devices: EmergencyStopDevice[];
  /** Only in the response to the request: the caller's devices that belong to no organisation. */
  not_included_device_ids?: number[];
}
