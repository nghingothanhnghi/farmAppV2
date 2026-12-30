// src/components/billiard/components/PaymentLines.tsx
// Screen 4 of the payments guide: the receipt (paid bill) and the payment-line history.
// Drawn from the bill alone. A bill can go from paid back to pending/unpaid when a manager
// voids a line, so this never assumes "paid" is final.
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import ContentList from '../../common/contentList/ContentList';
import ContentListItem from '../../common/contentList/ContentListItem';
import ListItemText from '../../common/contentList/ListItemText';
import { formatDateTime } from '../../../utils/formatters';
import { formatMoneyString, getBillState, toAmount } from '../../../utils/billiard';
import type { BillResponse, PaymentLine } from '../../../models/interfaces/Billiard';

import {
  getPaymentMethodLabel,
  getPaymentLineStatusLabel,
  getPaymentLineStatusVariant,
} from '../../../utils/status';

interface Props {
  bill: BillResponse;
  /** Managers and admins only; the server enforces it too (403). */
  canVoid: boolean;
  busy: boolean;
  onVoid: (lineId: number, reason: string) => Promise<unknown>;
}

const MIN_REASON = 3;
const MAX_REASON = 255;

// const Row: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
//   <div className="flex items-center justify-between gap-3 text-sm">
//     <span className="text-gray-600 dark:text-gray-300">{label}</span>
//     <span className="text-gray-800 dark:text-gray-100 text-right">{value}</span>
//   </div>
// );

const LineItem: React.FC<{
  line: PaymentLine;
  currency: string;
  canVoid: boolean;
  busy: boolean;
  onVoid: (line: PaymentLine) => void;
}> = ({ line, currency, canVoid, busy, onVoid }) => {
  const { t } = useTranslation();
  const statusLabel = getPaymentLineStatusLabel(line.status);
  const statusVariant = getPaymentLineStatusVariant(line.status);

  // cancelled / voided lines stay visible but greyed out
  const dimmed = line.status === 'cancelled' || line.status === 'voided';

  // return (
  //   <li className={`py-2 space-y-1 ${dimmed ? 'opacity-60' : ''}`}>
  //     <div className="flex items-center justify-between gap-3">
  //       <div className="flex items-center gap-2 min-w-0">
  //         <span className={`text-sm text-gray-800 dark:text-gray-100 ${dimmed ? 'line-through' : ''}`}>
  //           {getPaymentMethodLabel(line.method)}
  //         </span>
  //         <Badge
  //           label={statusLabel}
  //           variant={statusVariant}
  //           size="xsmall"
  //         />
  //       </div>
  //       <span className={`text-sm font-medium text-gray-900 dark:text-white ${dimmed ? 'line-through' : ''}`}>
  //         {formatMoneyString(line.amount, currency)}
  //       </span>
  //     </div>

  //     {line.method === 'cash' && line.status === 'completed' && line.cash_tendered !== null && (
  //       <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">
  //         {t("cashier.handed_over", {
  //           amount: formatMoneyString(line.cash_tendered, currency),
  //         })}

  //         {line.change_given !== null && (
  //           <> · {t("cashier.change", {
  //             amount: formatMoneyString(line.change_given, currency),
  //           })}</>
  //         )}
  //       </p>
  //     )}
  //     {line.status === 'completed' && line.confirmed_at && (
  //       <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">{formatDateTime(line.confirmed_at)}</p>
  //     )}
  //     {line.status === 'voided' && (
  //       <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">
  //         {t('badge_status.voided')} {formatDateTime(line.voided_at)}
  //         {line.void_reason ? ` · ${line.void_reason}` : ''}
  //       </p>
  //     )}
  //     {line.status === 'failed' && (
  //       <p className="text-[0.6875rem] text-red-600">
  //         This payment could not be recorded. Pay the balance again.
  //       </p>
  //     )}

  //     {line.status === 'completed' && canVoid && (
  //       <div className="flex justify-end">
  //         <Button
  //           label={t('btn.void_payment')}
  //           size="xs"
  //           variant="danger"
  //           rounded="lg"
  //           disabled={busy}
  //           onClick={() => onVoid(line)}
  //         />
  //       </div>
  //     )}
  //   </li>
  // );

  return (
    <ContentListItem
      className={`py-2 ${dimmed ? 'opacity-60' : ''}`}
      left={
        <div className="space-y-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`text-sm text-gray-800 dark:text-gray-100 ${dimmed ? 'line-through' : ''}`}>
              {getPaymentMethodLabel(line.method)}
            </span>
            <Badge
              label={statusLabel}
              variant={statusVariant}
              size="xsmall"
            />
          </div>

          {line.method === 'cash' && line.status === 'completed' && line.cash_tendered !== null && (
            <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">
              {t("cashier.handed_over", {
                amount: formatMoneyString(line.cash_tendered, currency),
              })}

              {line.change_given !== null && (
                <> · {t("cashier.change", {
                  amount: formatMoneyString(line.change_given, currency),
                })}</>
              )}
            </p>
          )}

          {line.status === 'completed' && line.confirmed_at && (
            <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">
              {formatDateTime(line.confirmed_at)}
            </p>
          )}

          {line.status === 'voided' && (
            <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">
              {t('badge_status.voided')} {formatDateTime(line.voided_at)}
              {line.void_reason ? ` · ${line.void_reason}` : ''}
            </p>
          )}

          {line.status === 'failed' && (
            <p className="text-[0.6875rem] text-red-600">
              This payment could not be recorded. Pay the balance again.
            </p>
          )}

          {line.status === 'completed' && canVoid && (
            <div className="flex justify-end">
              <Button
                label={t('btn.void_payment')}
                size="xs"
                variant="danger"
                rounded="lg"
                disabled={busy}
                onClick={() => onVoid(line)}
              />
            </div>
          )}
        </div>
      }
      right={
        <span className={`text-sm font-medium text-gray-900 dark:text-white ${dimmed ? 'line-through' : ''}`}>
          {formatMoneyString(line.amount, currency)}
        </span>
      }
    />
  );

};

const PaymentLines: React.FC<Props> = ({ bill, canVoid, busy, onVoid }) => {
  const { t } = useTranslation();
  const c = bill.currency;
  const state = getBillState(bill);
  const paid = state === 'paid';
  const lines = bill.payments ?? [];

  const [voiding, setVoiding] = useState<PaymentLine | null>(null);
  const [reason, setReason] = useState('');

  // Nothing to show: no lines, and not a settled bill.
  if (!paid && lines.length === 0) return null;

  const trimmed = reason.trim();
  const reasonOk = trimmed.length >= MIN_REASON && trimmed.length <= MAX_REASON;
  const balance = toAmount(bill.balance_due);

  const closeVoid = () => {
    if (busy) return;
    setVoiding(null);
    setReason('');
  };

  const submitVoid = async () => {
    if (!voiding || !reasonOk) return;
    const res = await onVoid(voiding.id, trimmed);
    if (res) {
      setVoiding(null);
      setReason('');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow border border-gray-100 dark:border-white/5 dark:bg-gray-900 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-gray-800 dark:text-gray-100">
          {paid ? t("cashier.receipt") : t("cashier.payment")}
        </h3>
        {bill.payment_method && paid && (
          //  <Badge label={METHOD_LABEL[bill.payment_method] ?? bill.payment_method} variant="info" size="xsmall" /> 
          <Badge
            label={getPaymentMethodLabel(bill.payment_method)}
            variant="info"
            size="xsmall"
          />
        )}
      </div>

      {lines.length > 0 ? (
        // <ul className="divide-y divide-gray-200 dark:divide-white/5">
        //   {lines.map((l) => (
        //     <LineItem
        //       key={l.id}
        //       line={l}
        //       currency={c}
        //       canVoid={canVoid}
        //       busy={busy}
        //       onVoid={(line) => setVoiding(line)}
        //     />
        //   ))}
        // </ul>
        <ContentList>
          {lines.map((l) => (
            <LineItem
              key={l.id}
              line={l}
              currency={c}
              canVoid={canVoid}
              busy={busy}
              onVoid={(line) => setVoiding(line)}
            />
          ))}
        </ContentList>
      ) : (
        // Paid before the payment module existed: settled, but there is no line detail.
        <p className="text-sm text-gray-600 dark:text-gray-300">Settled. No payment line detail is available for this bill.</p>
      )}

      {/* <div className="space-y-1.5 border-t border-gray-200 dark:border-white/5 pt-3">
        {lines.length > 0 && <Row label={t("cashier.paid_so_far")} value={formatMoneyString(bill.amount_paid ?? 0, c)} />}
        {!paid && balance > 0 && <Row label={t("cashier.balance_due")} value={<b>{formatMoneyString(balance, c)}</b>} />}
        {paid && <Row label={t("cashier.paid_at")} value={formatDateTime(bill.paid_at)} />}
        {paid && (
          <Row
            label={t("cashier.received_by")}
            value={bill.paid_by ?? 'Confirmed automatically by the bank'}
          />
        )}
      </div> */}

      <ContentList divided={false} className="border-t border-gray-200 dark:border-white/5 pt-3">
        {lines.length > 0 && (
          <ContentListItem
            className="py-1.5"
            left={
              <ListItemText
                title={t("cashier.paid_so_far")}
              />
            }
            right={
              <span className="text-sm text-gray-800 dark:text-gray-100">
                {formatMoneyString(bill.amount_paid ?? 0, c)}
              </span>
            }
          />
        )}

        {!paid && balance > 0 && (
          <ContentListItem
            className="py-1.5"
            left={
              <ListItemText
                title={t("cashier.balance_due")}
              />
            }
            right={
              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                {formatMoneyString(balance, c)}
              </span>
            }
          />
        )}

        {paid && (
          <ContentListItem
            className="py-1.5"
            left={
              <ListItemText
                title={t("cashier.paid_at")}
              />
            }
            right={
              <span className="text-sm text-gray-800 dark:text-gray-100">
                {formatDateTime(bill.paid_at)}
              </span>
            }
          />
        )}

        {paid && (
          <ContentListItem
            className="py-1.5"
            left={
              <ListItemText
                title={t("cashier.received_by")}
              />
            }
            right={
              <span className="text-sm text-gray-800 dark:text-gray-100">
                {bill.paid_by ?? 'Confirmed automatically by the bank'}
              </span>
            }
          />
        )}
      </ContentList>

      <Modal
        isOpen={voiding !== null}
        onClose={closeVoid}
        title={
          voiding
            ? t('billiard_tables.modals.void.title', {
              amount: formatMoneyString(voiding.amount, c),
            })
            : 'Void payment'
        }
        size="small"
        content={
          <div className="px-10 pb-4 space-y-2">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {t('billiard_tables.modals.void.description')}
            </p>
            <textarea
              aria-label="Void reason"
              rows={3}
              maxLength={MAX_REASON}
              value={reason}
              disabled={busy}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. gave too much change"
              className="w-full text-sm bg-transparent dark:bg-gray-800 dark:text-gray-100 border border-slate-200 dark:border-gray-700 rounded-md px-3 py-2 focus:outline-none focus:border-slate-400"
            />
            {reason.length > 0 && !reasonOk && (
              <p className="text-xs text-red-600">Reason must be at least {MIN_REASON} characters.</p>
            )}
          </div>
        }
        actions={
          <div className="flex gap-4">
            <Button
              label={busy ? 'Voiding...' : t('btn.void_payment')}
              variant="danger"
              onClick={submitVoid}
              disabled={busy || !reasonOk}
              className="min-w-[150px]"
              rounded="lg"
            />
            <Button label={t("btn.cancel")} variant="secondary" onClick={closeVoid} disabled={busy} className="min-w-[150px]" rounded="lg" />
          </div>
        }
      />
    </div>
  );
};

export default PaymentLines;
