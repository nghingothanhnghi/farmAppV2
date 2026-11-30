// src/services/billiardRealtime.ts
// One shared WebSocket for the whole POS: WS /ws/billiard?token=<JWT>.
//
// The server only says WHAT changed (a type and ids), never the data. Listeners refetch and redraw.
// Rules from the backend guide ("Live updates (WebSocket)"):
//  - reconnect with 1 s, 2 s, 4 s ... 30 s backoff;
//  - after every `ready` the listeners must refetch once (messages sent while down are not replayed);
//  - no message (not even `ping`) for ~70 s means a dead socket: close and reconnect;
//  - close code 1008 = bad token / not allowed for that club: stop retrying (polling carries on);
//  - the server pushes only to sockets of the same process, so polling must always stay as the fallback.
import { API_BASE_URL } from '../config/constants';
import type { RealtimeMessage } from '../models/interfaces/Billiard';

type Listener = (message: RealtimeMessage) => void;
type StateListener = (live: boolean) => void;

const WS_BASE = API_BASE_URL.replace(/^http/i, 'ws').replace(/\/+$/, '');
const SILENCE_MS = 70_000;
const MAX_BACKOFF_MS = 30_000;
const IDLE_CLOSE_MS = 1_000; // survive a route change / StrictMode remount without reconnecting

const listeners = new Set<Listener>();
const stateListeners = new Set<StateListener>();

let socket: WebSocket | null = null;
let live = false;
let started = false;
let retry = 0;
let openedWithToken: string | null = null; // token of the live/last socket
let rejectedToken: string | null = null; // token the server closed with 1008 (do not retry with it)
let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
let silenceTimer: ReturnType<typeof setTimeout> | undefined;
let idleTimer: ReturnType<typeof setTimeout> | undefined;

function setLive(next: boolean) {
  if (live === next) return;
  live = next;
  stateListeners.forEach((l) => l(next));
}

function armSilenceTimer() {
  clearTimeout(silenceTimer);
  silenceTimer = setTimeout(() => {
    // The browser may not notice a dead connection: drop it ourselves and start again.
    const dead = socket;
    socket = null;
    dead?.close();
    setLive(false);
    if (started) open();
  }, SILENCE_MS);
}

function scheduleReconnect() {
  clearTimeout(reconnectTimer);
  const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** retry++);
  reconnectTimer = setTimeout(open, delay);
}

function open() {
  if (!started) return;
  const token = localStorage.getItem('token');
  if (!token) {
    scheduleReconnect(); // not signed in yet: try again later, polling covers meanwhile
    return;
  }

  const sock = new WebSocket(`${WS_BASE}/ws/billiard?token=${encodeURIComponent(token)}`);
  socket = sock;
  openedWithToken = token;

  sock.onmessage = (event) => {
    if (socket !== sock) return;
    armSilenceTimer();
    let message: RealtimeMessage;
    try {
      message = JSON.parse(String(event.data)) as RealtimeMessage;
    } catch {
      return;
    }
    if (message.type === 'ping') return;
    if (message.type === 'ready') {
      retry = 0;
      setLive(true);
    }
    listeners.forEach((l) => l(message)); // unknown types reach listeners, which ignore them
  };

  sock.onclose = (event) => {
    if (socket !== sock) return;
    socket = null;
    clearTimeout(silenceTimer);
    setLive(false);
    if (event.code === 1008) {
      rejectedToken = openedWithToken; // do not loop; REST calls handle a bad token
      return;
    }
    if (started) scheduleReconnect();
  };
}

function start() {
  if (!started) {
    started = true;
    retry = 0;
    open();
    return;
  }
  // Already started but dead after a 1008: try again once the user has signed in with a different token.
  const token = localStorage.getItem('token');
  if (!socket && rejectedToken !== null && token && token !== rejectedToken) {
    rejectedToken = null;
    retry = 0;
    open();
  }
}

function stop() {
  started = false;
  clearTimeout(reconnectTimer);
  clearTimeout(silenceTimer);
  const closing = socket;
  socket = null;
  closing?.close();
  setLive(false);
}

/** Receive every message. The socket opens with the first subscriber and closes after the last. */
export function subscribeBilliardLive(listener: Listener): () => void {
  clearTimeout(idleTimer);
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) idleTimer = setTimeout(stop, IDLE_CLOSE_MS);
  };
}

export function subscribeBilliardLiveState(listener: StateListener): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

export const isBilliardLive = () => live;
