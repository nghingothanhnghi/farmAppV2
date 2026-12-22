// src/components/billiard/components/BillView.tsx
import React from 'react';
import { useTranslation } from 'react-i18next';
import Badge from '../../common/Badge';
import FoodDrinkImg from '../../../assets/icons/food_drink-icon.png'
import EmptyState from '../../common/EmptyState';
import { formatDateTime } from '../../../utils/formatters';
import { getPaymentMethodLabel, getBillStatusLabel, getBillStatusVariant, } from '../../../utils/status';
import { formatDuration, formatMoneyString, getBillState } from '../../../utils/billiard';
import { getPricingSummary } from '../../../utils/pricing';
import type { BillResponse } from '../../../models/interfaces/Billiard';
import ContentList from '../../common/contentList/ContentList';
import ContentListItem from '../../common/contentList/ContentListItem';
import ListItemText from '../../common/contentList/ListItemText';

interface Props {
  bill: BillResponse;
  /** Live figures to show instead of the bill's while the session is running. */
  overrides?: Partial<Pick<BillResponse, 'total_table_fee' | 'total_product_fee' | 'grand_total'>>;
}

const BillLine: React.FC<{
  label: string;
  value: string;
  bold?: boolean;
}> = ({ label, value, bold = false }) => (
  <ContentListItem
    left={
      <ListItemText
        title={label}
      />
    }
    right={
      <span
        className={
          bold
            ? 'text-base font-bold text-gray-900 dark:text-white'
            : 'text-sm text-gray-800 dark:text-gray-100'
        }
      >
        {value}
      </span>
    }
    rightClassName="shrink-0"
  />
);

const BillView: React.FC<Props> = ({ bill, overrides }) => {
  const { t } = useTranslation();
  const b = { ...bill, ...overrides };
  const c = b.currency;
  const state = getBillState(bill);
  // The rate is the one frozen at session start, not the table's own rate. Any part may be missing.
  const pricing = getPricingSummary(bill, t);
  const hasPricing = pricing.rate !== null || pricing.ruleName || pricing.policyLabel || pricing.paramsText;
  // Package snapshot frozen at start. The package price covers table time only; overtime is billed by the rule.
  const hasPackage = !!bill.package_name;
  const overtime = Number(bill.overtime_minutes ?? 0);
  const reviewed = !!bill.billing_review_resolution;

  return (
    <div className="bg-white rounded-lg shadow border border-gray-100 dark:border-white/5 bg-gradient-to-b from-white to-zinc-50 dark:from-gray-900 dark:to-gray-800 dark:shadow-[0_2px_6px_rgba(0,0,0,0.5)] p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-100">
            {b.table_name ?? `${t('billiard_tables.cards.session_billiard.table')} #${b.table_id}`} · {t('billiard_tables.cards.session_billiard.label')} #{b.session_id}
          </h3>
          <p className="text-[0.625rem] text-gray-500 dark:text-gray-400">
            {formatDateTime(b.start_time)}
            {b.end_time ? ` → ${formatDateTime(b.end_time)}` : ' → in progress'}
            {b.duration_minutes != null && ` · ${formatDuration(b.duration_minutes)}`}
          </p>
        </div>
        <Badge
          label={getBillStatusLabel(state)}
          variant={getBillStatusVariant(state)}
          size="xsmall"
        />
      </div>

      {hasPricing && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            {t('billiard_tables.billing.pricing')}
          </p>

          <ContentList divided={false}>
            {pricing.rate !== null && (
              <BillLine
                label={t('billiard_tables.billing.rate')}
                value={`${formatMoneyString(pricing.rate, c)} / h`}
              />
            )}

            {pricing.ruleName && (
              <BillLine
                label={t('billiard_tables.billing.rule')}
                value={pricing.ruleName}
              />
            )}

            {(pricing.policyLabel || pricing.paramsText) && (
              <BillLine
                label={t('billiard_tables.billing.billing_rule')}
                value={[pricing.policyLabel, pricing.paramsText].filter(Boolean).join(' · ')}
              />
            )}
          </ContentList>
        </div>
      )}

      {hasPackage && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            {t('billiard_tables.billing.package', { defaultValue: 'Package' })}
          </p>

          <ContentList divided={false}>
            <BillLine
              label={bill.package_name!}
              value={[
                bill.package_minutes != null ? formatDuration(bill.package_minutes) : null,
                bill.package_price != null ? formatMoneyString(bill.package_price, c) : null,
              ].filter(Boolean).join(' · ')}
            />

            {overtime > 0 && (
              <BillLine
                label={t('billiard_tables.billing.overtime', {
                  defaultValue: 'Extra time beyond the package',
                })}
                value={formatDuration(overtime)}
              />
            )}
          </ContentList>
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
          {t('billiard_tables.cards.items')}
        </p>

        {b.items.length === 0 ? (
          <EmptyState
            imageSrc={FoodDrinkImg}
            width={100}
            height={100}
            message={t('billiard_tables.cards.items_content.noData')}
          />
        ) : (
          <ContentList>
            {b.items.map((it, idx) => (
              <ContentListItem
                key={it.id ?? idx}
                className="py-1.5"
                left={
                  <ListItemText
                    title={
                      <>
                        {it.product_name}
                        {it.from_package && (
                          <Badge
                            label={t('billiard_tables.billing.included', {
                              defaultValue: 'Included',
                            })}
                            variant="success"
                            size="xsmall"
                            className="ml-1.5 align-middle"
                          />
                        )}
                      </>
                    }
                    description={`${it.quantity} × ${formatMoneyString(it.unit_price, c)}`}
                  />
                }
                right={formatMoneyString(it.total_price, c)}
                rightClassName="text-xs text-gray-800 dark:text-gray-100 shrink-0"
              />
            ))}
          </ContentList>
        )}
      </div>

      <ContentList
        divided={false}
        className="space-y-1.5 border-t border-gray-200 dark:border-white/5 pt-3"
      >
        <BillLine
          label={t('billiard_tables.cards.fee_table')}
          value={formatMoneyString(b.total_table_fee, c)}
        />

        <BillLine
          label={t('billiard_tables.cards.fee_product')}
          value={formatMoneyString(b.total_product_fee, c)}
        />

        {Number(b.discount ?? 0) > 0 && (
          <BillLine
            label={b.discount_reason ? `Discount · ${b.discount_reason}` : 'Discount'}
            value={`−${formatMoneyString(b.discount!, c)}`}
          />
        )}

        <BillLine
          label={t('billiard_tables.cards.fee_total')}
          value={formatMoneyString(b.grand_total, c)}
          bold
        />
        {reviewed && (
          <div className="rounded-md bg-gray-50 p-2 text-[10px] text-gray-500 dark:bg-white/5 dark:text-gray-400">
            <p className="font-medium uppercase tracking-wide">
              {t('billiard_tables.review.title', { defaultValue: 'Needs billing review' })}
            </p>
            <p>
              {bill.billing_review_resolution === 'assign_package' ? 'Package assigned' : 'Normal pricing confirmed'}
              {bill.billing_reviewed_by ? ` by ${bill.billing_reviewed_by}` : ''}
              {bill.billing_reviewed_at ? ` · ${formatDateTime(bill.billing_reviewed_at)}` : ''}
            </p>
            {bill.billing_review_note && <p>Note: {bill.billing_review_note}</p>}
            {bill.requested_package_id != null && <p>Requested package: #{bill.requested_package_id}</p>}
          </div>
        )}
        {bill.payment_method && state === 'paid' && (
          <BillLine
            label={t('billiard_tables.receipt.paidBy')}
            value={getPaymentMethodLabel(bill.payment_method)}
          />
        )}
      </ContentList>
    </div>
  );
};

export default BillView;
