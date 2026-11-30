// src/components/billiard/hooks/useSession.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { billiardService } from '../services/billiard_service';
import { useAlert } from '../contexts/alertContext';
import { billiardErrorMessage, getStatus, getWaitingTransferLine } from '../utils/billiard';
import { useLiveRefetch } from './useBilliardLive';
import type {
  AddItemPayload,
  BillResponse,
  BillingReviewRequest,
  PayPayload,
  PayResponse,
  SessionDiscountPayload,
} from '../models/interfaces/Billiard';

const POLL_MS = 4000;

export function useSession(sessionId: number) {
  const { setAlert } = useAlert();
  const [bill, setBill] = useState<BillResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Why the last manual "Received" was refused: a club rule, not a bug (422 note required / 403 manager only).
  const [confirmIssue, setConfirmIssue] = useState<'note_required' | 'manager_only' | null>(null);
  const inflight = useRef(false);

  const fetchBill = useCallback(async () => {
    if (!Number.isFinite(sessionId)) {
      setError('Invalid session.');
      setLoading(false);
      return;
    }
    try {
      setBill(await billiardService.getSession(sessionId));
      setError(null);
    } catch (err) {
      setError(billiardErrorMessage(err, 'Failed to load session'));
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    setLoading(true);
    fetchBill();
  }, [fetchBill]);

  // Someone else (or the table controller) changed this session: reload the bill. Skipped while one
  // of our own calls is running, because its response is already the newest truth.
  useLiveRefetch(
    () => {
      if (!inflight.current) fetchBill();
    },
    (m) => m.type === 'session.changed' && m.session_id === sessionId,
    Number.isFinite(sessionId),
  );

  // A transfer can be confirmed by the bank feed at any moment: while a transfer line is
  // waiting, refresh the bill every few seconds (visible tab only, never during a mutation).
  const waiting = bill ? getWaitingTransferLine(bill) !== null : false;
  useEffect(() => {
    if (!waiting || !Number.isFinite(sessionId)) return;
    let stopped = false;
    const timer = setInterval(async () => {
      if (stopped || inflight.current || document.visibilityState !== 'visible') return;
      try {
        const fresh = await billiardService.getSession(sessionId);
        if (!stopped && !inflight.current) setBill(fresh);
      } catch (err) {
        if (getStatus(err) === 401 || getStatus(err) === 404) stopped = true; // stop on auth / gone
      }
    }, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [waiting, sessionId]);

  // One in-flight mutation at a time: prevents double start/stop/pay.
  async function run<T>(fn: () => Promise<T>, okMessage?: string): Promise<T | null> {
    if (inflight.current) return null;
    inflight.current = true;
    setBusy(true);
    try {
      const result = await fn();
      if (okMessage) setAlert({ type: 'success', message: okMessage });
      return result;
    } catch (err) {
      setAlert({ type: 'error', message: billiardErrorMessage(err) });
      // 409 = state changed (already stopped / paid / payment in progress) -> resync
      if (getStatus(err) === 409) fetchBill();
      return null;
    } finally {
      inflight.current = false;
      setBusy(false);
    }
  }

  const addItem = async (payload: AddItemPayload): Promise<boolean> =>
    (await run(async () => {
      await billiardService.addItem(sessionId, payload);
      await fetchBill();
      return true;
    }, 'Item added.')) === true;

  const stop = async (): Promise<boolean> =>
    (await run(async () => {
      setBill(await billiardService.stopSession(sessionId));
      return true;
    }, 'Session stopped.')) === true;

  const cancel = (reason: string): Promise<BillResponse | null> =>
    run(async () => {
      const res = await billiardService.cancelSession(sessionId, { reason });
      setBill(res);
      return res;
    }, 'Session cancelled.');

  const setDiscount = async (payload: SessionDiscountPayload): Promise<BillResponse | null> => {
    const result = await run(async () => {
      const res = await billiardService.setDiscount(sessionId, payload);
      setBill(res);
      return res;
    });

    if (result) {
      const requestedDiscount = (payload.amount ?? 0) > 0 || (payload.percent ?? 0) > 0;
      const appliedAmount = Number(result.discount ?? 0);
      if (requestedDiscount && appliedAmount === 0) {
        setAlert({
          type: 'info',
          message: 'Discount saved. It will apply when the session has a table fee or items.',
        });
      } else if (payload.amount === 0) {
        setAlert({ type: 'success', message: 'Discount removed.' });
      } else {
        setAlert({ type: 'success', message: 'Discount updated.' });
      }
    }
    return result;
  };

  // Needs `billiard.billing_review.resolve`: a 403 is shown as "Only a manager can do this." The call is
  // all-or-nothing, so after a 500 the review is still pending and a retry is safe. Redraw from the bill.
  const resolveReview = (payload: BillingReviewRequest): Promise<BillResponse | null> =>
    run(async () => {
      const res = await billiardService.resolveBillingReview(sessionId, payload);
      setBill(res);
      return res;
    }, 'Billing review resolved.');

  const extend = (minutes: number): Promise<BillResponse | null> =>
    run(async () => {
      const res = await billiardService.extendSession(sessionId, minutes);
      setBill(res);
      return res;
    }, 'Session extended.');

  const pay = (payload: PayPayload): Promise<PayResponse | null> =>
    run(async () => {
      const res = await billiardService.paySession(sessionId, payload);
      setBill(res);
      return res;
    });

  const confirmPay = (): Promise<BillResponse | null> =>
    run(async () => {
      const res = await billiardService.confirmPayment(sessionId);
      setBill(res);
      return res;
    });

  // "Received" / "Cancel" on a waiting transfer line. The response is the whole bill: redraw from it.
  // Always pass the note when the cashier typed one: the club may require it (422 without).
  const confirmLine = (lineId: number, note?: string): Promise<BillResponse | null> =>
    run(async () => {
      try {
        const res = await billiardService.confirmLine(sessionId, lineId, note);
        setConfirmIssue(null);
        setBill(res);
        return res;
      } catch (err) {
        const status = getStatus(err);
        setConfirmIssue(status === 422 ? 'note_required' : status === 403 ? 'manager_only' : null);
        throw err;
      }
    });

  const cancelLine = (lineId: number, reason?: string): Promise<BillResponse | null> =>
    run(async () => {
      const res = await billiardService.cancelLine(sessionId, lineId, reason);
      setBill(res);
      return res;
    }, 'Transfer cancelled.');

  // Manager only: the server answers 403 for anyone else (shown as "Only a manager can do this.").
  const voidLine = (lineId: number, reason: string): Promise<BillResponse | null> =>
    run(async () => {
      const res = await billiardService.voidLine(sessionId, lineId, reason);
      setBill(res);
      return res;
    }, 'Payment voided.');

  return {
    bill,
    loading,
    error,
    busy,
    confirmIssue,
    actions: { fetchBill, addItem, stop, cancel, setDiscount, resolveReview, extend, pay, confirmPay, confirmLine, cancelLine, voidLine },
  };
}
