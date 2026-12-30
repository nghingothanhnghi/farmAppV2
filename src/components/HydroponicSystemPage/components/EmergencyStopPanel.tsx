// src/components/HydroponicSystemPage/components/EmergencyStopPanel.tsx
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconAlertOctagon } from '@tabler/icons-react';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import Spinner from '../../common/Spinner';
import { useAuth } from '../../../contexts/authContext';
import { useHydroSystem } from '../../../hooks/useHydroSystem';
import { useEmergencyStop } from '../../../hooks/useEmergencyStop';
import { emergencyStopService } from '../../../services/emergencyStopService';
import { formatDateTime } from '../../../utils/formatters';
import type {
  EmergencyActuatorStatus,
  EmergencyStop,
  EmergencyStopActuator,
  EmergencyStopDevice,
} from '../../../models/interfaces/EmergencyStop';
import EmergencyStopButton from './Emergency/EmergencyStopButton';
import EmergencyReleaseButton from './Emergency/EmergencyReleaseButton';
import HistoryButton from './Emergency/HistoryButton';

const STATUS_CLASS: Record<EmergencyActuatorStatus, string> = {
  confirmed: 'text-green-700 dark:text-green-300',
  pending: 'text-amber-700 dark:text-amber-300',
  not_executed: 'text-red-700 dark:text-red-400 font-semibold',
  failed: 'text-red-700 dark:text-red-400 font-semibold',
};

/** Green only when every actuator is confirmed; anything unknown is a warning. */
const bannerClass = (stop: EmergencyStop) => {
  if (stop.outcome === 'all_confirmed') return 'border-green-600 bg-green-50 dark:bg-green-950/40';
  if (stop.outcome === 'awaiting_confirmation') return 'border-amber-500 bg-amber-50 dark:bg-amber-950/40';
  return 'border-red-600 bg-red-50 dark:bg-red-950/40';
};

const EmergencyStopPanel: React.FC = () => {
  const { t } = useTranslation();
  const { can, tenant } = useAuth();
  const { actions } = useHydroSystem();
  const { refreshData } = actions;
  const onChanged = React.useCallback(() => refreshData(), [refreshData]);
  const { stop, notIncluded, busy, error, outdated, trigger, release } = useEmergencyStop(onChanged);
  const canRelease = can('hydro.emergency_release');

  const [confirming, setConfirming] = useState<'stop' | 'release' | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<EmergencyStop[] | null>(null);
  const [historyFailed, setHistoryFailed] = useState(false);

  const k = (key: string, options?: Record<string, unknown>) =>
    t(`hydro_system.emergency.${key}`, options ?? {}) as string;

  const openHistory = async () => {
    setHistoryOpen(true);
    setHistory(null);
    setHistoryFailed(false);
    try {
      setHistory(await emergencyStopService.getHistory());
    } catch {
      setHistoryFailed(true);
    }
  };

  const confirm = () => {
    const action = confirming;
    setConfirming(null);
    if (action === 'stop') trigger();
    else if (action === 'release') release();
  };

  const actuatorNote = (device: EmergencyStopDevice, actuator: EmergencyStopActuator) => {
    if (actuator.status !== 'not_executed') return actuator.status === 'failed' ? actuator.detail : null;
    return device.online_at_request ? k('noAnswer') : k('offlineAtRequest');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <HistoryButton
          label={k('history')}
          onClick={openHistory}
        />
        <EmergencyStopButton
          label={stop ? k('stopAgain') : k('button')}
          busy={busy}
          onClick={() => setConfirming('stop')}
        />
      </div>

      {error && (
        <div role="alert" className="rounded-lg border-2 border-red-600 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm font-semibold text-red-800 dark:text-red-200">
          {k(error === 'send' ? 'sendFailed' : 'releaseFailed')}
        </div>
      )}
      {outdated && (
        <p role="status" className="text-xs text-amber-700 dark:text-amber-300 text-right">{k('outdated')}</p>
      )}

      {stop && (
        <div role="alert" className={`rounded-lg border-2 px-4 py-3 text-sm text-gray-900 dark:text-gray-100 ${bannerClass(stop)}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{k(`outcome.${stop.outcome}`)}</p>
              <p className="text-xs">
                {k('startedBy', { user: stop.initiated_by.username, time: formatDateTime(stop.created_at) })}
              </p>
              <p className="text-xs">{k('counts', { ...stop.counts })}</p>
              <p className="text-xs">{k('locked')}</p>
              {notIncluded.length > 0 && (
                <p className="text-xs font-semibold">{k('notIncluded', { ids: notIncluded.join(', ') })}</p>
              )}
            </div>
            {canRelease ? (
              // <Button variant="outline" size="sm" rounded="lg" label={k('release')} disabled={busy}
              //   onClick={() => setConfirming('release')} />
              <EmergencyReleaseButton
                label={k('release')}
                busy={busy}
                onClick={() => setConfirming('release')}
              />

            ) : (
              <span className="text-xs">{k('releaseByManager')}</span>
            )}
          </div>

          {stop.devices.length > 0 && (
            <ul className="mt-3 max-h-64 overflow-y-auto space-y-2">
              {stop.devices.map((device) => (
                <li key={device.device_id} className="rounded-md bg-white/70 dark:bg-gray-900/60 px-3 py-2">
                  <p className="flex justify-between gap-2 text-xs font-semibold">
                    <span className="truncate">{device.device_name}</span>
                    <span className={device.online ? STATUS_CLASS.confirmed : STATUS_CLASS.failed}>
                      {device.online ? k('online') : k('offline')}
                    </span>
                  </p>
                  {device.actuators.length === 0 && <p className="text-xs">{k('noActuatorsOnDevice')}</p>}
                  {device.actuators.map((actuator) => (
                    <div key={actuator.actuator_id} className="text-xs">
                      <div className="flex justify-between gap-3">
                        <span className="truncate">{actuator.name || actuator.type}</span>
                        <span className={`shrink-0 ${STATUS_CLASS[actuator.status]}`}>{k(`status.${actuator.status}`)}</span>
                      </div>
                      {actuatorNote(device, actuator) && (
                        <p className="text-right text-gray-500 dark:text-gray-400 break-words">{actuatorNote(device, actuator)}</p>
                      )}
                    </div>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Modal
        showCloseButton={false}
        size="xsmall"
        isOpen={confirming !== null}
        onClose={() => setConfirming(null)}
        content={
          <div className="text-sm px-8 pt-6 pb-8 text-center space-y-2">
            <IconAlertOctagon size={56} className="text-red-600 mx-auto" />
            <p className="font-semibold">
              {confirming === 'release'
                ? k('releaseTitle')
                : k('confirmTitle', { organisation: tenant?.name ?? k('yourOrganisation') })}
            </p>
            <p>{confirming === 'release' ? k('releaseText') : k('confirmText')}</p>
          </div>
        }
        actions={
          <div className="flex gap-4">
            <Button
              variant="danger"
              rounded="lg"
              className="min-w-[130px]"
              label={confirming === 'release' ? k('release') : k('button')}
              onClick={confirm}
            />
            <Button variant="secondary" rounded="lg" className="min-w-[130px]" label={k('cancel')}
              onClick={() => setConfirming(null)} />
          </div>
        }
      />

      <Modal
        size="small"
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={k('history')}
        content={
          <div className="px-7 py-2 text-xs space-y-3">
            {historyFailed && <p className="text-red-600">{k('historyFailed')}</p>}
            {!historyFailed && history === null && <Spinner size={24} />}
            {history?.length === 0 && <p>{k('historyEmpty')}</p>}
            {history?.map((item) => (
              <div key={item.id} className="border-b border-gray-200 dark:border-gray-600 pb-2">
                <p className="font-semibold">
                  {formatDateTime(item.created_at)} • {item.initiated_by.username}
                </p>
                <p>{k(`outcome.${item.outcome}`)}</p>
                <p>{k('counts', { ...item.counts })}</p>
                <p>
                  {item.released_at
                    ? k('releasedBy', { user: item.released_by, time: formatDateTime(item.released_at) })
                    : k('stillActive')}
                </p>
              </div>
            ))}
          </div>
        }
      />
    </div>
  );
};

export default EmergencyStopPanel;
