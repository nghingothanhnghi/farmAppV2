// src/components/HydroponicSystemPage/components/SmartHomeView.tsx
import React, { useMemo, useState, useEffect } from 'react';
import { IconHome2, IconChevronUp, IconChevronDown, IconPlayerStop, IconArtboard, IconClock, IconExclamationCircle } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { useHydroSystem } from '../../../hooks/useHydroSystem';
import { useSchedule } from '../../../hooks/useSchedule';
import useHasAnyRole from '../../../hooks/useHasAnyRole';
import { getActuatorIcon, getActuatorReason } from '../../../utils/actuator';
import { FormToggle } from '../../common/Form';
import Button from '../../common/Button';
import DropdownButton from '../../common/DropdownButton';
import Spinner from '../../common/Spinner';
import ScheduleManager from './ScheduleManager';
import EmergencyStopPanel from './EmergencyStopPanel';
import type { HydroActuator, SystemStatusPerDevice } from '../../../models/interfaces/HydroSystem';
import type { HydroScheduleOut } from '../../../models/interfaces/HydroSchedule';
import ButtonGroup from '../../common/ButtonGroup';
import NextScheduleLabel from './NextScheduleLabel';
import { formatDateTime } from '../../../utils/formatters';

interface SmartHomeViewProps {
    /** Optional — pick a specific device. Defaults to the first device found. */
    deviceId?: number;
    /** Roles allowed to actually control actuators. Reuses existing role system. */
    allowedRoles?: string[];
}

const DEFAULT_CONTROL_ROLES = ['admin', 'super_admin', 'moderator', 'user'];

const ACTIVE_DEVICE_KEY = 'smartHome.activeDeviceId';

const SmartHomeView: React.FC<SmartHomeViewProps> = ({
    deviceId,
    allowedRoles = DEFAULT_CONTROL_ROLES,
}) => {

    const { t } = useTranslation();
    const { deviceStatusList, loading, actions } = useHydroSystem();
    const { actions: scheduleActions } = useSchedule();

    // ✅ Reuse existing role/permission hook — no new permission system
    const canControl = useHasAnyRole(allowedRoles);

    const [activeDeviceId, setActiveDeviceId] = useState<number | null>(() => {
        if (deviceId) return deviceId;

        const savedId = localStorage.getItem(ACTIVE_DEVICE_KEY);
        return savedId ? Number(savedId) : null;
    });

    useEffect(() => {
        if (deviceId) {
            setActiveDeviceId(deviceId);
            return;
        }

        if (deviceStatusList.length === 0) return;

        // Keep the saved device if it still exists.
        const savedDeviceExists = deviceStatusList.some(
            (d) => d.device_id === activeDeviceId
        );

        if (!savedDeviceExists) {
            setActiveDeviceId(deviceStatusList[0].device_id);
        }
    }, [deviceId, deviceStatusList, activeDeviceId]);

    // Persist selection whenever it changes.
    useEffect(() => {
        if (activeDeviceId !== null) {
            localStorage.setItem(ACTIVE_DEVICE_KEY, String(activeDeviceId));
        }
    }, [activeDeviceId]);

    const device: SystemStatusPerDevice | null = useMemo(() => {
        if (!deviceStatusList.length) return null;
        return (
            deviceStatusList.find((d) => d.device_id === activeDeviceId) ?? deviceStatusList[0]
        );
    }, [deviceStatusList, activeDeviceId]);

    // Organisation-wide lock: nothing may be switched on, and doors may only be halted
    const stopped = Boolean(device?.emergency_stop);

    // sliding_door has its own UP/STOP/DOWN controls, excluded from the simple on/off master switch
    const controllableActuators = useMemo(
        () => (device?.actuators || []).filter((a) => a.type !== 'sliding_door'),
        [device]
    );

    const allOn =
        controllableActuators.length > 0 && controllableActuators.every((a) => a.current_state);

    const allAuto =
        controllableActuators.length > 0 &&
        controllableActuators.every((a) => a.manual_state === null);

    const handleMasterToggle = (checked: boolean) => {
        if (!canControl || stopped) return;
        controllableActuators.forEach((a) => {
            actions.setActuatorManualMode(a.id, checked);
        });
    };

    const handleAutoAll = () => {
        if (!canControl) return;
        controllableActuators.forEach((a) => {
            actions.setActuatorManualMode(a.id, null);
        });
    };

    const handleToggle = (actuator: HydroActuator, checked: boolean) => {
        if (!canControl) return;
        actions.setActuatorManualMode(actuator.id, checked);
    };

    // ✅ NEW — set back to automatic (manual_state = null), same semantics as ActuatorCard
    const handleAuto = (actuator: HydroActuator) => {
        if (!canControl) return;
        actions.setActuatorManualMode(actuator.id, null);
    };

    const handleSlidingDoor = (actuator: HydroActuator, direction: 'up' | 'stop' | 'down') => {
        if (!canControl) return;
        if (direction === 'stop') {
            actions.stopActuator(actuator.id);
        } else {
            actions.setActuatorManualMode(actuator.id, direction === 'up');
        }
    };

    const [scheduleManagerActuator, setScheduleManagerActuator] = useState<HydroActuator | null>(null);
    const [schedulesByActuator, setSchedulesByActuator] = useState<Record<number, HydroScheduleOut[]>>({});

    useEffect(() => {
        if (!device?.actuators?.length) return;
        let mounted = true;

        Promise.all(
            device.actuators.map((a) =>
                // scheduleActions.fetchByActuator(a.id).then((data) => [a.id, data?.length ?? 0] as const)
                scheduleActions.fetchByActuator(a.id).then((data) => [a.id, data ?? []] as const)
            )
        ).then((results) => {
            if (!mounted) return;
            // setScheduleCounts(Object.fromEntries(results));
            setSchedulesByActuator(Object.fromEntries(results));
        });

        return () => {
            mounted = false;
        };
    }, [device?.actuators]);

    const refreshScheduleCount = (id: number) =>
        scheduleActions.fetchByActuator(id).then((data) =>
            setSchedulesByActuator((prev) => ({ ...prev, [id]: data ?? [] })));

    if (loading && !device) {
        return (
            <div className="flex justify-center py-20">
                <Spinner size={32} />
            </div>
        );
    }

    if (!device) {
        return (
            <div className="text-center py-20 text-sm text-gray-500 dark:text-gray-400">
                {t('noDevicesFound')}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <EmergencyStopPanel />
            {/* Header — location name + device switcher + bulk controls */}
            <div className="flex items-center justify-between px-1 gap-3">
                <div className="flex items-center gap-2 min-w-0">
                    <IconHome2 size={22} className="text-gray-500 dark:text-gray-400 shrink-0" />
                    <h1 className="text-sm lg:text-xl font-semibold text-gray-900 dark:text-white truncate">
                        {device.location || device.device_name}
                    </h1>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {/* ✅ Device switcher — same pattern as HydroponicSystemPage */}
                    {deviceStatusList.length > 1 && (
                        <DropdownButton
                            label={
                                <div className="flex items-center gap-2">
                                    <IconArtboard size={16} />
                                    <span className="hidden sm:inline">
                                        {device.device_name || `Device ${device.device_id}`}
                                    </span>
                                </div>
                            }
                            items={deviceStatusList.map((d) => ({
                                label: d.device_name || `Device ID ${d.device_id}`,
                                value: d.device_id.toString(),
                            }))}
                            onSelect={(item) => setActiveDeviceId(Number(item.value))}
                            size="sm"
                            className="bg-transparent"
                        />
                    )}

                    {canControl ? (
                        <>
                            <Button
                                label="Auto"
                                variant="secondary"
                                size="xs"
                                rounded='sm'
                                onClick={handleAutoAll}
                                disabled={stopped || controllableActuators.length === 0 || allAuto}
                            />
                            <FormToggle
                                id="master-switch"
                                className={stopped ? "opacity-50 pointer-events-none" : ""}
                                checked={allOn}
                                onChange={(e) => handleMasterToggle(e.target.checked)}
                            />
                        </>
                    ) : (
                        <span className="text-xs text-gray-400">Read only</span>
                    )}
                </div>
            </div>

            {/* Body — responsive card grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xlg:grid-cols-4 gap-4">
                {device.actuators.map((actuator) => {
                    const { Icon, color, animation } = getActuatorIcon(actuator.type);
                    const isSlidingDoor = actuator.type === 'sliding_door';
                    const isActive = actuator.current_state;
                    const hasReportedState = actuator.reported_state !== null && actuator.reported_state !== undefined;
                    const reportFailed = Boolean(actuator.reported_state_error);
                    const reportPending = !reportFailed && (!hasReportedState || actuator.reported_state !== isActive);
                    const reportedLabel = reportFailed
                        ? 'Apply failed'
                        : reportPending
                            ? 'Waiting for ESP32'
                            : actuator.reported_state
                                ? 'Applied ON'
                                : 'Applied OFF';
                    const reportedClass = reportFailed
                        ? 'text-red-600 dark:text-red-400'
                        : reportPending
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-green-600 dark:text-green-300';
                    // const scheduleCount = scheduleCounts[actuator.id] ?? 0;
                    const actuatorSchedules = schedulesByActuator[actuator.id] ?? [];
                    const scheduleCount = actuatorSchedules.length;
                    // ✅ NEW — same mode derivation as ActuatorCard
                    const manualState = actuator.manual_state ?? null;
                    const modeManual =
                        manualState === null
                            ? "AUTO"
                            : manualState
                                ? "MANUAL_ON"
                                : "MANUAL_OFF";
                    const reasonMeta = getActuatorReason(actuator.automation_reason);

                    // ✅ NEW — status label: sliding doors read as Up/Down, everything else On/Off
                    const statusLabel = isSlidingDoor
                        ? (stopped ? t('hydro_system.emergency.doorHalted') : isActive ? t('badge_status.up') : t('badge_status.down'))
                        : (isActive ? t('badge_status.on') : t('badge_status.off'));
                    return (
                        <div
                            key={actuator.id}
                            className={`
                                        relative group overflow-hidden
                                        rounded-2xl p-4 flex flex-col justify-between aspect-[4/3]
                                        border border-gray-100 dark:border-white/5 shadow-sm transition-colors
                                        ${isActive
                                    ? 'bg-gradient-to-b from-amber-50 to-white dark:from-amber-900/20 dark:to-gray-900'
                                    : 'bg-white dark:bg-gray-900'}
                        `}
                        >
                            <img
                                src="https://images.unsplash.com/photo-1544264747-d8af8eb09999?q=80&w=1179&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
                                className="
                                    absolute inset-0 w-full h-full object-cover
                                    opacity-30 dark:opacity-20
                                    group-hover:scale-110 transition-transform duration-500"
                            />
                            {/* Blue gradient at bottom */}
                            <div
                                className="
                                    absolute inset-0
                                    bg-gradient-to-t
                                  from-blue-800/10 via-blue-600/20 to-white/10
                                  dark:from-slate-950/95 dark:via-slate-900/35 dark:to-slate-900/10
                                    "
                            />
                            {/* Content */}
                            <div className="relative z-10 flex flex-col justify-between h-full">
                                <div className="flex items-start justify-between">
                                    <div
                                        className={`
                                        w-10 h-10 rounded-full flex items-center justify-center
                                        ${isActive ? 'bg-white/70 dark:bg-white/10' : 'bg-gray-100 dark:bg-gray-800'}
                                    `}
                                    >
                                        <Icon size={20} className={`
                                        ${isActive ? color : 'text-gray-400'}
                                        transition-all duration-300
                                        ${isActive ? animation : ""}
                                    `}
                                        />
                                    </div>

                                    <div className="flex gap-2">
                                        {/* ✅ Schedule button — opens ScheduleManager, shows count badge */}
                                        {canControl && (
                                            <div className="relative">
                                                <Button
                                                    variant="secondary"
                                                    icon={<IconClock size={14} />}
                                                    iconOnly
                                                    label="Schedules"
                                                    className="bg-transparent"
                                                    size="xs"
                                                    rounded="full"
                                                    shadow="raised"
                                                    onClick={() => setScheduleManagerActuator(actuator)}
                                                />
                                                {scheduleCount > 0 && (
                                                    <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-[0.55rem] rounded-full w-3.5 h-3.5 flex items-center justify-center">
                                                        {scheduleCount}
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                        {/* ✅ CHANGED — non-sliding-door actuators now get Auto/On/Off instead of a plain toggle */}
                                        {!isSlidingDoor && canControl && (
                                            <ButtonGroup shadow="raised">
                                                <Button
                                                    label="Auto"
                                                    variant="secondary"
                                                    size="xs"
                                                    onClick={() => handleAuto(actuator)}
                                                    disabled={stopped || !actuator.is_active || modeManual === "AUTO"}
                                                />
                                                <Button
                                                    label={t('badge_status.on')}
                                                    variant="secondary"
                                                    size="xs"
                                                    onClick={() => handleToggle(actuator, true)}
                                                    disabled={
                                                        stopped ||
                                                        !actuator.is_active ||
                                                        modeManual === "MANUAL_ON" ||
                                                        (modeManual === "AUTO" && isActive) // ✅ already on via auto — no need to press On
                                                    }
                                                />
                                                <Button
                                                    label={t('badge_status.off')}
                                                    variant="secondary"
                                                    size="xs"
                                                    onClick={() => handleToggle(actuator, false)}
                                                    disabled={
                                                        !actuator.is_active ||
                                                        modeManual === "MANUAL_OFF" ||
                                                        (modeManual === "AUTO" && !isActive) // ✅ already off via auto — no need to press Off
                                                    }
                                                />
                                            </ButtonGroup>
                                        )}
                                        {/* sliding_door special control */}
                                        {isSlidingDoor && (
                                            <ButtonGroup shadow='raised' vertical={true}>
                                                <Button
                                                    icon={<IconChevronUp size={14} />}
                                                    iconOnly
                                                    label={t('badge_status.up')}
                                                    variant="secondary"
                                                    size="xs"
                                                    disabled={stopped || !canControl}
                                                    onClick={() => handleSlidingDoor(actuator, 'up')}
                                                />
                                                <Button
                                                    icon={<IconPlayerStop size={14} />}
                                                    iconOnly
                                                    label={t('badge_status.stop')}
                                                    variant="secondary"
                                                    size="xs"
                                                    disabled={!canControl}
                                                    onClick={() => handleSlidingDoor(actuator, 'stop')}
                                                />
                                                <Button
                                                    icon={<IconChevronDown size={14} />}
                                                    iconOnly
                                                    label={t('badge_status.down')}
                                                    variant="secondary"
                                                    size="xs"
                                                    disabled={stopped || !canControl}
                                                    onClick={() => handleSlidingDoor(actuator, 'down')}
                                                />
                                            </ButtonGroup>
                                        )}
                                        {/* Read-only fallback keeps a disabled toggle for quick visual state */}
                                        {!isSlidingDoor && !canControl && (
                                            <FormToggle
                                                id={`toggle-${actuator.id}`}
                                                checked={isActive}
                                                onChange={() => { }}
                                                className="opacity-50 pointer-events-none"
                                            />
                                        )}
                                    </div>
                                </div>

                                <div className="mt-2 space-y-1">
                                    <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                                        {actuator.name}
                                    </p>
                                    <p className={`text-[10px] ${isActive ? 'text-green-600 dark:text-green-300' : 'text-gray-400'}`}>
                                        {statusLabel} <span className="border-l border-gray-300 dark:border-gray-700 h-2 mx-2"></span>
                                        {/* ✅ NEW — mode line (Auto / Manual On / Manual Off), with reason when Auto + active */}
                                        <span
                                            className={
                                                modeManual === "AUTO"
                                                    ? "text-gray-400 text-[0.625rem]"
                                                    : modeManual === "MANUAL_ON"
                                                        ? "text-gray-400 text-[0.625rem]"
                                                        : "text-yellow-900 dark:text-yellow-300 text-[0.625rem]"
                                            }
                                        >
                                            {modeManual === "AUTO"
                                                ? t("badge_status.auto")
                                                : modeManual === "MANUAL_ON"
                                                    ? t("badge_status.manual")
                                                    : t("badge_status.off")}
                                        </span>
                                        {modeManual === "AUTO" && isActive && reasonMeta.labelKey && (
                                            <span className={`ml-1 ${reasonMeta.color}`}>
                                                {t(reasonMeta.labelKey)}
                                            </span>
                                        )}
                                    </p>
                                    {modeManual === 'AUTO' && actuator.is_active && (
                                        <NextScheduleLabel schedules={actuatorSchedules} />
                                    )}
                                    <p
                                        className={`text-[10px] flex items-center gap-1 ${reportedClass}`}
                                        title={actuator.reported_state_error || undefined}
                                    >
                                        <IconExclamationCircle size={10} />

                                        {actuator.reported_state_at && !reportPending && (
                                            <> {formatDateTime(actuator.reported_state_at)} · </>
                                        )}

                                        {reportedLabel}
                                    </p>
                                </div>
                            </div>

                        </div>
                    );
                })}
            </div>

            {/* ✅ Reused as-is from the dashboard — handles the schedule list + ScheduleForm add/edit internally */}
            {scheduleManagerActuator && (
                <ScheduleManager
                    isOpen={!!scheduleManagerActuator}
                    onClose={() => setScheduleManagerActuator(null)}
                    actuatorId={scheduleManagerActuator.id}
                    actuatorName={scheduleManagerActuator.name}
                    onChanged={() => refreshScheduleCount(scheduleManagerActuator.id)}

                />
            )}

        </div>
    );
};

export default SmartHomeView;
