
import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { IconArrowLeft, IconRefresh, IconSearch } from '@tabler/icons-react';
import Spinner from '../common/Spinner';
import Button from '../common/Button';
import PageTitle from '../common/PageTitle';
import LinearProgress from '../common/LinearProgress';
import EmptyState from '../common/EmptyState';
import { FloatingLabelInput, FloatingLabelSelect } from '../common/Form';
import SessionsList from './components/SessionsList';
import { useSessions } from '../../hooks/useSessions';
import { dateRangeToIso } from '../../utils/formatters';
import { toDateParam, daysAgo } from '../../utils/billiard';

const PAGE_SIZE = 200;

const SessionsPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [status, setStatus] = useState('completed');
    const [paymentState, setPaymentState] = useState('');
    const [startDate, setStartDate] = useState(daysAgo(30));
    const [endDate, setEndDate] = useState(toDateParam(new Date()));

    const [appliedFilters, setAppliedFilters] = useState({
        startDate: daysAgo(30),
        endDate: toDateParam(new Date()),
    });

    const {
        sessions,
        loading,
        error,
        refetch,
    } = useSessions({
        status: status || undefined,
        payment_state: paymentState || undefined,
        start_date: dateRangeToIso(appliedFilters.startDate),
        end_date: dateRangeToIso(appliedFilters.endDate, true),
        limit: PAGE_SIZE,
        offset: 0,
    });

    const invalidDateRange = Boolean(
        startDate && endDate && startDate > endDate
    );

    const openSession = (sessionId: number) => {
        navigate(`/billiard/sessions/${sessionId}`);
    };

    const applyFilters = () => {
        if (!startDate || !endDate || startDate > endDate) {
            return;
        }

        setAppliedFilters({
            startDate,
            endDate,
        });
    };

    const refresh = () => {
        refetch();
    };

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('billiard_tables.sessions_history_title')}
                subtitle={t('billiard_tables.sessions_history_description')}
                actions={
                    <>
                        <Button
                            label={t('btn.refresh')}
                            variant="secondary"
                            icon={<IconRefresh size={16} />}
                            iconPosition="left"
                            rounded="lg"
                            onClick={refresh}
                            disabled={loading || invalidDateRange}
                        />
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
            {loading && (
                <LinearProgress
                    position="absolute"
                    thickness="h-1"
                    duration={3000}
                />
            )}
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-4">
                {/* Session status */}
                <FloatingLabelSelect
                    id="session_status"
                    name="status"
                    className="min-w-[180px]"
                    label={t('select.session_status.label')}
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                >
                    <option value="completed">
                        {t('billiard.session_status.completed', 'Completed')}
                    </option>
                </FloatingLabelSelect>
                {/* Payment status */}
                <FloatingLabelSelect
                    id="payment_status"
                    name="payment_state"
                    className="min-w-[180px]"
                    label={t('select.sessions_payment_status.label')}
                    value={paymentState}
                    onChange={(e) => setPaymentState(e.target.value)}
                >
                    <option value="">{t('common.all', 'All')}</option>
                    <option value="unpaid">
                        {t('billiard.payment_state.unpaid', 'Unpaid')}
                    </option>
                    <option value="pending">
                        {t('billiard.payment_state.pending', 'Pending')}
                    </option>
                    <option value="paid">
                        {t('billiard.payment_state.paid', 'Paid')}
                    </option>
                </FloatingLabelSelect>
                {/* Start date */}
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
                {/* End date */}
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
                    label={loading ? 'Loading...' : 'Apply'}
                    icon={
                        loading ? (
                            <Spinner size={18} colorClass="border-white" />
                        ) : (
                            <IconSearch size={18} />
                        )
                    }
                    iconOnly
                    onClick={applyFilters}
                    disabled={loading || invalidDateRange}
                />

                {invalidDateRange && (
                    <p className="mt-2 text-sm text-red-500">
                        {t(
                            'common.invalid_date_range',
                            'End date must be after start date.'
                        )}
                    </p>
                )}


            </div>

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
                    message={t(
                        'billiard.no_sessions_description',
                        'Try changing your filters.'
                    )}
                />
            ) : (
                <SessionsList
                    sessions={sessions}
                    onOpen={openSession}
                />
            )}
        </div>
    );
};

export default SessionsPage;
