// src/components/billiard/components/TableCard.tsx
import React, { useState } from 'react';
import { IconPencil, IconTrash, IconTool, IconBookmark, IconLockOpen } from '@tabler/icons-react';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import { HoverSlideIn } from "../../common/HoverSlideIn";
import StartStopButtons from './StartStopButtons';
import { useTranslation } from 'react-i18next';
import { parseUtc, formatCompactDuration } from '../../../utils/formatters';
import {
  DEFAULT_CURRENCY,
  formatElapsed,
  formatMoneyString,
} from '../../../utils/billiard';
import type {
  ActiveTable,
  BilliardTable,
} from '../../../models/interfaces/Billiard';
import {
  getTableStatusLabel,
  getTableStatusVariant,
} from '../../../utils/status';

interface Props {
  table: BilliardTable;
  live?: ActiveTable;
  now: number; // shared 1s tick from the page
  starting: boolean;
  disabled: boolean; // another start is in flight
  onStart: (table: BilliardTable) => void;
  onOpen: (sessionId: number) => void;
  onEdit?: (table: BilliardTable) => void;
  onDeactivate?: (table: BilliardTable) => void;
  onStatusChange?: (table: BilliardTable, action: 'reserve' | 'maintenance' | 'release') => void;
  deactivating?: boolean;
  statusChanging?: boolean;
  /** "Stop several" mode: a running table with a loaded session gets a checkbox. */
  selectMode?: boolean;
  selected?: boolean;
  /** Set when the limit is reached: unticked tiles cannot be ticked, ticked ones can still be cleared. */
  selectDisabled?: boolean;
  onToggleSelect?: (sessionId: number) => void;
}

const Row: React.FC<{
  label: string;
  value: string;
  bold?: boolean;
}> = ({ label, value, bold }) => (
  <div className="flex items-center justify-between text-xs">
    <span className="text-gray-500 dark:text-gray-400">{label}</span>
    <span
      className={
        bold
          ? 'font-semibold text-gray-900 dark:text-white'
          : 'text-gray-700 dark:text-gray-200'
      }
    >
      {value}
    </span>
  </div>
);

const TableCard: React.FC<Props> = ({
  table,
  live,
  now,
  starting,
  disabled,
  onStart,
  onOpen,
  onEdit,
  onDeactivate,
  onStatusChange,
  deactivating = false,
  statusChanging = false,
  selectMode = false,
  selected = false,
  selectDisabled = false,
  onToggleSelect,
}) => {
  const { t } = useTranslation();

  const [isHovered, setIsHovered] = useState(false);

  const currency = live?.currency ?? DEFAULT_CURRENCY;
  const elapsed = live
    ? Math.max(0, Math.floor((now - parseUtc(live.start_time)) / 1000))
    : 0;

  // While playing, show the rate of the rule frozen at session start.
  const rate =
    table.status === 'playing' && live?.hourly_rate
      ? live.hourly_rate
      : table.hourly_rate;

  // Timed play / package: countdown from the server's ends_at, overtime once it has passed.
  const remaining =
    live?.ends_at != null ? Math.floor((parseUtc(live.ends_at) - now) / 1000) : null;

  // const overtimeMinutes = Number(live?.overtime_minutes ?? 0);

  const variant = getTableStatusVariant(table.status);
  const isPlaying = table.status === 'playing';
  const actionsDisabled = isPlaying || disabled || deactivating || statusChanging;
  const canSelect = selectMode && isPlaying && !!live && !!onToggleSelect;

  return (
    <div
      className={`bg-white rounded-lg shadow border bg-gradient-to-b from-white to-zinc-50 dark:from-gray-900 dark:to-gray-800 dark:shadow-[0_2px_6px_rgba(0,0,0,0.5)] p-4 space-y-3 flex flex-col ${
        selected ? 'border-red-400 ring-2 ring-red-300 dark:border-red-500 dark:ring-red-500/40' : 'border-gray-100 dark:border-white/5'
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-start justify-between gap-2">
        {canSelect && (
          <input
            type="checkbox"
            className="mt-0.5 size-4 shrink-0 accent-red-600"
            aria-label={t('billiard_tables.bulk_stop.select_table', { table: table.name, defaultValue: `Select ${table.name}` })}
            checked={selected}
            disabled={disabled || (selectDisabled && !selected)}
            onChange={() => live && onToggleSelect?.(live.session_id)}
          />
        )}
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
            {table.name}
          </h3>
          <p className="text-[0.625rem] text-gray-500 dark:text-gray-400">
            {formatMoneyString(rate, currency)} / h
            {live?.pricing_rule_name
              ? ` · ${live.pricing_rule_name}`
              : ''}
          </p>
        </div>
        <Badge
          label={getTableStatusLabel(table.status)}
          variant={variant}
          size="xsmall"
          className="shrink-0 whitespace-nowrap capitalize"
        />
      </div>

      {table.status === 'playing' && (
        <div className="space-y-1 flex-1">
          {live ? (
            <>
              <div className="text-center number-digital text-2xl font-semibold text-gray-900 dark:text-yellow-200">
                {formatElapsed(elapsed)}
              </div>

              {remaining !== null && (
                <div
                  className="flex items-center justify-center gap-2 "
                >
                  <Badge
                    label={remaining < 0 ? t('billiard_tables.cards.overtime') : t('billiard_tables.cards.remaining')}
                    variant={remaining < 0 ? 'danger' : 'success'}
                  />
                  <span className={`text-xs font-medium ${remaining < 0 ? 'text-red-600 dark:text-red-300' : 'text-gray-500 dark:text-gray-300'
                    }`}>{formatCompactDuration(Math.abs(remaining))}</span>
                </div>
              )}

              {live.package_name && (
                <p className="text-[0.625rem] text-gray-500 dark:text-gray-400 text-center">
                  {t('billiard_tables.cards.package', { defaultValue: 'Package' })}: {live.package_name}
                </p>
              )}

              {live.needs_billing_review && (
                <div
                  role="status"
                  className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[0.625rem] text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
                >
                  <Badge label="Needs billing review" variant="warning" size="xsmall" />
                  {live.billing_review_reason && <p className="mt-0.5">{live.billing_review_reason}</p>}
                </div>
              )}

              <div className="space-y-1 border-t border-gray-200 dark:border-white/5 pt-2">
                <Row
                  label={t('billiard_tables.cards.fee_table')}
                  value={formatMoneyString(live.current_table_fee, currency)}
                />
                <Row
                  label={t('billiard_tables.cards.fee_product')}
                  value={formatMoneyString(live.current_product_fee, currency)}
                />
                {Number(live.current_discount ?? 0) > 0 && (
                  <Row
                    label={t('billiard_tables.cards.discount')}
                    value={`−${formatMoneyString(live.current_discount!, currency)}`}
                  />
                )}
                <Row
                  label={t('billiard_tables.cards.fee_total')}
                  value={formatMoneyString(live.current_total, currency)}
                  bold
                />
              </div>
            </>
          ) : (
            <p className="text-xs text-gray-400">Loading session…</p>
          )}
        </div>
      )}
      <div className="mt-auto">
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            {table.status === 'available' && (
              <StartStopButtons
                status="available"
                busy={starting}
                disabled={disabled}
                onStart={() => onStart(table)}
                fullWidth
                iconOnly={isHovered}
              />
            )}

            {table.status === 'playing' && (
              <Button
                label={t('btn.open_session')}
                variant="secondary"
                rounded="lg"
                fullWidth
                disabled={!live}
                onClick={() => live && onOpen(live.session_id)}
              />
            )}
            {table.status === 'reserved' && onStatusChange && (
              <Button
                label={t('btn.release', { defaultValue: 'Release' })}
                variant="secondary"
                rounded="lg"
                fullWidth
                disabled={actionsDisabled}
                icon={<IconLockOpen size={15} />}
                iconPosition="left"
                onClick={() => onStatusChange(table, 'release')}
              />
            )}

            {table.status === 'maintenance' && onStatusChange && (
              <Button
                label={t('btn.release', { defaultValue: 'Release' })}
                variant="secondary"
                rounded="lg"
                fullWidth
                disabled={actionsDisabled}
                icon={<IconLockOpen size={15} />}
                iconPosition="left"
                onClick={() => onStatusChange(table, 'release')}
              />
            )}
          </div>


          {/* Status actions */}
          {onStatusChange && table.status === 'available' && (
            <>
              <Button
                label={t('btn.reserve', { defaultValue: 'Reserve' })}
                variant="secondary"
                rounded="full"
                disabled={actionsDisabled}
                icon={<IconBookmark size={15} />}
                iconOnly
                onClick={() => onStatusChange(table, 'reserve')}
              />
              <Button
                label={t('btn.maintenance', { defaultValue: 'Maintenance' })}
                variant="secondary"
                rounded="full"
                disabled={actionsDisabled}
                icon={<IconTool size={15} />}
                iconOnly
                onClick={() => onStatusChange(table, 'maintenance')}
              />
            </>
          )}
          

          {onStatusChange && table.status === 'reserved' && (
            <Button
              label={t('btn.maintenance', { defaultValue: 'Maintenance' })}
              variant="secondary"
              rounded="full"
              disabled={actionsDisabled}
              icon={<IconTool size={15} />}
              iconOnly
              onClick={() => onStatusChange(table, 'maintenance')}
            />
          )}
          {/* Edit / Delete */}
          {(onEdit || onDeactivate) && (
            <HoverSlideIn
              isHovered={isHovered}
              from="right"
              className="flex shrink-0 items-center gap-1"
            >

              {onEdit && (
                <Button
                  label={t('btn.edit')}
                  variant="secondary"
                  rounded="full"
                  disabled={actionsDisabled}
                  onClick={() => onEdit(table)}
                  icon={<IconPencil size={15} />}
                  iconOnly
                />
              )}

              {onDeactivate && (
                <Button
                  label={t('btn.deactivate', { defaultValue: 'Deactivate' })}
                  variant="secondary"
                  rounded="full"
                  disabled={actionsDisabled}
                  onClick={() => onDeactivate(table)}
                  icon={<IconTrash size={15} />}
                  iconOnly
                />
              )}
            </HoverSlideIn>
          )}
        </div>
      </div>
    </div>
  );
};

export default TableCard;
