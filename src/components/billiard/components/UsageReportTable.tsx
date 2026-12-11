// src/components/billiard/components/UsageReportTable.tsx
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import DataGrid from '../../common/dataGrid/dataGrid';
import { addDecimalStrings, DEFAULT_CURRENCY, formatDuration, formatMoneyCompact, formatMoneyString } from '../../../utils/billiard';
import type { UsageReport, UsageTotals } from '../../../models/interfaces/Billiard';

interface Props {
  report: UsageReport;
  currency?: string;
}

  // Money cells keep the EXACT amount: right-aligned, equal-width digits, wide enough to fit.
const moneyCol = { minWidth: 150, filter: false, cellClass: 'text-right tabular-nums whitespace-nowrap', headerClass: 'ag-right-aligned-header' };

const UsageReportTable: React.FC<Props> = ({ report, currency = DEFAULT_CURRENCY }) => {
  const { t, i18n } = useTranslation();
  const { rows } = report;

  // Prefer server totals; otherwise sum exactly (decimal strings via BigInt).
  const totals: UsageTotals = useMemo(
    () =>
      report.totals ?? {
        times_played: rows.reduce((s, r) => s + r.times_played, 0),
        total_minutes: rows.reduce((s, r) => s + r.total_minutes, 0),
        table_revenue: addDecimalStrings(rows.map((r) => r.table_revenue)),
        product_revenue: addDecimalStrings(rows.map((r) => r.product_revenue)),
        discount_total: addDecimalStrings(rows.map((r) => r.discount_total)),
        total_revenue: addDecimalStrings(rows.map((r) => r.total_revenue)),
        unpaid_total: addDecimalStrings(rows.map((r) => r.unpaid_total)),
      },
    [report.totals, rows]
  );

  const columnDefs = useMemo(
    () => [
      { headerName: t("dataGrid.headerName.table_name"), field: 'table_name', flex: 1 },
      { headerName: t("dataGrid.headerName.time_played"), field: 'times_played', width: 140, filter: false },
      {
        headerName: t("dataGrid.headerName.total_time_played"),
        field: 'total_minutes',
        width: 140,
        filter: false,
        valueFormatter: (p: { value?: number }) => formatDuration(Number(p.value ?? 0)),
      },
      {
        headerName: t("dataGrid.headerName.table_revenue"),
        field: 'table_revenue',
        flex: 1,
        ...moneyCol,
        valueFormatter: (p: { value?: string }) => formatMoneyString(p.value ?? '0', currency),
      },
      {
        headerName: t('dataGrid.headerName.product_revenue'),
        field: 'product_revenue',
        flex: 1,
        ...moneyCol,
        valueFormatter: (p: { value?: string }) => formatMoneyString(p.value ?? '0', currency),
      },
      {
        headerName: t("dataGrid.headerName.discounts"),
        field: 'discount_total',
        flex: 1,
        ...moneyCol,
        valueFormatter: (p: { value?: string }) => `−${formatMoneyString(p.value ?? '0', currency)}`,
      },
      {
        headerName: t("dataGrid.headerName.revenue"),
        field: 'total_revenue',
        flex: 1,
        ...moneyCol,
        valueFormatter: (p: { value?: string }) => formatMoneyString(p.value ?? '0', currency),
      },
      {
        headerName: t("dataGrid.headerName.unPaid"),
        field: 'unpaid_total',
        flex: 1,
        ...moneyCol,
        valueFormatter: (p: { value?: string }) => formatMoneyString(p.value ?? '0', currency),
      },
    ],
    [currency, t]
  );

  type StatColor = 'blue' | 'violet' | 'cyan' | 'indigo' | 'rose' | 'emerald' | 'amber';

  const stat = (
    label: string, 
    value: string,
    color: StatColor = 'blue',
    className = '',
    fullValue?: string, // exact amount, shown on hover when `value` is the short form
  ) => {

    const colors: Record<StatColor, string> = {
      blue: 'border-blue-200 dark:border-blue-500/20 bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/40 dark:to-gray-900',
      violet: 'border-violet-200 dark:border-violet-500/20 bg-gradient-to-br from-violet-50 to-white dark:from-violet-950/40 dark:to-gray-900',
      cyan: 'border-cyan-200 dark:border-cyan-500/20 bg-gradient-to-br from-cyan-50 to-white dark:from-cyan-950/40 dark:to-gray-900',
      indigo: 'border-indigo-200 dark:border-indigo-500/20 bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-950/40 dark:to-gray-900',
      rose: 'border-rose-200 dark:border-rose-500/20 bg-gradient-to-br from-rose-50 to-white dark:from-rose-950/40 dark:to-gray-900',
      emerald: 'border-emerald-200 dark:border-emerald-500/20 bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/40 dark:to-gray-900',
      amber: 'border-amber-200 dark:border-amber-500/20 bg-gradient-to-br from-amber-50 to-white dark:from-amber-950/40 dark:to-gray-900',
    };

    const textColors: Record<StatColor, string> = {
      blue: 'text-blue-700 dark:text-blue-300',
      violet: 'text-violet-700 dark:text-violet-300',
      cyan: 'text-cyan-700 dark:text-cyan-300',
      indigo: 'text-indigo-700 dark:text-indigo-300',
      rose: 'text-rose-700 dark:text-rose-300',
      emerald: 'text-emerald-700 dark:text-emerald-300',
      amber: 'text-amber-700 dark:text-amber-300',
    };
    return (
      <div className={`min-w-0 rounded-lg border shadow-sm p-4 ${colors[color]} ${className}`}>
        <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 tracking-wide">{label}</h3>
        <p
          title={fullValue}
          className={`whitespace-nowrap text-xl font-bold tabular-nums sm:text-2xl ${textColors[color]}`}
        >
          {value}
        </p>
      </div>
    )
  };

  // Cards show the short form (5,59 tỷ ₫); the exact amount is the tooltip.
  const moneyStat = (label: string, amount: string, color: StatColor, className: string, negative: boolean) => {
    const sign = negative ? '−' : '';
    return stat(
      label,
      `${sign}${formatMoneyCompact(amount, currency, i18n.language)}`,
      color,
      className,
      `${sign}${formatMoneyString(amount, currency)}`,
    );
  };

  return (
    <div className="grid h-full min-h-0 min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
      {/* Left: DataGrid */}
      <div className="order-2 min-h-0 min-w-0 xl:order-1">
        <DataGrid
          rowData={rows}
          columnDefs={columnDefs}
          pagination
          paginationPageSize={10}
          height="auto"
        />
      </div>

      {/* Right: Statistics */}
      <div className="order-1 grid min-h-0 min-w-0 grid-cols-2 content-start gap-3 xl:order-2">
        {stat(
          t("billiard_tables.cards.times_played_billiard.label"),
          String(totals.times_played),
          'blue'
        )}

        {stat(
          t("billiard_tables.cards.total_time_billiard.label"),
          formatDuration(totals.total_minutes),
          'violet'
        )}

        {moneyStat(
          t("billiard_tables.cards.table_revenue_billiard.label"),
          totals.table_revenue,
          'emerald',
          '',
          false,
        )}

        {moneyStat(
          t("billiard_tables.cards.total_product_revenue_billiard.label"),
          totals.product_revenue,
          'cyan',
          '',
          false,
        )}

        {moneyStat(
          t("billiard_tables.cards.discounts_billiard.label"),
          totals.discount_total,
          'indigo',
          '',
          true,
        )}

        {moneyStat(
          t("billiard_tables.cards.total_revenue_billiard.label"),
          totals.total_revenue,
          'rose',
          '',
          false,
        )}

        {moneyStat(
          t("billiard_tables.cards.total_unPaid_billiard.label"),
          totals.unpaid_total,
          'amber',
          'col-span-2',
          false,
        )}
      </div>
    </div>
  );
};

export default UsageReportTable;
