// src/components/billiard/TablesPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  IconDots,
  IconChartBar,
  IconDeviceDesktopAnalytics,
  IconMoodEmpty,
  IconTag,
  IconCirclePlus,
  IconCashRegister,
  IconBuildingBank,
  IconAlertCircle,
  IconPackage,
  IconPlayerStop,
  IconArticle,
} from '@tabler/icons-react';
import PageTitle from '../common/PageTitle';
import FullScreenButton from '../common/FullScreenButton';
import Modal from '../common/Modal';
import Button from '../common/Button';
import LinearProgress from '../common/LinearProgress';
import EmptyState from '../common/EmptyState';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import useHasPermission from '../../hooks/useHasPermission';
import { useBillingReviews } from '../../hooks/useBillingReviews';
import { useTables } from '../../hooks/useTables';
import { useActiveTables } from '../../hooks/useActiveTables';
import { useNow } from '../../hooks/useNow';
import TableCard from './components/TableCard';
import TableFormModal from './components/TableFormModal';
import StartSessionModal from './components/StartSessionModal';
import BillingReviewPanel from './components/BillingReviewPanel';
import BulkStopResultModal from './components/BulkStopResultModal';
import { getBillState } from '../../utils/billiard';
import { billiardService } from '../../services/billiard_service';
import type { BilliardTable, BulkStopResponse, BulkStopResult, StartTablePayload, TableCreate, TableStatus } from '../../models/interfaces/Billiard';
import DropdownButton from '../common/DropdownButton';
import { getTableStatusLabel } from '../../utils/status';

// The server accepts 1 to 20 distinct session ids per bulk stop.
const BULK_STOP_MAX = 20;

// The bulk-stop result must survive opening a bill and coming back, so it lives in sessionStorage
// (cleared when the tab closes) until every bill in it is paid or cancelled.
const BULK_KEY = 'billiard.bulkStop';
type StoredBulk = { response: BulkStopResponse; names: Record<number, string> };
const readBulk = (): StoredBulk | null => {
  try {
    const raw = sessionStorage.getItem(BULK_KEY);
    return raw ? (JSON.parse(raw) as StoredBulk) : null;
  } catch {
    return null;
  }
};
const writeBulk = (v: StoredBulk | null) => {
  try {
    if (v) sessionStorage.setItem(BULK_KEY, JSON.stringify(v));
    else sessionStorage.removeItem(BULK_KEY);
  } catch {
    /* storage unavailable: the list just does not survive navigation */
  }
};
const isUnpaid = (r: BulkStopResult) => {
  if (!r.bill) return false;
  const st = getBillState(r.bill);
  return st !== 'paid' && st !== 'cancelled';
};

const GROUPS: TableStatus[] = [
  'available',
  'playing',
  'reserved',
  'maintenance',
];

const TablesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canManage = useHasAnyRole(['admin', 'super_admin', 'manager']);

  const {
    tables,
    loading,
    error,
    startingId,
    creating,
    updating,
    deactivatingId,
    statusChangingId,
    bulkStopping,
    actions,
  } = useTables();

  const { byTableId, error: liveError, refetch: refetchLive } = useActiveTables(30000);
  // The list needs `billiard.billing_review.view`; on the first 403 the hook stops and the list stays hidden.
  // The per-tile badge (needs_billing_review on /tables/active) is for everyone.
  const canViewReviews = useHasPermission('billiard.billing_review.view');
  const reviews = useBillingReviews(canViewReviews);
  const now = useNow(1000); // local 1s tick for elapsed timers
  const [formOpen, setFormOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<BilliardTable | null>(null);
  const [tableToDeactivate, setTableToDeactivate] =
    useState<BilliardTable | null>(null);
  const [tableToStart, setTableToStart] = useState<BilliardTable | null>(null);
  // "Stop several": tick running tables, confirm once, then read the per-table result.
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]); // session ids, in tick order
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);
  const [bulkResult, setBulkResult] = useState<BulkStopResponse | null>(() => readBulk()?.response ?? null);
  const [bulkNames, setBulkNames] = useState<Record<number, string>>(() => readBulk()?.names ?? {});
  const [bulkOpen, setBulkOpen] = useState(() => readBulk() !== null);
  const pendingBills = bulkResult ? bulkResult.results.filter(isUnpaid).length : 0;

  // Keep the stored list in step with the screen; drop it once nothing is left to pay.
  useEffect(() => {
    writeBulk(bulkResult && pendingBills > 0 ? { response: bulkResult, names: bulkNames } : null);
  }, [bulkResult, bulkNames, pendingBills]);

  // Coming back from a bill: reload each bill so paid ones show as paid and the rest stay payable.
  useEffect(() => {
    const stored = readBulk();
    if (!stored) return;
    let cancelled = false;
    (async () => {
      const results = await Promise.all(
        stored.response.results.map(async (r) => {
          if (!r.bill) return r;
          try {
            return { ...r, bill: await billiardService.getSession(r.session_id) };
          } catch {
            return r; // keep the last known bill
          }
        }),
      );
      if (cancelled) return;
      const next = { ...stored.response, results };
      setBulkResult(next);
      if (!results.some(isUnpaid)) setBulkOpen(false);
    })();
    return () => {
      cancelled = true;
    };
    // run once on mount
  }, []);

  // Someone else took the table while the picker was open: close it (the board reloads itself).
  useEffect(() => {
    if (!tableToStart) return;
    const fresh = tables.find((t) => t.id === tableToStart.id);
    if (!fresh || fresh.status !== 'available') setTableToStart(null);
  }, [tables, tableToStart]);

  const openCreateForm = () => {
    setEditingTable(null);
    setFormOpen(true);
  };

  const openEditForm = (table: BilliardTable) => {
    setEditingTable(table);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingTable(null);
  };

  const handleFormSubmit = async (data: TableCreate) => {
    if (editingTable) {
      return actions.updateTable(editingTable.id, data);
    }

    return actions.createTable(data);
  };

  // Start opens the picker (open play, timed play or a package); it sends only what was chosen.
  const handleStart = (table: BilliardTable) => setTableToStart(table);

  const confirmStart = async (table: BilliardTable, payload?: StartTablePayload): Promise<boolean> => {
    const session = await actions.startTable(table.id, payload);

    if (session) {
      setTableToStart(null);
      navigate(`/billiard/sessions/${session.session_id}`);
      return true;
    }
    refetchLive();
    return false;
  };

  const openDeactivateConfirmation = (table: BilliardTable) => {
    setTableToDeactivate(table);
  };

  const closeDeactivateConfirmation = () => {
    if (deactivatingId !== null) return;
    setTableToDeactivate(null);
  };

  const handleDeactivate = async () => {
    if (!tableToDeactivate) return;

    const result = await actions.deactivateTable(tableToDeactivate.id);

    if (result === true) {
      setTableToDeactivate(null);
    }
  };

  const handleStatusChange = async (
    table: BilliardTable,
    action: 'reserve' | 'maintenance' | 'release',
  ) => {
    const changed = await actions.setTableStatus(table.id, action);
    if (changed) refetchLive();
  };



  // A tick for a session that is no longer running (stopped elsewhere) is dropped.
  const runningSessionIds = new Set(
    tables.filter((tb) => tb.status === 'playing').map((tb) => byTableId.get(tb.id)?.session_id).filter((id): id is number => id != null),
  );
  const ticked = selectedIds.filter((id) => runningSessionIds.has(id));

  const toggleSelect = (sessionId: number) =>
    setSelectedIds((prev) =>
      prev.includes(sessionId)
        ? prev.filter((id) => id !== sessionId)
        : prev.length < BULK_STOP_MAX
          ? [...prev, sessionId]
          : prev,
    );

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds([]);
    setConfirmBulkOpen(false);
  };

  const handleBulkStop = async () => {
    const names: Record<number, string> = {};
    for (const tb of tables) {
      const sid = byTableId.get(tb.id)?.session_id;
      if (sid != null) names[sid] = tb.name;
    }
    const res = await actions.bulkStop(ticked);
    setConfirmBulkOpen(false);
    if (!res) return; // whole call failed: keep the ticks so the cashier can retry
    setBulkNames(names);
    setBulkResult(res);
    setBulkOpen(true);
    exitSelectMode();
    refetchLive();
  };

  const knownStatuses = GROUPS as string[];

  const sections = [
    ...GROUPS.map((status) => ({
      status,
      label: getTableStatusLabel(status),
      items: tables.filter((table) => table.status === status),
    })),
    {
      status: null,
      label: t('badge_status.other', { defaultValue: 'Other' }),
      items: tables.filter((table) => !knownStatuses.includes(table.status)),
    },
  ].filter((section) => section.items.length > 0);

  return (
    <div>
      <PageTitle
        title={t('billiard_tables.billiard_tables_title')}
        subtitle={t('billiard_tables.billiard_tables_description')}
        actions={
          <>
          <FullScreenButton />
            <Button
              label={t('btn.cash_drawer')}
              variant="secondary"
              icon={<IconCashRegister size={16} className="text-gray-500" />}
              iconPosition="left"
              rounded="lg"
              onClick={() => navigate('/billiard/shifts')}
            />

            {pendingBills > 0 && !selectMode && (
              <Button
                label={t('billiard_tables.bulk_stop.bills_to_pay', { count: pendingBills, defaultValue: `Bills to pay (${pendingBills})` })}
                variant="primary"
                rounded="lg"
                onClick={() => setBulkOpen(true)}
              />
            )}

            {selectMode ? (
              <Button
                label={t('btn.cancel')}
                variant="secondary"
                rounded="lg"
                disabled={bulkStopping}
                onClick={exitSelectMode}
              />
            ) : (
              <Button
                label={t('btn.stop_several', { defaultValue: 'Stop several' })}
                variant="secondary"
                icon={<IconPlayerStop size={16} className="text-gray-500" />}
                iconPosition="left"
                rounded="lg"
                disabled={runningSessionIds.size === 0}
                onClick={() => setSelectMode(true)}
              />
            )}

            {canManage && (
              <Button
                label={t('btn.add_table')}
                variant="secondary"
                icon={<IconCirclePlus size={16} className="text-gray-500" />}
                iconPosition="left"
                rounded="lg"
                onClick={openCreateForm}
              />
            )}

            {canManage && (
              <DropdownButton
                label={<IconDots />}
                variant="secondary"
                size="md"
                direction="auto"
                items={[
                  {
                    label: t('btn.bank_inbox'),
                    value: 'bank-inbox',
                    icon: <IconBuildingBank size={16} />,
                  },
                  {
                    label: t('btn.bank_account'),
                    value: 'bank-account',
                    icon: <IconBuildingBank size={16} />,
                  },
                  {
                    label: t('btn.sessions_list', { defaultValue: 'Sessions' }),
                    value: 'sessions',
                    icon: <IconArticle size={16} />,
                  },
                  {
                    label: t('btn.table_report'),
                    value: 'reports',
                    icon: <IconChartBar size={16} />,
                  },
                  {
                    label: t('btn.pricing_rules'),
                    value: 'pricing-rules',
                    icon: <IconTag size={16} />,
                  },
                  {
                    label: t('btn.packages', { defaultValue: 'Packages' }),
                    value: 'packages',
                    icon: <IconPackage size={16} />,
                  },
                  {
                    label: t('btn.billiard_controllers'),
                    value: 'controllers',
                    icon: <IconDeviceDesktopAnalytics size={16} />,
                  },
                ]}
                onSelect={(item) => {
                  switch (item.value) {
                    case 'bank-inbox':
                      navigate('/billiard/bank-inbox');
                      break;
                    case 'sessions':
                      navigate('/billiard/sessions');
                      break;
                    case 'bank-account':
                      navigate('/billiard/bank-account');
                      break;
                    case 'reports':
                      navigate('/billiard/reports');
                      break;
                    case 'pricing-rules':
                      navigate('/billiard/pricing-rules');
                      break;
                    case 'packages':
                      navigate('/billiard/packages');
                      break;
                    case 'controllers':
                      navigate('/billiard/controllers');
                      break;
                  }
                }}
              />
            )}
          </>
        }
      />

      {!reviews.forbidden && (
        <div className="mb-6 empty:hidden">
          <BillingReviewPanel
            items={reviews.items}
            onOpen={(sessionId) => navigate(`/billiard/sessions/${sessionId}`)}
          />
        </div>
      )}

      {liveError && !loading && (
        <p className="mb-4 text-xs text-amber-600 dark:text-amber-400">
          Live data could not be refreshed: {liveError}
        </p>
      )}

      {loading ? (
        <LinearProgress position="absolute" thickness="h-1" duration={3000} />
      ) : error && tables.length === 0 ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center space-y-3">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            label="Retry"
            variant="secondary"
            rounded="lg"
            onClick={actions.fetchTables}
          />
        </div>
      ) : tables.length === 0 ? (
        <EmptyState icon={<IconMoodEmpty size={48} />} message="No tables yet." />
      ) : (
        <div className="space-y-8">
          {sections.map((section) => (
            <section key={section.label} className="space-y-3">
              <h2 className="text-sm font-medium text-gray-700 dark:text-gray-200">
                {section.label}{' '}
                <span className="text-gray-400 font-normal">
                  ({section.items.length})
                </span>
              </h2>

              <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">
                {section.items.map((table) => (
                  <TableCard
                    key={table.id}
                    table={table}
                    live={byTableId.get(table.id)}
                    now={now}
                    starting={startingId === table.id}
                    disabled={startingId !== null || deactivatingId !== null || statusChangingId !== null || bulkStopping}
                    onStart={handleStart}
                    onOpen={(sessionId) =>
                      navigate(`/billiard/sessions/${sessionId}`)
                    }
                    onEdit={canManage ? openEditForm : undefined}
                    onDeactivate={canManage ? openDeactivateConfirmation : undefined}
                    onStatusChange={canManage ? handleStatusChange : undefined}
                    deactivating={deactivatingId === table.id}
                    statusChanging={statusChangingId === table.id}
                    selectMode={selectMode}
                    selected={(() => {
                      const sid = byTableId.get(table.id)?.session_id;
                      return sid != null && ticked.includes(sid);
                    })()}
                    selectDisabled={ticked.length >= BULK_STOP_MAX}
                    onToggleSelect={toggleSelect}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {selectMode && (
        <div className="sticky bottom-4 z-10 mt-6 flex items-center justify-between gap-4 rounded-full border border-gray-200 bg-white px-4 py-3 shadow-lg dark:border-white/10 dark:bg-gray-900">
          <span className="text-sm text-gray-700 dark:text-gray-200">
            {t('billiard_tables.bulk_stop.selected', {
              count: ticked.length,
              max: BULK_STOP_MAX,
              defaultValue: `${ticked.length} selected (max ${BULK_STOP_MAX})`,
            })}
          </span>
          <Button
            label={t('billiard_tables.bulk_stop.stop_selected', {
              count: ticked.length,
              defaultValue: `Stop ${ticked.length} tables`,
            })}
            variant="danger"
            rounded="lg"
            disabled={ticked.length === 0 || bulkStopping}
            onClick={() => setConfirmBulkOpen(true)}
          />
        </div>
      )}

      {canManage && (
        <TableFormModal
          isOpen={formOpen}
          onClose={closeForm}
          table={editingTable}
          loading={creating || updating}
          onSubmit={handleFormSubmit}
        />
      )}

      <StartSessionModal
        isOpen={tableToStart !== null}
        onClose={() => startingId === null && setTableToStart(null)}
        table={tableToStart}
        busy={startingId !== null}
        onConfirm={confirmStart}
      />

      <Modal
        showCloseButton={false}
        size="xsmall"
        isOpen={confirmBulkOpen}
        onClose={() => !bulkStopping && setConfirmBulkOpen(false)}
        content={
          <div className="text-sm px-10 pt-6 pb-10 text-center">
            <IconAlertCircle size={64} className="text-red-500 mb-4 mx-auto" />
            {t('billiard_tables.bulk_stop.confirm', {
              count: ticked.length,
              defaultValue: `Stop ${ticked.length} sessions? All timers end at the same moment and the bills are finalised.`,
            })}
          </div>
        }
        actions={
          <div className="flex gap-4">
            <Button
              label={bulkStopping ? t('btn.stopping') : t('btn.yes_stop_session')}
              variant="danger"
              onClick={handleBulkStop}
              disabled={bulkStopping}
              className="min-w-[150px]"
              rounded="lg"
            />
            <Button
              label={t('btn.cancel')}
              variant="secondary"
              onClick={() => setConfirmBulkOpen(false)}
              disabled={bulkStopping}
              className="min-w-[150px]"
              rounded="lg"
            />
          </div>
        }
      />

      <BulkStopResultModal
        isOpen={bulkOpen}
        onClose={() => {
          setBulkOpen(false);
          if (pendingBills === 0) setBulkResult(null);
        }}
        response={bulkResult}
        tableNames={bulkNames}
        onOpenBill={(sessionId) => navigate(`/billiard/sessions/${sessionId}`)}
      />

      <Modal
        isOpen={canManage && tableToDeactivate !== null}
        onClose={closeDeactivateConfirmation}
        title={t('billiard_tables.modals.deactivate.title', {
          defaultValue: 'Deactivate table?',
        })}
        size="xsmall"
        showCloseButton={false}
        content={
          <div className="text-sm px-10 pt-6 pb-10 text-center">
            <IconAlertCircle size={64} className="text-red-500 mb-4 mx-auto" />
            <p className='text-base font-semibold text-gray-100 dark:'>
              {t('billiard_tables.modals.deactivate.description', {
                table: tableToDeactivate?.name ?? '',
                defaultValue: `Are you sure you want to deactivate "${tableToDeactivate?.name}"?`,
              })}
            </p>

            <p className='text-sm text-gray-300 leading-relaxed dark:'>
              {t('billiard_tables.modals.deactivate.note', {
                defaultValue:
                  'The table will no longer appear in the active table list. Historical sessions and billing records will be preserved.',
              })}
            </p>
          </div>
        }
        actions={
          <div className="flex gap-4">
            <Button
              label={
                deactivatingId !== null
                  ? t('btn.deactivating', { defaultValue: 'Deactivating...' })
                  : t('btn.deactivate', { defaultValue: 'Deactivate' })
              }
              variant="danger"
              rounded="lg"
              disabled={deactivatingId !== null}
              onClick={handleDeactivate}
              icon={
                deactivatingId !== null ? (
                  <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                ) : undefined
              }
              iconPosition="left"
              className='min-w-[150px]'
            />
            <Button
              label={t('btn.cancel')}
              variant="secondary"
              rounded="lg"
              disabled={deactivatingId !== null}
              onClick={closeDeactivateConfirmation}
              className='min-w-[150px]'
            />
          </div>
        }
      />

    </div>
  );
};

export default TablesPage;
