// src/components/billiard/components/BulkStopResultModal.tsx
// Shows one row per table after POST /sessions/bulk-stop. `stopped` and `already_stopped` carry the
// bill (open its pay screen); `failed` means that table was not changed and stays on the board.
import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import Badge from '../../common/Badge';
import { formatMoneyString, getBillState } from '../../../utils/billiard';
import type { BulkStopResponse, BulkStopResult } from '../../../models/interfaces/Billiard';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  response: BulkStopResponse | null;
  /** session_id -> table name, captured when the cashier confirmed (the board may have moved on). */
  tableNames: Record<number, string>;
  onOpenBill: (sessionId: number) => void;
}

const statusVariant = (status: BulkStopResult['status']) =>
  status === 'stopped' ? 'success' : status === 'already_stopped' ? 'warning' : 'danger';

const BulkStopResultModal: React.FC<Props> = ({ isOpen, onClose, response, tableNames, onOpenBill }) => {
  const { t } = useTranslation();

  return (
    <Modal
      isOpen={isOpen && response !== null}
      onClose={onClose}
      title={t('billiard_tables.bulk_stop.result_title', { defaultValue: 'Stop result' })}
      size="small"
      content={
        <div className="space-y-3 px-6 pb-4 text-sm">
          {response && (
            <>
              <p className="text-gray-600 dark:text-gray-300">
                {t('billiard_tables.bulk_stop.summary', {
                  stopped: response.stopped_count,
                  already: response.already_stopped_count,
                  failed: response.failed_count,
                  defaultValue: `${response.stopped_count} stopped, ${response.already_stopped_count} already stopped, ${response.failed_count} failed.`,
                })}
              </p>

              <ul className="divide-y divide-gray-200 dark:divide-white/10">
                {response.results.map((r) => {
                  const paid = !!r.bill && getBillState(r.bill) === 'paid';
                  const name = r.bill?.table_name ?? tableNames[r.session_id] ?? `#${r.session_id}`;
                  return (
                    <li key={r.session_id} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-800 dark:text-gray-100 truncate">{name}</span>
                          <Badge
                            label={paid ? t('billiard_tables.bulk_stop.paid', { defaultValue: 'Paid' }) : t(`billiard_tables.bulk_stop.status.${r.status}`, { defaultValue: r.status })}
                            variant={paid ? 'primary' : statusVariant(r.status)}
                            size="xsmall"
                          />
                        </div>
                        {r.status === 'failed' ? (
                          <p className="text-xs text-red-600 dark:text-red-300">{r.error}</p>
                        ) : (
                          r.bill && (
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {formatMoneyString(r.bill.grand_total, r.bill.currency)}
                            </p>
                          )
                        )}
                      </div>
                      {r.bill && (
                        <Button
                          label={paid ? t('billiard_tables.bulk_stop.view_bill', { defaultValue: 'View' }) : t('billiard_tables.bulk_stop.open_bill', { defaultValue: 'Open bill' })}
                          variant={paid ? 'secondary' : 'primary'}
                          rounded="lg"
                          size="sm"
                          onClick={() => onOpenBill(r.session_id)}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      }
      actions={
        <Button
          label={t('btn.close', { defaultValue: 'Close' })}
          variant="secondary"
          rounded="lg"
          onClick={onClose}
          className="min-w-[150px]"
        />
      }
    />
  );
};

export default BulkStopResultModal;
