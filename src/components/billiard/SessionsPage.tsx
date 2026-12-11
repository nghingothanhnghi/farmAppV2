// src/components/billiard/SessionsPage.tsx
// Screen 14 (Sessions list, manager). GET /sessions, summaries only: a row never pays or totals,
// it opens the bill (GET /sessions/{id}) on the normal pay screen.
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { IconArrowLeft, IconRefresh, IconSearch } from '@tabler/icons-react';
import Spinner from '../common/Spinner';
import Button from '../common/Button';
import PageTitle from '../common/PageTitle';
import LinearProgress from '../common/LinearProgress';
import EmptyState from '../common/EmptyState';
import Tabs from '../common/Tabs';
import { FloatingLabelInput, FloatingLabelSelect } from '../common/Form';
import SessionsList from './components/SessionsList';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import { useSessions, useSessionCount } from '../../hooks/useSessions';
import { billiardService } from '../../services/billiard_service';
import { dateRangeToIso } from '../../utils/formatters';
import { toDateParam, daysAgo } from '../../utils/billiard';
import type {
    BilliardTable,
    SessionListFilters,
    SessionListStatus,
    SessionPaymentState,
} from '../../models/interfaces/Billiard';

type Tab = 'unpaid' | 'pending' | 'paid_today' | 'history';

const TABS: Tab[] = ['unpaid', 'pending', 'paid_today', 'history'];

const SessionsPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    // Only admin, manager and super_admin may call GET /sessions (others get 403).
    const canView = useHasAnyRole(['admin', 'super_admin', 'manager']);
    const isSuperAdmin = useHasAnyRole(['super_admin']);

    const [tab, setTab] = useState<Tab>('unpaid');

    // Optional "this table only" filter (GET /sessions?table_id=), kept across tabs.
    const [tables, setTables] = useState<BilliardTable[]>([]);
    const [tableId, setTableId] = useState<number | ''>('');
    useEffect(() => {
        if (!canView) return;
        let cancelled = false;
        billiardService
            .getTables()
            .then((list) => !cancelled && setTables(list))
            .catch(() => {
                /* the filter is optional: the list still works without it */
            });
        return () => {
            cancelled = true;
        };
    }, [canView]);
    const tableFilter = tableId === '' ? undefined : tableId;

    // "History" tab filters (the other tabs have none on purpose: an old unpaid bill must show).
    const [status, setStatus] = useState<SessionListStatus>('completed');
    const [paymentState, setPaymentState] = useState<SessionPaymentState | ''>('');
    const [startDate, setStartDate] = useState(daysAgo(30));
    const [endDate, setEndDate] = useState(toDateParam(new Date()));
    const [applied, setApplied] = useState({
        startDate: daysAgo(30),
        endDate: toDateParam(new Date()),
    });

    const todayStart = dateRangeToIso(toDateParam(new Date()));

    const filters = useMemo<SessionListFilters>(() => {
        switch (tab) {
            case 'unpaid':
                return { payment_state: 'unpaid', table_id: tableFilter };
            case 'pending':
                return { payment_state: 'pending', table_id: tableFilter };
            case 'paid_today':
                return { payment_state: 'paid', start_date: todayStart, table_id: tableFilter };
            default:
                return {
                    status,
                    table_id: tableFilter,
                    payment_state: paymentState || undefined,
                    start_date: dateRangeToIso(applied.startDate),
                    end_date: dateRangeToIso(applied.endDate, true),
                };
        }
    }, [tab, status, paymentState, applied, todayStart, tableFilter]);

    const {
        sessions,
        total,
        hasMore,
        loading,
        loadingMore,
        error,
        forbidden,
        loadMore,
        refetch,
    } = useSessions(filters, canView);

    // Counters for the two work-queue tabs, whatever tab is open.
    const unpaid = useSessionCount({ payment_state: 'unpaid', table_id: tableFilter }, canView && !forbidden);
    const pending = useSessionCount({ payment_state: 'pending', table_id: tableFilter }, canView && !forbidden);

    const invalidDateRange = Boolean(startDate && endDate && startDate > endDate);

    const applyFilters = () => {
        if (!startDate || !endDate || invalidDateRange) return;
        setApplied({ startDate, endDate });
    };

    const refresh = () => {
        refetch();
        unpaid.refetch();
        pending.refetch();
    };

    const tabLabel = (key: Tab) => {
        const label = t(`billiard_tables.sessions_tab_${key}`, {
            defaultValue:
                key === 'unpaid'
                    ? 'Unpaid'
                    : key === 'pending'
                        ? 'Pending'
                        : key === 'paid_today'
                            ? 'Paid today'
                            : 'History',
        });
        const count = key === 'unpaid' ? unpaid.count : key === 'pending' ? pending.count : null;
        return count === null ? label : `${label} (${count})`;
    };

    if (!canView || forbidden) {
        return (
            <div className="space-y-6">
                <PageTitle
                    title={t('billiard_tables.sessions_history_title')}
                    subtitle={t('billiard_tables.sessions_history_description')}
                />
                <EmptyState
                    message={t(
                        'billiard_tables.sessions_manager_only',
                        'Only a manager can see the sessions list. Ask a manager to find an unpaid bill.',
                    )}
                />
                <Button
                    label={t('btn.back_to_tables')}
                    variant="secondary"
                    icon={<IconArrowLeft size={16} />}
                    iconPosition="left"
                    rounded="lg"
                    onClick={() => navigate('/billiard')}
                />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('billiard_tables.sessions_history_title')}
                subtitle={t('billiard_tables.sessions_history_description')}
                actions={
                    <>

                        <Button
                            label={t('btn.back_to_tables')}
                            variant="secondary"
                            icon={<IconArrowLeft size={16} />}
                            iconPosition="left"
                            rounded="lg"
                            onClick={() => navigate('/billiard')}
                        />
                    </>
                }
            />
            <div className='space-y-2'>
                {/* Tabs: the filters live in the tab, not in a local copy of the data. */}
                <Tabs
                    tabs={TABS.map((key) => ({
                        id: key,
                        label: tabLabel(key),
                    }))}
                    activeTab={tab}
                    onTabChange={(value) => setTab(value as Tab)}
                    variant="pill"
                    equalWidth={false}
                    syncWithUrl={false}
                    rightActions={
                        <Button
                            label={t('btn.refresh')}
                            variant="secondary"
                            icon={<IconRefresh size={16} />}
                            iconPosition="left"
                            rounded="lg"
                            onClick={refresh}
                            disabled={loading}
                        />
                    }
                />
                <div className="flex flex-wrap items-center gap-4">
                    <FloatingLabelSelect
                        id="session_table"
                        name="table_id"
                        className="min-w-[220px] max-w-xs"
                        label={t('select.table.label', { defaultValue: 'Table' })}
                        value={tableId === '' ? '' : String(tableId)}
                        onChange={(e) => setTableId(e.target.value ? Number(e.target.value) : '')}
                    >
                        <option value="">{t('common.all', 'All')}</option>
                        {tables.map((tb) => (
                            <option key={tb.id} value={tb.id}>
                                {tb.name}
                            </option>
                        ))}
                    </FloatingLabelSelect>
                    {tab === 'history' && (
                        <div className="flex flex-wrap items-center gap-4">
                            <FloatingLabelSelect
                                id="session_status"
                                name="status"
                                className="min-w-[180px]"
                                label={t('select.session_status.label')}
                                value={status}
                                onChange={(e) => setStatus(e.target.value as SessionListStatus)}
                            >
                                <option value="completed">{t('billiard.session_status.completed', 'Completed')}</option>
                                <option value="active">{t('billiard.session_status.active', 'Active')}</option>
                                <option value="cancelled">{t('billiard.session_status.cancelled', 'Cancelled')}</option>
                            </FloatingLabelSelect>
                            <FloatingLabelSelect
                                id="payment_status"
                                name="payment_state"
                                className="min-w-[180px]"
                                label={t('select.sessions_payment_status.label')}
                                value={paymentState}
                                onChange={(e) => setPaymentState(e.target.value as SessionPaymentState | '')}
                            >
                                <option value="">{t('common.all', 'All')}</option>
                                <option value="unpaid">{t('billiard.payment_state.unpaid', 'Unpaid')}</option>
                                <option value="pending">{t('billiard.payment_state.pending', 'Pending')}</option>
                                <option value="paid">{t('billiard.payment_state.paid', 'Paid')}</option>
                            </FloatingLabelSelect>
                            <FloatingLabelInput
                                id="start_date"
                                name="start_date"
                                type="date"
                                label={t('input.from.label')}
                                value={startDate}
                                max={endDate || undefined}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="min-w-[180px]"
                            />
                            <FloatingLabelInput
                                id="end_date"
                                name="end_date"
                                type="date"
                                label={t('input.to.label')}
                                value={endDate}
                                min={startDate || undefined}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="min-w-[180px]"
                            />
                            <Button
                                label={t('btn.apply', { defaultValue: 'Apply' })}
                                icon={loading ? <Spinner size={18} colorClass="border-white" /> : <IconSearch size={18} />}
                                iconOnly
                                onClick={applyFilters}
                                rounded='lg'
                                disabled={loading || invalidDateRange}
                            />
                            {invalidDateRange && (
                                <p className="mt-2 text-sm text-red-500">
                                    {t('common.invalid_date_range', 'End date must be after start date.')}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {loading && <Spinner />}
            {/* List */}
            {error && sessions.length === 0 ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={refetch}
                        disabled={loading}
                        className="mt-2 font-semibold underline disabled:opacity-50"
                    >
                        {t('common.retry', 'Retry')}
                    </button>
                </div>
            ) : sessions.length === 0 && !loading ? (
                <EmptyState
                    message={t('billiard.no_sessions_description', 'Try changing your filters.')}
                />
            ) : (
                <>
                    {error && (
                        <p className="text-sm text-amber-600">
                            {error} {t('common.showing_last_result', 'Showing the last result.')}
                        </p>
                    )}
                    <SessionsList
                        sessions={sessions}
                        total={total}
                        hasMore={hasMore}
                        loadingMore={loadingMore}
                        onLoadMore={loadMore}
                        showClub={isSuperAdmin}
                        onOpen={(id) => navigate(`/billiard/sessions/${id}`)}
                    />
                </>
            )}
        </div>
    );
};

export default SessionsPage;
