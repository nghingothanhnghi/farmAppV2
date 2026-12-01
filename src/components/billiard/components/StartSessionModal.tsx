// src/components/billiard/components/StartSessionModal.tsx
// Step 4: open play, timed play or a package. Never sends planned_minutes and package_id together (422).
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import Spinner from '../../common/Spinner';
import NumberInput from '../../common/NumberInput';
import { FormGroup, FormLabel } from '../../common/Form';
import { usePackages } from '../../../hooks/usePackages';
import { DEFAULT_CURRENCY, formatDuration, formatMoneyString } from '../../../utils/billiard';
import type { BilliardTable, StartTablePayload } from '../../../models/interfaces/Billiard';

type Mode = 'open' | 'timed' | 'package';

const PRESETS = [30, 60, 90, 120];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  table: BilliardTable | null;
  busy: boolean;
  /** Resolves true when the session started (the page navigates away). */
  onConfirm: (table: BilliardTable, payload?: StartTablePayload) => Promise<boolean>;
}

const Choice: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }> = ({
  active,
  onClick,
  children,
  disabled,
}) => (
  <Button
    type="button"
    onClick={onClick}
    disabled={disabled}
    variant="outline"
    size="sm"
    rounded="lg"
    className={`transition-colors ${active
        ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200'
        : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:text-gray-200 dark:hover:bg-white/5'
      }`}
  >
    {children}
  </Button>
);

const StartSessionModal: React.FC<Props> = ({ isOpen, onClose, table, busy, onConfirm }) => {
  const { t } = useTranslation();
  // Active packages only (the default list). Any user of the club may read them.
  const { packages, loading, error, actions } = usePackages({ enabled: isOpen });

  const [mode, setMode] = useState<Mode>('open');
  const [minutes, setMinutes] = useState(60);
  const [packageId, setPackageId] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode('open');
      setMinutes(60);
      setPackageId(null);
    }
  }, [isOpen, table?.id]);

  // A package that vanished from the list (deactivated elsewhere) cannot stay selected.
  useEffect(() => {
    if (packageId !== null && !packages.some((p) => p.id === packageId)) setPackageId(null);
  }, [packages, packageId]);

  const canSubmit =
    !!table && (mode === 'open' || (mode === 'timed' && minutes >= 1 && minutes <= 1440) || (mode === 'package' && packageId !== null));

  const handleSubmit = async () => {
    if (!table || !canSubmit) return;
    const payload: StartTablePayload | undefined =
      mode === 'timed' ? { planned_minutes: minutes } : mode === 'package' ? { package_id: packageId! } : undefined;
    const started = await onConfirm(table, payload);
    // 400 "Package is not available" / 404 "Package not found": the list is stale, reload it.
    if (!started && mode === 'package') actions.fetchPackages();
  };

  const body = (
    <div className="px-7 pb-4 space-y-4 min-h-[220px]">
      <div className="flex flex-wrap gap-2">
        <Choice active={mode === 'open'} disabled={busy} onClick={() => setMode('open')}>
          {t('billiard_tables.start.open', { defaultValue: 'Open play' })}
        </Choice>
        <Choice active={mode === 'timed'} disabled={busy} onClick={() => setMode('timed')}>
          {t('billiard_tables.start.timed', { defaultValue: 'Timed play' })}
        </Choice>
        <Choice active={mode === 'package'} disabled={busy} onClick={() => setMode('package')}>
          {t('billiard_tables.start.package', { defaultValue: 'Package' })}
        </Choice>
      </div>

      {mode === 'open' && (
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {t('billiard_tables.start.open_note', { defaultValue: 'No time limit. The bill follows the real play time.' })}
        </p>
      )}

      {mode === 'timed' && (
        <div className="space-y-3">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t('billiard_tables.start.timed_note', {
              defaultValue: 'A countdown only. The table does not stop by itself and the bill still follows the real play time.',
            })}
          </p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((m) => (
              <Choice key={m} active={minutes === m} disabled={busy} onClick={() => setMinutes(m)}>
                {formatDuration(m)}
              </Choice>
            ))}
          </div>
          <FormGroup className="space-y-1">
            <FormLabel htmlFor="start_minutes">
              {t('billiard_tables.start.minutes', { defaultValue: 'Minutes (1 to 1440)' })}
            </FormLabel>
            <NumberInput id="start_minutes" value={minutes} onChange={setMinutes} min={1} max={1440} step={15} disabled={busy} />
          </FormGroup>
        </div>
      )}

      {mode === 'package' && (
        <div className="space-y-2">
          {loading && packages.length === 0 ? (
            <div className="flex justify-center py-6">
              <Spinner size={24} />
            </div>
          ) : error && packages.length === 0 ? (
            <div className="text-center space-y-2 py-2">
              <p className="text-sm text-red-500">{error}</p>
              <Button label="Retry" variant="secondary" size="sm" rounded="lg" onClick={actions.fetchPackages} />
            </div>
          ) : packages.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-300">
              {t('billiard_tables.start.no_packages', { defaultValue: 'No active packages. A manager can add one in Packages.' })}
            </p>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {packages.map((p) => {
                const selected = packageId === p.id;
                return (
                  <li key={p.id}>
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() => setPackageId(p.id)}
                      variant="outline"
                      rounded="lg"
                      fullWidth
                      className={`h-auto justify-start p-3 text-left transition-colors ${selected
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40'
                          : 'border-gray-200 hover:bg-gray-50 dark:border-white/10 dark:hover:bg-white/5'
                        }`}
                    >
                      <div className="w-full space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-gray-800 dark:text-gray-100">
                            {p.name}
                          </span>
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">
                            {formatMoneyString(p.price, DEFAULT_CURRENCY)}
                          </span>
                        </div>

                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatDuration(p.duration_minutes)}
                          {p.items?.length
                            ? ` · ${p.items.map((i) => `${i.included_quantity} × ${i.product_name ?? `#${i.product_id}`}`).join(', ')}`
                            : ''}
                        </p>
                      </div>
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {t('billiard_tables.start.package_note', {
              defaultValue: 'The package price covers table time. Time beyond the package is billed by the normal rule.',
            })}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={busy ? () => { } : onClose}
      title={`${t('btn.start_session')}${table ? ` · ${table.name}` : ''}`}
      size="small"
      content={body}
      actions={
        <div className="flex gap-4">
          <Button
            label={busy ? 'Starting...' : t('btn.start_session')}
            onClick={handleSubmit}
            disabled={busy || !canSubmit}
            className="min-w-[150px]"
            rounded="lg"
          />
          <Button label={t('btn.cancel')} variant="secondary" onClick={onClose} disabled={busy} className="min-w-[150px]" rounded="lg" />
        </div>
      }
    />
  );
};

export default StartSessionModal;
