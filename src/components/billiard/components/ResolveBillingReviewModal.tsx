// src/components/billiard/components/ResolveBillingReviewModal.tsx
// Screen 13: resolve a flagged session. Needs `billiard.billing_review.resolve`.
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import Spinner from '../../common/Spinner';
import { FormGroup, FormLabel, FormSelect } from '../../common/Form';
import { usePackages } from '../../../hooks/usePackages';
import { DEFAULT_CURRENCY, formatDuration, formatMoneyString } from '../../../utils/billiard';
import type { BillingReviewRequest, BillResponse } from '../../../models/interfaces/Billiard';

type Choice = 'assign_package' | 'confirm_normal_pricing';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  bill: BillResponse;
  busy: boolean;
  onSubmit: (payload: BillingReviewRequest) => Promise<BillResponse | null>;
}

const Option: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }> = ({
  active,
  onClick,
  children,
  disabled,
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    aria-pressed={active}
    className={`w-full text-left rounded-lg border p-3 text-sm transition-colors disabled:opacity-50 ${
      active
        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40'
        : 'border-gray-200 hover:bg-gray-50 dark:border-white/10 dark:hover:bg-white/5'
    }`}
  >
    {children}
  </button>
);

const ResolveBillingReviewModal: React.FC<Props> = ({ isOpen, onClose, bill, busy, onSubmit }) => {
  const { t } = useTranslation();
  const { packages, loading, error, actions } = usePackages({ enabled: isOpen });
  const [choice, setChoice] = useState<Choice>('assign_package');
  const [packageId, setPackageId] = useState('');
  const [note, setNote] = useState('');

  const requested = packages.find((p) => p.id === bill.requested_package_id);

  useEffect(() => {
    if (isOpen) {
      setChoice('assign_package');
      setPackageId('');
      setNote('');
    }
  }, [isOpen]);

  // Preselect what the controller asked for when it is still on the active list.
  useEffect(() => {
    if (isOpen && requested && packageId === '') setPackageId(String(requested.id));
  }, [isOpen, requested, packageId]);

  const noteOk = note.trim().length >= 3 && note.trim().length <= 255;
  const canSubmit = choice === 'assign_package' ? packageId !== '' : noteOk;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const payload: BillingReviewRequest =
      choice === 'assign_package'
        ? { action: 'assign_package', package_id: Number(packageId) }
        : { action: 'confirm_normal_pricing', note: note.trim() };
    const res = await onSubmit(payload);
    if (res) onClose();
    else if (choice === 'assign_package') actions.fetchPackages(); // 400 inactive / 404: the list is stale
  };

  const body = (
    <div className="px-7 pb-4 space-y-4 min-h-[240px]">
      <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200 space-y-0.5">
        <p className="font-medium">
          {bill.billing_review_reason ?? t('billiard_tables.review.default_reason', { defaultValue: 'The requested package could not be applied.' })}
        </p>
        {bill.requested_package_id != null && (
          <p>
            {t('billiard_tables.review.requested', { defaultValue: 'Requested package' })}:{' '}
            {requested ? requested.name : `#${bill.requested_package_id}`}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Option active={choice === 'assign_package'} disabled={busy} onClick={() => setChoice('assign_package')}>
          <span className="font-medium text-gray-800 dark:text-gray-100">
            {t('billiard_tables.review.assign', { defaultValue: 'Assign a package' })}
          </span>
          <span className="block text-xs text-gray-500 dark:text-gray-400">
            {t('billiard_tables.review.assign_note', {
              defaultValue: 'Applies the package, makes already-added included products free and recomputes the fee if the session is stopped.',
            })}
          </span>
        </Option>
        {choice === 'assign_package' && (
          <FormGroup className="space-y-1 pl-1">
            <FormLabel htmlFor="review_package">{t('billiard_tables.start.package', { defaultValue: 'Package' })}</FormLabel>
            {loading && packages.length === 0 ? (
              <Spinner size={20} />
            ) : error && packages.length === 0 ? (
              <p className="text-xs text-red-500">{error}</p>
            ) : (
              <FormSelect id="review_package" value={packageId} onChange={(e) => setPackageId(e.target.value)} className="w-full" disabled={busy}>
                <option value="">Select a package</option>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatDuration(p.duration_minutes)} — {formatMoneyString(p.price, DEFAULT_CURRENCY)}
                  </option>
                ))}
              </FormSelect>
            )}
          </FormGroup>
        )}

        <Option active={choice === 'confirm_normal_pricing'} disabled={busy} onClick={() => setChoice('confirm_normal_pricing')}>
          <span className="font-medium text-gray-800 dark:text-gray-100">
            {t('billiard_tables.review.confirm', { defaultValue: 'Confirm normal pricing' })}
          </span>
          <span className="block text-xs text-gray-500 dark:text-gray-400">
            {t('billiard_tables.review.confirm_note', { defaultValue: 'Amounts do not change. The note is kept for audit.' })}
          </span>
        </Option>
        {choice === 'confirm_normal_pricing' && (
          <FormGroup className="space-y-1 pl-1">
            <FormLabel htmlFor="review_note">{t('billiard_tables.review.note', { defaultValue: 'Note (3 to 255 characters)' })}</FormLabel>
            <textarea
              id="review_note"
              className="w-full rounded border p-2 text-sm dark:bg-gray-800"
              rows={3}
              maxLength={255}
              value={note}
              disabled={busy}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Customer did not buy a package"
            />
          </FormGroup>
        )}
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={busy ? () => {} : onClose}
      title={t('billiard_tables.review.resolve_title', { defaultValue: 'Resolve billing review' })}
      size="small"
      content={body}
      actions={
        <div className="flex gap-4">
          <Button
            label={busy ? t('btn.saving') : t('billiard_tables.review.resolve', { defaultValue: 'Resolve' })}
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

export default ResolveBillingReviewModal;
