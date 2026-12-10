
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import DataGrid from '../../common/dataGrid/dataGrid';
import type { SessionListItem } from '../../../models/interfaces/Billiard';
import {
  formatDateTime,
  formatNumber,
} from '../../../utils/formatters';

interface SessionsListProps {
  sessions: SessionListItem[];
  onOpen: (sessionId: number) => void;
}

const SessionsList: React.FC<SessionsListProps> = ({
  sessions,
  onOpen,
}) => {
  const { t } = useTranslation();

  const columnDefs = useMemo(() => [
    {
      headerName: t('billiard.session'),
      field: 'session_id',
      width: 110,
      filter: false,
      cellRenderer: (params: { value: number; data: SessionListItem }) => (
        <button
          type="button"
          onClick={() => onOpen(params.data.session_id)}
          className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          #{params.value}
        </button>
      ),
    },
    {
      headerName: t('billiard.table'),
      field: 'table_name',
      flex: 1,
      minWidth: 130,
    },
    {
      headerName: t('common.status'),
      field: 'status',
      width: 125,
      filter: false,
      valueFormatter: (params: { value: string }) =>
        t(`billiard.session_status.${params.value}`, params.value),
    },
    {
      headerName: t('billiard.payment_status'),
      field: 'payment_state',
      width: 140,
      filter: false,
      valueFormatter: (params: { value: string }) =>
        t(`billiard.payment_state.${params.value}`, params.value),
    },
    {
      headerName: t('billiard.payment_method'),
      field: 'payment_method',
      width: 145,
      filter: false,
      valueFormatter: (params: { value?: string | null }) =>
        params.value
          ? t(`billiard.payment_method.${params.value}`, params.value)
          : '—',
    },
    {
      headerName: t('billiard.total'),
      field: 'grand_total',
      width: 140,
      filter: false,
      cellClass: 'font-semibold text-right',
      valueFormatter: (params: { value: string }) =>
        `${formatNumber(Number(params.value || 0), '', 0)} ₫`,
    },
    {
      headerName: t('billiard.end_time'),
      field: 'end_time',
      minWidth: 170,
      filter: false,
      valueFormatter: (params: { value?: string | null }) =>
        formatDateTime(params.value),
    },
    {
      headerName: t('billiard.billing_review'),
      field: 'needs_billing_review',
      width: 145,
      filter: false,
      cellRenderer: (params: { value: boolean }) =>
        params.value ? (
          <span className="font-medium text-amber-600">
            {t('billiard.review_required')}
          </span>
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
  ], [t, onOpen]);

  return (
    <DataGrid
      rowData={sessions}
      columnDefs={columnDefs}
      height="auto"
    />
  );
};

export default SessionsList;
