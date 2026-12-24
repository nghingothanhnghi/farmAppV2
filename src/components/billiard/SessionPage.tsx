// src/components/billiard/SessionPage.tsx
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { IconClockPlay, IconAlertCircle, IconAlertTriangle, IconArrowLeft, IconClockPlus, IconDiscount2, IconPlus, IconPrinter, IconX } from '@tabler/icons-react';
import BilliardThumbnailImg from '../../assets/images/billiard_table.jpg'
import PageTitle from '../common/PageTitle';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Badge from '../common/Badge';
import InlineNotice from '../common/InlineNotice';
import LinearProgress from '../common/LinearProgress';
import { useAlert } from '../../contexts/alertContext';
import { useSession } from '../../hooks/useSession';
import { useGames } from '../../hooks/useGames';
import { useActiveTables } from '../../hooks/useActiveTables';
import { useNow } from '../../hooks/useNow';
import DiscountModal from './components/DiscountModal';
import ResolveBillingReviewModal from './components/ResolveBillingReviewModal';
import StartStopButtons from './components/StartStopButtons';
import AddItemModal from './components/AddItemModal';
import GamesPanel from './components/GamesPanel';
import BillView from './components/BillView';
import PayModal from './components/PayModal';
import ReceiptPreviewModal from './components/ReceiptPreviewModal';
import TransferWaiting from './components/TransferWaiting';
import PaymentLines from './components/PaymentLines';
import PaymentHistory from './components/PaymentHistory';
import { STRIPE_ENABLED } from '../../config/constants';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import useHasPermission from '../../hooks/useHasPermission';
import { useCurrentShift } from '../../hooks/useShifts';
import { parseUtc } from '../../utils/formatters';
import { formatElapsed, getBillState, getWaitingTransferLine, isAwaitingCard } from '../../utils/billiard';
import { FloatingLabelTextarea } from '../common/Form';

const SessionPage: React.FC = () => {
  const { t } = useTranslation();
  const { sessionId } = useParams();
  const id = Number(sessionId);
  const navigate = useNavigate();
  const { setAlert } = useAlert();

  const { bill, loading, error, busy, confirmIssue, actions } = useSession(id);
  const { bySessionId, refetch: refetchLive } = useActiveTables(30000);

  const state = bill ? getBillState(bill) : null;
  const waitingLine = bill ? getWaitingTransferLine(bill) : null;
  const canVoid = useHasAnyRole(['admin', 'super_admin', 'manager']);
  // Resolve needs `billiard.billing_review.resolve`; other users are told to call a manager (a 403 is handled too).
  const canResolve = useHasPermission('billiard.billing_review.resolve');
  const canAdjustDiscount = !!bill && canVoid && (state === 'active' || state === 'stopped') && !(bill.payments?.length);
  const gamesApi = useGames(id, { enabled: state === 'active' });
  const now = useNow(1000, state === 'active');

  const [addOpen, setAddOpen] = useState(false);
  const [confirmStopOpen, setConfirmStopOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const { current: openShift, checked: shiftChecked } = useCurrentShift(payOpen);

  const backButton = (
    <Button
      label={t("btn.back_to_tables")}
      variant="secondary"
      icon={<IconArrowLeft size={16} />}
      iconPosition="left"
      rounded="lg"
      onClick={() => {
        if (window.history.length > 1) {
          navigate(-1);
        } else {
          navigate('/billiard');
        }
      }}
    />
  );

  if (loading && !bill) {
    return <LinearProgress position="absolute" thickness="h-1" duration={3000} />;
  }

  if (!bill) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center space-y-3">
        <p className="text-sm text-red-700">{error ?? 'Session not found.'}</p>
        <div className="flex justify-center gap-2">
          <Button label="Retry" variant="secondary" rounded="lg" onClick={actions.fetchBill} />
          {backButton}
        </div>
      </div>
    );
  }

  // A controller asked for a package the server could not apply: payment returns 409 until it is resolved.
  const reviewPending = !!bill.needs_billing_review && state !== 'cancelled';
  const live = bySessionId.get(id);
  const elapsed = Math.max(0, Math.floor((now - parseUtc(bill.start_time)) / 1000));
  const remainingSeconds = bill.ends_at
    ? Math.floor((parseUtc(bill.ends_at) - now) / 1000)
    : null;

  const handleAddItem = async (payload: Parameters<typeof actions.addItem>[0]) => {
    const ok = await actions.addItem(payload);
    if (ok) refetchLive();
    return ok;
  };

  const handleStop = async () => {
    const ok = await actions.stop();
    setConfirmStopOpen(false);
    if (ok) {
      refetchLive();
      gamesApi.actions.fetchGames(); // stop auto-completes the active game
    }
  };

  return (
    <div className="space-y-6 mx-auto max-w-3xl">
      <PageTitle
        title={`${bill.table_name ?? `${t('billiard_tables.cards.session_billiard.table')} #${bill.table_id}`} · ${t('billiard_tables.cards.session_billiard.label')} #${bill.session_id}`}
        hideTitle={state === 'active' || state === 'stopped' || state === 'pending' || state === 'paid' || state === 'cancelled'}
        actions={backButton}
      />
      {state === 'active' && (
        <div className="flex flex-col sm:flex-row items-center justify-between flex-wrap bg-white rounded-lg shadow border border-gray-100 dark:border-white/5 bg-gradient-to-b from-white to-zinc-50 dark:from-gray-900 dark:to-gray-800 dark:shadow-[0_2px_6px_rgba(0,0,0,0.5)]">
          <div className="flex flex-col sm:w-2/3 sm:flex-row p-4">
            <img
              src={BilliardThumbnailImg}
              alt="Workspace"
              className="sm:w-1/3 w-full h-48 sm:h-full object-cover rounded-lg"
            />
            <div className='p-6'>
              <h1 className='text-xl font-semibold text-zinc-950 sm:text-xl/8 dark:text-white'>{`${bill.table_name ?? `${t('billiard_tables.cards.session_billiard.table')} #${bill.table_id}`}`}</h1>
              <p className='text-sm text-gray-500 dark:text-gray-400'>{`· ${t('billiard_tables.cards.session_billiard.label')} #${bill.session_id}`}</p>
            </div>
          </div>
          <div className="text-center grid grid-cols-1 space-y-2 p-4">
            <h4 className="
            number-digital 
            min-w-[200px]
            text-4xl 
            font-semibold 
            text-cyan-950 dark:text-cyan-100
            [text-shadow:0_0_5px_#22d3ee,0_0_10px_#22d3ee,0_0_20px_#22d3ee,0_0_40px_#22d3ee]
            dark:[text-shadow:0_0_5px_#22d3ee,0_0_10px_#22d3ee,0_0_20px_#22d3ee,0_0_40px_#22d3ee]
          ">
              {formatElapsed(elapsed)}
            </h4>
            <p className='text-[0.625rem] flex align-middle gap-2 justify-center text-gray-500 dark:text-gray-400'>
              <IconClockPlay size={12} />
              {t("billiard_tables.cards.elapsed_time")}
            </p>
            {remainingSeconds !== null && (
              <div>
                <Badge
                  label={`${remainingSeconds < 0 ? t("billiard_tables.cards.overtime") : t("billiard_tables.cards.remaining")} ${formatElapsed(Math.abs(remainingSeconds))}`}
                  variant={
                    remainingSeconds < 0
                      ? 'danger'
                      : remainingSeconds <= 300
                        ? 'warning'
                        : 'info'
                  }
                  size="xsmall"
                  className='text-center'
                /></div>
            )}
          </div>
          <div
            className={`grid w-full grid-cols-2 gap-2 p-2 px-4 py-2
              rounded-lg
              border border-gray-300 bg-gray-100
              shadow-[0_3px_0_0_rgba(0,0,0,0.08),0_5px_12px_rgba(0,0,0,0.08),inset_0_1px_2px_rgba(255,255,255,0.9)]
            dark:border-gray-600 dark:bg-gray-800
              dark:shadow-[0_3px_0_0_rgba(0,0,0,0.25),0_5px_12px_rgba(0,0,0,0.2),inset_0_1px_2px_rgba(255,255,255,0.05)]
              ${canVoid ? 'sm:grid-cols-5' : 'sm:grid-cols-2'
              }`}>
            {canVoid && (
              <>
                <Button label="+30 min" variant="secondary" rounded="lg" disabled={busy} size="sm"
                  icon={<IconClockPlus size={16} />} iconPosition="left"
                  onClick={() => actions.extend(30)} />
                <Button label={t('btn.discount_session')} variant="secondary" rounded="lg" disabled={busy || !canAdjustDiscount} size="sm"
                  icon={<IconDiscount2 size={16} />} iconPosition="left"
                  onClick={() => setDiscountOpen(true)} />
                <Button label={t('btn.cancel_session')} variant="secondary" rounded="lg" disabled={busy} size="sm"
                  icon={<IconX size={16} />} iconPosition="left"
                  onClick={() => setCancelOpen(true)} />
              </>
            )}
            <Button
              label={t("btn.add_items_billard")}
              variant="secondary"
              icon={<IconPlus size={16} />}
              iconPosition="left"
              rounded="lg"
              disabled={busy}
              size="sm"
              onClick={() => setAddOpen(true)}
            />
            <StartStopButtons
              status="playing"
              size="sm"
              busy={busy}
              onStop={() => setConfirmStopOpen(true)}
            />
          </div>
        </div>
      )}

      {state === 'active' && (
        <GamesPanel
          games={gamesApi.games}
          activeGame={gamesApi.activeGame}
          busy={gamesApi.busy}
          onStart={gamesApi.actions.start}
          onScore={gamesApi.actions.score}
          onReset={gamesApi.actions.reset}
          onFinish={gamesApi.actions.finish}
          onNewGame={gamesApi.actions.newGame}
        />
      )}

      {reviewPending && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <IconAlertTriangle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">{t('billiard_tables.review.title', { defaultValue: 'Needs billing review' })}</p>
                <p className="text-xs">
                  {bill.billing_review_reason ??
                    t('billiard_tables.review.default_reason', { defaultValue: 'The requested package could not be applied.' })}
                  {bill.requested_package_id != null ? ` · requested package #${bill.requested_package_id}` : ''}
                </p>
                <p className="mt-1 text-xs">
                  {canResolve
                    ? t('billiard_tables.review.payment_blocked', { defaultValue: 'Payment is blocked until this is resolved.' })
                    : t('billiard_tables.review.call_manager', { defaultValue: 'Payment is blocked. Please call a manager to resolve this.' })}
                </p>
              </div>
            </div>
            {canResolve && (
              <Button
                label={t('billiard_tables.review.resolve', { defaultValue: 'Resolve' })}
                variant="secondary"
                rounded="lg"
                disabled={busy}
                onClick={() => setResolveOpen(true)}
              />
            )}
          </div>
        </div>
      )}

      <BillView
        bill={bill}
        overrides={
          state === 'active' && live
            ? {
              total_table_fee: live.current_table_fee,
              total_product_fee: live.current_product_fee,
              grand_total: live.current_total,
            }
            : undefined
        }
      />
      {/* receipt (paid) or the history of lines (part paid, voided, cancelled) */}
      <PaymentLines bill={bill} canVoid={canVoid} busy={busy} onVoid={actions.voidLine} />
      <PaymentHistory bill={bill} />
      {/*  "stopped" = awaiting payment → print the bill for the customer to acknowledge */}
      {state === 'stopped' && (
        <div className="flex justify-end gap-2">
          <Button label={t("btn.print_preview_bill")} variant="secondary" rounded="lg"
            icon={<IconPrinter size={16} />} iconPosition="left"
            onClick={() => setPrintOpen(true)} />
          {canAdjustDiscount && (
            <Button label={t("btn.discount_session")} variant="secondary" rounded="lg" disabled={busy}
              icon={<IconDiscount2 size={16} />} iconPosition="left"
              onClick={() => setDiscountOpen(true)} />
          )}
          {!reviewPending && (
            <Button label={t("btn.pay")} rounded="lg" disabled={busy} onClick={() => setPayOpen(true)} className='min-w-[150px]' />
          )}
        </div>
      )}
      {/* pending + waiting transfer line -> screen 2 (polled by useSession) */}
      {state === 'pending' && waitingLine && (
        <>
          <TransferWaiting
            line={waitingLine}
            currency={bill.currency}
            busy={busy}
            amountPaid={bill.amount_paid}
            confirmIssue={confirmIssue}
            canManage={canVoid}
            onReceived={async (lineId, note) => {
              const res = await actions.confirmLine(lineId, note);
              if (res && getBillState(res) === 'paid') setAlert({ type: 'success', message: 'Payment recorded.' });
            }}
            onCancel={(lineId, reason) => actions.cancelLine(lineId, reason)}
          />
          <div className="flex justify-end">
            <Button label={t("btn.print_preview_bill")} variant="secondary" rounded="lg"
              icon={<IconPrinter size={16} />} iconPosition="left"
              onClick={() => setPrintOpen(true)} />
          </div>
        </>
      )}
      {/* pending, nothing waiting: card payment awaiting confirmation, or part paid -> pay the rest */}
      {state === 'pending' && !waitingLine && (
        <div className="flex justify-end gap-2">
          <Button label={t("btn.print_preview_bill")} variant="secondary" rounded="lg"
            icon={<IconPrinter size={16} />} iconPosition="left"
            onClick={() => setPrintOpen(true)} />
          {isAwaitingCard(bill) ? (
            <Button label={busy ? 'Confirming...' : 'Confirm payment'} rounded="lg"
              disabled={busy}
              onClick={async () => {
                const res = await actions.confirmPay();
                if (res) setAlert({ type: 'success', message: 'Payment recorded.' });
              }} />
          ) : (
            !reviewPending && (
              <Button label={t("btn.pay")} rounded="lg" disabled={busy} onClick={() => setPayOpen(true)} />
            )
          )}
        </div>
      )}
      {/* "paid" → print the receipt */}
      {state === 'paid' && (
        <div className="flex justify-end gap-2">
          <Button label={t("btn.print_receipt")} variant="secondary" rounded="lg"
            icon={<IconPrinter size={16} />} iconPosition="left"
            onClick={() => setPrintOpen(true)} />
          <Button label={t("btn.back_to_tables")} variant="secondary" rounded="lg" onClick={() => navigate('/billiard')} />
        </div>
      )}
      {state === 'cancelled' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <p className="font-medium">This session was cancelled. No payment can be taken.</p>
          {bill.cancel_reason && <p className="mt-1">Reason: {bill.cancel_reason}</p>}
        </div>
      )}

      <AddItemModal isOpen={addOpen} onClose={() => setAddOpen(false)} busy={busy} onSubmit={handleAddItem} />

      <Modal
        showCloseButton={false}
        size="xsmall"
        isOpen={confirmStopOpen}
        onClose={() => !busy && setConfirmStopOpen(false)}
        content={
          <div className="text-sm leading-6 px-10 pt-6 pb-10 text-center">
            <IconAlertCircle size={64} className="text-red-500 mb-4 mx-auto" />
            {t("billiard_tables.modals.confirm.stop_session.message")}
          </div>
        }
        actions={
          <div className="flex gap-4">
            <Button
              label={busy ? t('btn.stopping') : t('btn.yes_stop_session')}
              variant="danger"
              onClick={handleStop}
              disabled={busy}
              className="min-w-[150px]"
              rounded="lg"
            />
            <Button
              label={t("btn.cancel")}
              variant="secondary"
              onClick={() => setConfirmStopOpen(false)}
              disabled={busy}
              className="min-w-[150px]"
              rounded="lg"
            />
          </div>
        }
      />

      <Modal
        showCloseButton={false}
        size="xsmall"
        isOpen={cancelOpen}
        onClose={() => !busy && setCancelOpen(false)}
        title={t("billiard_tables.modals.cancel_active_session.title")}
        content={<div className="space-y-3 px-6 py-5 text-sm">
          <InlineNotice variant="warning">
           {t("billiard_tables.modals.cancel_active_session.description")}
          </InlineNotice>
          <FloatingLabelTextarea
            id="cancel-reason"
            label={t("input.note_cancel_active_session.label")}
            placeholder={t("input.note_cancel_active_session.placeholder")}
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            rows={3}
            alwaysFloat
            disabled={busy}
            className="w-full"
          />
        </div>}
        actions={<div className="flex gap-3">
          <Button label={busy ? 'Cancelling...' : t("btn.cancel_session")} variant="danger" rounded="lg" disabled={busy || cancelReason.trim().length < 3}
            onClick={async () => { const result = await actions.cancel(cancelReason.trim()); if (result) setCancelOpen(false); }} />
          <Button label={t("btn.keep_session")} variant="secondary" rounded="lg" disabled={busy} onClick={() => setCancelOpen(false)} />
        </div>}
      />

      <DiscountModal
        isOpen={discountOpen}
        onClose={() => setDiscountOpen(false)}
        busy={busy}
        onSubmit={actions.setDiscount}
        initialDiscount={{
          discount: bill.discount,
          discount_percent: bill.discount_percent,
          discount_reason: bill.discount_reason,
        }}
      />

      <ResolveBillingReviewModal
        isOpen={resolveOpen && canResolve}
        onClose={() => setResolveOpen(false)}
        bill={bill}
        busy={busy}
        onSubmit={async (payload) => {
          const res = await actions.resolveReview(payload);
          if (res) refetchLive();
          return res;
        }}
      />

      <PayModal
        isOpen={payOpen && !reviewPending}
        onClose={() => setPayOpen(false)}
        bill={bill}
        busy={busy}
        onPay={actions.pay}
        onConfirm={actions.confirmPay}
        noShiftOpen={shiftChecked && !openShift}
        onOpenShift={() => navigate('/billiard/shifts')}
        stripeEnabled={STRIPE_ENABLED}
        onSettled={() => setAlert({ type: 'success', message: 'Payment recorded.' })}
      // StripeCheckout={YourExistingStripeComponent}  // see notes
      />

      <ReceiptPreviewModal
        isOpen={printOpen}
        onClose={() => setPrintOpen(false)}
        bill={bill}
      />

    </div>
  );
};

export default SessionPage;
