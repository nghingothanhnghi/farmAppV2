// src/hooks/useBilliardLive.ts
import { useEffect, useRef, useState } from 'react';
import {
  isBilliardLive,
  subscribeBilliardLive,
  subscribeBilliardLiveState,
} from '../services/billiardRealtime';
import type { RealtimeMessage } from '../models/interfaces/Billiard';

const GROUP_MS = 200; // one message can stand for several changes: wait, then refetch once

/**
 * Refetch when the server says something changed. `matches` picks the messages you care about;
 * `ready` (first connect and every reconnect) always triggers one refetch to catch up.
 * Returns whether the socket is up, so callers can slow their fallback poll down.
 */
export function useLiveRefetch(
  refetch: () => void,
  matches: (message: RealtimeMessage) => boolean,
  enabled = true,
): boolean {
  const [live, setLive] = useState(isBilliardLive);
  const refetchRef = useRef(refetch);
  const matchesRef = useRef(matches);

  useEffect(() => {
    refetchRef.current = refetch;
    matchesRef.current = matches;
  });

  useEffect(() => {
    if (!enabled) return;
    setLive(isBilliardLive());
    const offState = subscribeBilliardLiveState(setLive);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const offMessages = subscribeBilliardLive((message) => {
      if (message.type !== 'ready' && !matchesRef.current(message)) return;
      clearTimeout(timer);
      timer = setTimeout(() => refetchRef.current(), GROUP_MS);
    });
    return () => {
      clearTimeout(timer);
      offMessages();
      offState();
    };
  }, [enabled]);

  return enabled && live;
}
