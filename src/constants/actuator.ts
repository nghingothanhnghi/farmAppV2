// src/constants/actuator.ts
// export const ACTUATOR_TYPES = [
//     { label: "Pump", value: "pump" },
//     { label: "Fan", value: "fan" },
//     { label: "Light", value: "light" },
//     { label: "Water Pump", value: "water_pump" },
//     { label: "Valve", value: "valve" },
//     { label: "Sliding Door", value: "sliding_door" },
// ] as const;
export const ACTUATOR_TYPES = [
    { value: "pump" },
    { value: "fan" },
    { value: "light" },
    { value: "water_pump" },
    { value: "valve" },
    { value: "sliding_door" },
] as const;

// export const ACTUATOR_TYPE_VALUES = ACTUATOR_TYPES.map(
//     (t) => t.value
// );
export const ACTUATOR_TYPE_VALUES = ACTUATOR_TYPES.map(
    ({ value }) => value
);

// export const getActuatorTypeLabel = (type: string): string =>
//     ACTUATOR_TYPES.find((t) => t.value === type)?.label ?? type;

export const getActuatorTypeLabel = (
    type: string,
    t: (key: string, options?: any) => string
) => t(`actuator.actuator_types.${type}`, {
    defaultValue: type,
});