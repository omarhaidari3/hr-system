import { createContext, useContext } from 'react';

export const CallContext = createContext(null);

// Usage: const { directory, online, history, startCall } = useCalls();
export const useCalls = () => useContext(CallContext);

// Ringing older than this without an answer counts as missed in the history.
const STALE_RING_MS = 60_000;

export function isMissedForMe(row, me) {
  if (row.callee_id !== me) return false;
  if (row.status === 'missed' || row.status === 'cancelled' || row.status === 'busy') return true;
  return row.status === 'ringing' && Date.parse(row.created_at) < Date.now() - STALE_RING_MS;
}
