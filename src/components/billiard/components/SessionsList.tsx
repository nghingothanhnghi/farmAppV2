
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../common/Button';
import DataGrid from '../../common/dataGrid/dataGrid';
import type { SessionListItem } from '../../../models/interfaces/Billiard';
import {
    formatClubDateTime,
    formatNumber,
} from '../../../utils/formatters';

interface SessionsListProps {
    sessions: SessionListItem[];
    total: number;
    hasMore: boolean;
    loadingMore: boolean;
    onLoadMore: () => void;
    onOpen: (sessionId: number) => void;
    /** Super admin sees every club: show the club name beside the table name (when the row has it). */
    showClub?: boolean;
}

const SessionsList: React.FC<SessionsListProps> = ({
    sessions,
    total,
    hasMore,
    loadingMore,
    onLoadMore,
    onOpen,
    showClub = false,
}) => {
    const { t } = useTranslation();

    const columnDefs = useMemo(() => [
        {
            headerName: t('billiard.session'),
            field: 'session_id',
            width: 110,
            filter: false,
            cellRenderer: (params: { value: number }) => (
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                    #{params.value}
                </span>
            ),
        },
        {
            headerName: t('dataGrid.headerName.table_name'),
            field: 'table_name',
            flex: 1,
            minWidth: 130,
            valueGetter: (params: { data?: SessionListItem }) =>
                showClub && params.data?.club_name
                    ? `${params.data.club_name} · ${params.data.table_name}`
                    : params.data?.table_name,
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
                formatClubDateTime(params.value),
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
    ], [t, showClub]);

    return (
        <div>
            <DataGrid
                rowData={sessions}
                columnDefs={columnDefs}
                height="auto"
                // Paging is the server's (Load more): no second, client-side pager on top of it.
                pagination={false}
                // Guide: tap a row to open its bill (the pay screen decides from the bill, not the row).
                onRowClicked={(e: { data?: SessionListItem }) => {
                    if (e.data) onOpen(e.data.session_id);
                }}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-500 dark:text-gray-400">
                <span>
                    {t('common.showing', 'Showing')} {sessions.length} / {total}
                </span>

                {hasMore && (
                    <Button
                        label={t('btn.load_more', { defaultValue: 'Load more' })}
                        variant="secondary"
                        rounded="lg"
                        onClick={onLoadMore}
                        disabled={loadingMore}
                    />
                )}
            </div>
        </div>

    );
};

export default SessionsList;
