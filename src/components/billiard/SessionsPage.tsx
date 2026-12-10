
import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';

import PageTitle from '../common/PageTitle';
import LinearProgress from '../common/LinearProgress';
import EmptyState from '../common/EmptyState';
import { FloatingLabelInput, FloatingLabelSelect } from '../common/Form';

import SessionsList from './components/SessionsList';
import { useSessions } from '../../hooks/useSessions';

const PAGE_SIZE = 200;

const SessionsPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [status, setStatus] = useState('completed');
    const [paymentState, setPaymentState] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const {
        sessions,
        loading,
        error,
        refetch,
    } = useSessions({
        status: status || undefined,
        payment_state: paymentState || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        limit: PAGE_SIZE,
        offset: 0,
    });

    const invalidDateRange = Boolean(
        startDate && endDate && startDate > endDate
    );

    const clearFilters = () => {
        setStatus('completed');
        setPaymentState('');
        setStartDate('');
        setEndDate('');
    };

    const openSession = (sessionId: number) => {
        navigate(`/billiard/sessions/${sessionId}`);
    };

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('billiard.session_history')}
                subtitle={t('billiard.session_history_description')}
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
                    label={t('common.status')}
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                >
                    <option value="">{t('common.all', 'All')}</option>
                    <option value="completed">
                        {t('billiard.session_status.completed', 'Completed')}
                    </option>
                    <option value="active">
                        {t('billiard.session_status.active', 'Active')}
                    </option>
                    <option value="cancelled">
                        {t('billiard.session_status.cancelled', 'Cancelled')}
                    </option>
                </FloatingLabelSelect>
                {/* Payment status */}
                <FloatingLabelSelect
                    id="payment_status"
                    name="payment_state"
                    className="min-w-[180px]"
                    label={t('billiard.payment_status')}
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
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <button
                        type="button"
                        onClick={clearFilters}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
                    >
                        {t('common.clear', 'Clear')}
                    </button>

                    <button
                        type="button"
                        onClick={refetch}
                        disabled={loading || invalidDateRange}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {t('common.refresh', 'Refresh')}
                    </button>
                </div>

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
