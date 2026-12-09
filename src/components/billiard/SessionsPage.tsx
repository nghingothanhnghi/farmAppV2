
import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';

import PageTitle from '../common/PageTitle';
import LinearProgress from '../common/LinearProgress';
import EmptyState from '../common/EmptyState';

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
    <div className="space-y-4">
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
      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-sm text-gray-600 dark:text-gray-300">
              {t('common.status')}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm dark:border-gray-600"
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
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600 dark:text-gray-300">
              {t('billiard.payment_status')}
            </label>
            <select
              value={paymentState}
              onChange={(e) => setPaymentState(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm dark:border-gray-600"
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
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600 dark:text-gray-300">
              {t('common.start_date', 'From date')}
            </label>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm dark:border-gray-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600 dark:text-gray-300">
              {t('common.end_date', 'To date')}
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm dark:border-gray-600"
            />
          </div>
        </div>

        {invalidDateRange && (
          <p className="mt-2 text-sm text-red-500">
            {t(
              'common.invalid_date_range',
              'End date must be after start date.'
            )}
          </p>
        )}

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
