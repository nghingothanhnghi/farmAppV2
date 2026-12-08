// src/constants/actuator.ts
export const ACTUATOR_TYPES = [
    { label: "Pump", value: "pump" },
    { label: "Fan", value: "fan" },
    { label: "Light", value: "light" },
    { label: "Water Pump", value: "water_pump" },
    { label: "Valve", value: "valve" },
    { label: "Sliding Door", value: "sliding_door" },
] as const;

export const ACTUATOR_TYPE_VALUES = ACTUATOR_TYPES.map(
    (t) => t.value
);

export const getActuatorTypeLabel = (type: string): string =>
    ACTUATOR_TYPES.find((t) => t.value === type)?.label ?? type;