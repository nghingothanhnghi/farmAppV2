import React from 'react';
import type { HydroActuator } from '../../../models/interfaces/HydroSystem';
import Button from '../../common/Button';
import ButtonGroup from '../../common/ButtonGroup';
import Badge from '../../common/Badge';
import Spinner from '../../common/Spinner';
import { FormToggle } from '../../../components/common/Form';
import { IconClock, IconTrash, IconEdit, IconChevronUp, IconChevronDown, IconPlayerStop, IconAlertCircle, IconExclamationCircle } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { useSchedule } from '../../../hooks/useSchedule';
import { useHydroSystem } from '../../../hooks/useHydroSystem';
import { useAlert } from '../../../contexts/alertContext';
import { useAuth } from '../../../contexts/authContext';
import { getActuatorIcon, getActuatorReason } from '../../../utils/actuator';
import NextScheduleLabel from './NextScheduleLabel';
import type { HydroScheduleOut } from '../../../models/interfaces/HydroSchedule';
import { HoverSlideIn } from "../../common/HoverSlideIn";

import ScheduleManager from './ScheduleManager';
import ActuatorModalConfig from './ActuatorModalConfig';
import Modal from '../../common/Modal';
import { formatDateTime } from '../../../utils/formatters';

interface ActuatorCardProps {
    actuator: HydroActuator;
    allActuators: HydroActuator[];
    loading?: boolean;
    variant?: "control" | "linked"; // control = buttons, linked = toggle
    onToggle?: (id: number, active: boolean) => void;
    onManualModeChange?: (id: number, state: boolean | null) => void;
    onStop?: (id: number) => void;
    onUpdated?: () => void; // callback to parent after actuator is updated
}

const ActuatorCard: React.FC<ActuatorCardProps> = ({
    actuator,
    allActuators,
    loading = false,
    variant = "control",
    onToggle,
    onManualModeChange,
    onStop,
    onUpdated,
}) => {

    // current_state is requested by the backend; reported_state is the
    // controller's acknowledgement after it applies that request.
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

    const { Icon, color } = getActuatorIcon(actuator.type);

    console.log('Rendering ActuatorCard State:', {
        variant,
        current_state: actuator.current_state,
        reported_state: actuator.reported_state,
        is_active: actuator.is_active,
        isActive
    });

    const { t } = useTranslation();
    const { setAlert } = useAlert();
    const { can } = useAuth();
    const canEdit = can('hydro.equipment.edit');
    const canDelete = can('hydro.equipment.delete');
    const { actions, deviceStatusList } = useHydroSystem();
    // Organisation-wide lock: nothing may be switched on, and doors may only be halted
    const stopped = deviceStatusList.some(
        (d) => Boolean(d.emergency_stop) && d.actuators.some((a) => a.id === actuator.id)
    );

    const [openEdit, setOpenEdit] = React.useState(false);
    const [isUpdating, setIsUpdating] = React.useState(false);

    // ✅ single state for the schedule manager modal
    const [openScheduleManager, setOpenScheduleManager] = React.useState(false);
    const { actions: scheduleActions } = useSchedule();

    const [schedules, setSchedules] = React.useState<HydroScheduleOut[]>([]);
    const scheduleCount = schedules.length;

    React.useEffect(() => {
        let mounted = true;
        scheduleActions.fetchByActuator(actuator.id).then((data) => {
            if (mounted) setSchedules(data ?? []);
        });
        return () => { mounted = false; };
    }, [actuator.id]);

    const [isHovered, setIsHovered] = React.useState(false);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);

    const manualState = actuator.manual_state ?? null;

    const modeManual =
        manualState === null
            ? "AUTO"
            : manualState
                ? "MANUAL_ON"
                : "MANUAL_OFF";

    const reasonMeta = getActuatorReason(actuator.automation_reason);

    const isSlidingDoor = actuator.type === "sliding_door";

    // ✅ NEW — status label: sliding doors read as Up/Down, everything else On/Off
    const statusLabel = isSlidingDoor
        ? (stopped ? t('hydro_system.emergency.doorHalted') : isActive ? t('badge_status.up') : t('badge_status.down'))
        : (isActive ? t('badge_status.on') : t('badge_status.off'));

    return (
        <div
            className="bg-gray-100 dark:bg-gray-900 rounded-lg px-4 py-2 relative overflow-hidden"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <HoverSlideIn
                isHovered={isHovered}
                from="right"
                className="absolute right-2 top-2 z-10"
            >
                <div className="flex items-center space-x-1 bg-white dark:bg-gray-800 py-0.5 px-1 rounded-full shadow-md">
                    {variant === "control" && isSlidingDoor && onManualModeChange && (
                        <ButtonGroup className='ms-1'>
                            <Button
                                label="Up"
                                variant='secondary'
                                onClick={() => onManualModeChange?.(actuator.id, true)}
                                disabled={stopped || loading || !actuator.is_active || modeManual === "MANUAL_ON"}
                                size="xs"
                                icon={<IconChevronUp size={14} />}
                            />
                            <Button
                                label="Stop"
                                variant='secondary'
                                onClick={() => onStop?.(actuator.id)}
                                disabled={loading || !actuator.is_active}
                                size="xs"
                                icon={<IconPlayerStop size={14} />}
                            />
                            <Button
                                label="Down"
                                variant='secondary'
                                onClick={() => onManualModeChange?.(actuator.id, false)}
                                disabled={stopped || loading || !actuator.is_active || modeManual === "MANUAL_OFF"}
                                size="xs"
                                icon={<IconChevronDown size={14} />}
                            />
                        </ButtonGroup>
                    )}

                    {variant === "control" && !isSlidingDoor && onManualModeChange && (
                        <ButtonGroup className='ms-1'>
                            {/* AUTO */}
                            <Button
                                label="Auto"
                                variant='secondary'
                                onClick={() => onManualModeChange?.(actuator.id, null)}
                                disabled={stopped || loading || !actuator.is_active || modeManual === "AUTO"}
                                size="xs"
                            />

                            {/* MANUAL ON */}
                            <Button
                                label="On"
                                variant='secondary'
                                onClick={() => onManualModeChange?.(actuator.id, true)}
                                disabled={stopped || loading || !actuator.is_active || modeManual === "MANUAL_ON" || (modeManual === "AUTO" && isActive)} // ✅ already on via auto — no need to press On
                                size="xs"
                            />

                            {/* MANUAL OFF */}
                            <Button
                                label="Off"
                                variant='secondary'
                                onClick={() => onManualModeChange?.(actuator.id, false)}
                                disabled={loading || !actuator.is_active || modeManual === "MANUAL_OFF" || (modeManual === "AUTO" && !isActive)}
                                size="xs"
                            />
                        </ButtonGroup>

                    )}
                    {variant === "linked" && onToggle && canEdit && (
                        <FormToggle
                            id={`toggle-${actuator.id}`}
                            checked={actuator.is_active}
                            onChange={(e) => onToggle(actuator.id, e.target.checked)}
                        />
                    )}

                    {/* ✅ ONE clock button, opens ScheduleManager, shows count badge */}
                    <div className="relative">
                        <Button
                            variant="secondary"
                            icon={<IconClock size={16} />}
                            iconOnly
                            className='bg-transparent'
                            onClick={() => setOpenScheduleManager(true)}
                            rounded='full'
                            size='xs'
                        />
                        {scheduleCount > 0 && (
                            <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-[0.55rem] rounded-full w-3.5 h-3.5 flex items-center justify-center">
                                {scheduleCount}
                            </span>
                        )}
                    </div>

                    {canEdit && (
                        <Button
                            variant="secondary"
                            icon={<IconEdit size={16} />}
                            iconOnly
                            className="bg-transparent"
                            onClick={() => setOpenEdit(true)}
                            rounded="full"
                            size="xs"
                        />
                    )}

                    {canDelete && (
                        <Button
                            variant="secondary"
                            icon={<IconTrash size={16} />}
                            iconOnly
                            className="bg-transparent"
                            onClick={() => setConfirmDeleteOpen(true)}
                            rounded="full"
                            size="xs"
                        />
                    )}
                </div>
            </HoverSlideIn>
            <div className='flex items-center justify-between mb-1'>
                <div className="flex items-start space-x-2">
                    <span className="text-lg"><Icon size={18} className={color} /></span>
                    <div className='flex-1'>
                        <div className="flex items-center space-x-2">
                            <h3 className="text-[0.625rem] font-medium text-gray-700 dark:text-gray-300">
                                {actuator.name}
                            </h3>
                            {isUpdating && (
                                <div className="flex items-center gap-1 text-gray-400">
                                    <Spinner size={10} />
                                    <span className="text-[0.55rem]">
                                        {t('btn.saving')}
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="flex items-center space-x-1">
                            {/* STATUS DOT */}
                            <div
                                className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-green-600 dark:bg-green-300' : 'bg-gray-400'
                                    }`}
                            />
                            {/* STATUS TEXT */}
                            <span
                                className={`text-[0.625rem] ${isActive ? 'text-green-600 dark:text-green-300' : 'text-gray-400'
                                    }`}
                            >
                                {statusLabel}
                            </span>

                            {/* MODE — only for normal actuators */}
                            {!isSlidingDoor && (
                                <>
                                    <div className="h-2 border-l border-gray-500 dark:border-gray-700 mx-2" />
                                    {/* MODE */}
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
                                            ? t('badge_status.auto')
                                            : modeManual === "MANUAL_ON"
                                                ? t('actuator_reason.manual_on')
                                                : t('actuator_reason.manual_off')}
                                    </span>
                                    {modeManual === "AUTO" && isActive && reasonMeta.labelKey && (
                                        <span className={`text-[0.625rem] ml-1 ${reasonMeta.color}`}>
                                            ({t(reasonMeta.labelKey)})
                                        </span>
                                    )}
                                </>
                            )}


                        </div>
                        {stopped && (
                            <p className="text-[0.625rem] font-semibold text-red-600 dark:text-red-400">
                                {t('hydro_system.emergency.controlsLocked')}
                            </p>
                        )}
                        {modeManual === 'AUTO' && actuator.is_active && (
                            <NextScheduleLabel schedules={schedules} />
                        )}
                        <p className="text-[0.625rem] text-gray-500">
                            Pin {actuator.pin} • Port {actuator.port}
                        </p>

                        <p
                            className={`text-[0.625rem] ${reportedClass} flex gap-1 items-center`}
                            title={actuator.reported_state_error || undefined}
                        >
                            <IconExclamationCircle size={10} />
                            {reportedLabel}
                            {actuator.reported_state_at && !reportPending && (
                                <> • {formatDateTime(actuator.reported_state_at)}</>
                            )}
                        </p>
                        {reportFailed && (
                            <p className="text-[0.625rem] text-red-600 dark:text-red-400 break-words">
                                {actuator.reported_state_error}
                            </p>
                        )}
                        {!actuator.is_active && (
                            <Badge label={t("toggle.actuator_unlinked.label")} variant='warning' size='xsmall' />
                        )}
                    </div>
                </div>
            </div>

            {actuator.sensor_key && (
                <p className="text-xs text-gray-600">
                    Linked to: {actuator.sensor_key}
                    {actuator.linked_sensor_value !== null && (
                        <> (Value: {actuator.linked_sensor_value})</>
                    )}
                </p>
            )}

            {/* ✅ Only ScheduleManager here — it owns its own ScheduleForm internally */}
            <ScheduleManager
                isOpen={openScheduleManager}
                onClose={() => setOpenScheduleManager(false)}
                actuatorId={actuator.id}
                actuatorName={actuator.name}
                onChanged={() => scheduleActions.fetchByActuator(actuator.id).then((d) => setSchedules(d ?? []))}
            />

            <ActuatorModalConfig
                isOpen={openEdit}
                onClose={() => setOpenEdit(false)}
                actuator={actuator}
                usedPins={allActuators
                    .filter(a => a.id !== actuator.id)
                    .map(a => `${a.pin}`)
                    .filter(Boolean)}
                onSubmit={async (id, data) => {
                    setIsUpdating(true);

                    try {
                        await actions.patchActuator(id, data);
                        await onUpdated?.(); // REFRESH LIST
                        setOpenEdit(false);
                    } finally {
                        setIsUpdating(false);
                    }
                }}
            />

            <Modal
                showCloseButton={false}
                size="xsmall"
                isOpen={confirmDeleteOpen}
                onClose={() => setConfirmDeleteOpen(false)}
                content={
                    <div className="text-sm px-10 pt-6 pb-10 text-center">
                        <IconAlertCircle size={64} className="text-red-500 mb-4 mx-auto" />
                        Are you sure you want to delete actuator{" "}
                        <strong>{actuator.name}</strong>?
                    </div>
                }
                actions={
                    <div className="flex gap-4">
                        <Button
                            label="Yes, Delete"
                            variant="danger"
                            onClick={async () => {
                                try {
                                    await actions.deleteActuator(actuator.id);
                                    await onUpdated?.();
                                } catch (err: any) {
                                    setAlert({
                                        type: "error",
                                        message: err?.response?.data?.detail ?? "Failed to delete actuator. Please try again.",
                                    });
                                } finally {
                                    setConfirmDeleteOpen(false);
                                }
                            }}
                            className="min-w-[150px]"
                            rounded="lg"
                        />
                        <Button
                            label="Cancel"
                            variant="secondary"
                            onClick={() => setConfirmDeleteOpen(false)}
                            className="min-w-[150px]"
                            rounded="lg"
                        />
                    </div>
                }
            />

        </div>
    );
};

export default ActuatorCard;
