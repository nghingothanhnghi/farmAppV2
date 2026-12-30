
// src/utils/actuator.ts
import {
    IconBulb,
    IconDroplet,
    IconWindmill,
    IconRipple,
    IconEngine,
    IconClock,
    IconSettings,
    IconArrowsHorizontal,
} from '@tabler/icons-react';

const actuatorConfig = {
    light: {
        icon: IconBulb,
        color: "text-yellow-500",
        bg: "bg-yellow-500",
        hover: "hover:bg-yellow-600",
        animation: "animate-pulse",
    },
    // 🔧 Generic pump (mechanical)
    pump: {
        icon: IconEngine, // 👈 changed
        color: "text-orange-500",
        bg: "bg-orange-500",
        hover: "hover:bg-orange-600",
        animation: "animate-pulse",
    },

    // 💧 Water pump (liquid)
    water_pump: {
        icon: IconDroplet, // 👈 keep water meaning
        color: "text-blue-500",
        bg: "bg-blue-500",
        hover: "hover:bg-blue-600",
        animation: "animate-bounce",
    },
    fan: {
        icon: IconWindmill,
        color: "text-gray-500",
        bg: "bg-gray-500",
        hover: "hover:bg-gray-600",
        animation: "animate-spin",
    },
    valve: {
        icon: IconRipple,
        color: "text-cyan-500",
        bg: "bg-cyan-500",
        hover: "hover:bg-cyan-600",
        animation: "animate-spin",
    },
    motor: {
        icon: IconEngine,
        color: "text-orange-500",
        bg: "bg-orange-500",
        hover: "hover:bg-orange-600",
        animation: "animate-spin",
    },
    timer: {
        icon: IconClock,
        color: "text-purple-500",
        bg: "bg-purple-500",
        hover: "hover:bg-purple-600",
        animation: "animate-pulse",
    },
    sliding_door: {
        icon: IconArrowsHorizontal,
        color: "text-indigo-500",
        bg: "bg-indigo-500",
        hover: "hover:bg-indigo-600",
        animation: "animate-pulse",
    },    
};

export const getActuatorIcon = (type?: string) => {
        if (!type) {
        return {
            Icon: IconSettings,
            color: "text-gray-400",
            bg: "bg-gray-500",
            hover: "hover:bg-gray-600",
            animation: "",
        };
    }

    const baseType = type.replace(/_\d+$/, "");

    const config =
        actuatorConfig[baseType as keyof typeof actuatorConfig];

    return {
        Icon: config?.icon || IconSettings,
        color: config?.color || "text-gray-400",
        bg: config?.bg || "bg-gray-500",
        hover: config?.hover || "hover:bg-gray-600",
        animation: config?.animation || "",
    };
};

// =========================
// ACTUATOR REASON MAP
// =========================

const actuatorReasonMap: Record<
    string,
    { labelKey: string; color?: string }
> = {
    off: {
        labelKey: "actuator_reason.idle",
        color: "text-gray-400",
    },

    manual_on: {
        labelKey: "actuator_reason.manual_on",
        color: "text-green-500",
    },
    manual_off: {
        labelKey: "actuator_reason.manual_off",
        color: "text-red-500",
    },

    safety_high_temp: {
        labelKey: "actuator_reason.high_temperature",
        color: "text-red-500",
    },
    safety_low_water: {
        labelKey: "actuator_reason.low_water_level",
        color: "text-red-500",
    },

// ----- // Schedule // -----    
    schedule: {
        labelKey: "actuator_reason.scheduled",
        color: "text-gray-500",
    },

    schedule_off: {
        labelKey: "actuator_reason.scheduled_off",
        color: "text-gray-500",        
    },

// ---- // Interval // -----    
    interval: {
        labelKey: "actuator_reason.interval",
        color: "text-purple-500",
    },

// ---- // One-shot // -----    
    oneshot: {
        labelKey: "actuator_reason.one_time_run",
        color: "text-pink-500",
    },

// ---- // Sensor automation // ----
    sensor: {
        labelKey: "actuator_reason.sensor_triggered",
        color: "text-orange-500",
    },

    emergency_stop: {
        labelKey: "hydro_system.emergency.controlsLocked",
        color: "text-red-600",
    },

    sensor_off: { 
        labelKey: "actuator_reason.sensor_off", 
        color: "text-gray-400", 
    
    },

};

export const getActuatorReason = (reason?: string) => {
    if (!reason) {
        return {
            labelKey: "",
            color: "text-gray-400",
        };
    }

    const mapped = actuatorReasonMap[reason];

    if (mapped) return mapped;

    // fallback for unknown future reasons
    return {
        labelKey: reason.replace(/_/g, " "),
        color: "text-gray-400",
    };
};