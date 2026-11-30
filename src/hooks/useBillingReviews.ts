// src/hooks/useBillingReviews.ts
import { useCallback, useEffect, useState } from 'react';
import { billiardService } from '../services/billiard_service';
import { billiardErrorMessage, getStatus } from '../utils/billiard';
import { useLiveRefetch } from './useBilliardLive';
import type { BillingReviewItem } from '../models/interfaces/Billiard';

const POLL_MS = 12_000; // guide: refetch every 10 to 15 s while the screen is open (the fallback)

/**
 * Sessions that still need a billing decision (GET /sessions/billing-review).
 * Needs `billiard.billing_review.view`: pass `enabled` from the permission check, and on the
 * first 403 the hook stops and reports `forbidden` so the UI can hide the list for good.
 * The board badge (`needs_billing_review` on GET /tables/active) works for everyone regardless.
 */
export function useBillingReviews(enabled = true) {
  const [items, setItems] = useState<BillingReviewItem[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  const active = enabled && !forbidden;

  const refetch = useCallback(async () => {
    try {
      setItems(await billiardService.getBillingReviews());
      setError(null);
    } catch (err) {
      if (getStatus(err) === 403) {
        setForbidden(true);
        setItems([]);
      } else {
        setError(billiardErrorMessage(err, 'Failed to load billing reviews'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const live = useLiveRefetch(refetch, (m) => m.type === 'session.changed', active);

  useEffect(() => {
    if (!active) return;
    refetch();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refetch();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [active, refetch]);

  return { items, count: items.length, loading, error, forbidden, live, refetch };
}
