// super_admin: assign registered Android phones to a tenant (PUT /devices/{serial}/tenant).
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import Badge from '../../common/Badge';
import InlineNotice from '../../common/InlineNotice';
import LinearProgress from '../../common/LinearProgress';
import {
  getRegisteredDevices,
  setDeviceTenant,
  syncDevices,
  type RegisteredDevice,
} from '../../../services/deviceOwnershipService';
import { useTenantDirectory } from '../../../hooks/useTenantDirectory';
import { toApiFailure } from '../../../utils/tenantErrors';
import type { Tenant } from '../../../models/interfaces/Tenant';

interface Props {
  tenant: Tenant | null;
  onClose: () => void;
}

const TenantDevicesModal: React.FC<Props> = ({ tenant, onClose }) => {
  const { t } = useTranslation();
  const { nameOf } = useTenantDirectory(tenant !== null);
  const [devices, setDevices] = useState<RegisteredDevice[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Run an optional write, then reload the list.
  const run = useCallback(
    async (write?: () => Promise<void>) => {
      setBusy(true);
      setError(null);
      try {
        await write?.();
        setDevices(await getRegisteredDevices());
      } catch (err) {
        setError(toApiFailure(err, t, write ? 'tenant.errors.save_failed' : 'tenant.errors.load_failed').message);
      } finally {
        setBusy(false);
      }
    },
    [t],
  );

  const tenantId = tenant?.id;
  useEffect(() => {
    if (tenantId) run();
  }, [tenantId, run]);

  return (
    <Modal
      isOpen={tenant !== null}
      onClose={() => !busy && onClose()}
      title={t('tenant.devices.title', { name: tenant?.name ?? '' })}
      size="medium"
      content={
        <div className="px-7 pb-4 space-y-3">
          {busy && <LinearProgress position="relative" thickness="h-1" duration={3000} />}
          {tenant && !(tenant.modules ?? []).includes('android') && (
            <InlineNotice variant="warning">{t('tenant.devices.no_android')}</InlineNotice>
          )}
          {error && <InlineNotice variant="danger">{error}</InlineNotice>}
          {!busy && !error && devices.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-300">{t('tenant.devices.empty')}</p>
          )}
          <ul className="divide-y divide-gray-100 dark:divide-gray-600">
            {devices.map((device) => {
              const mine = device.client_id === tenant?.id;
              return (
                <li key={device.serial} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{device.name || device.serial}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-300 truncate">{device.serial}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {device.client_id && (
                      <Badge
                        label={mine ? t('tenant.devices.assigned') : nameOf(device.client_id)}
                        variant={mine ? 'success' : 'info'}
                        size="small"
                      />
                    )}
                    <Button
                      label={
                        mine
                          ? t('tenant.devices.remove')
                          : device.client_id
                            ? t('tenant.devices.move')
                            : t('tenant.devices.assign')
                      }
                      variant="secondary"
                      size="xs"
                      rounded="lg"
                      disabled={busy}
                      onClick={() => tenant && run(() => setDeviceTenant(device.serial, mine ? null : tenant.id))}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      }
      actions={
        <div className="flex gap-4">
          <Button
            label={t('tenant.devices.sync')}
            variant="primary"
            rounded="lg"
            className="min-w-[150px]"
            disabled={busy}
            onClick={() => run(syncDevices)}
          />
          <Button
            label={t('tenant.cancel')}
            variant="secondary"
            rounded="lg"
            className="min-w-[150px]"
            disabled={busy}
            onClick={onClose}
          />
        </div>
      }
    />
  );
};

export default TenantDevicesModal;
