import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { CallContext, isMissedForMe } from './callContext';
import { CallEngine } from './engine';
import CallScreen from './CallScreen';

// Wraps the signed-in workspace: receives calls on every page and shows the call screen.
export default function CallProvider({ profile, children }) {
  const me = profile.id;
  const [engine] = useState(() => new CallEngine(me));
  const state = useSyncExternalStore(engine.subscribe, engine.getSnapshot);

  useEffect(() => {
    engine.start();
    return () => engine.stop();
  }, [engine]);

  const seenKey = `hr-calls-seen-${me}`;
  const [seenAt, setSeenAt] = useState(() => Number(localStorage.getItem(seenKey)) || 0);
  const markSeen = useCallback(() => {
    const t = Date.now();
    localStorage.setItem(seenKey, String(t));
    setSeenAt(t);
  }, [seenKey]);

  const missed = useMemo(
    () => state.history.filter((r) => Date.parse(r.created_at) > seenAt && isMissedForMe(r, me)).length,
    [state.history, seenAt, me]
  );

  const value = useMemo(
    () => ({ ...state, me, missed, markSeen, startCall: engine.startCall, busy: !!state.call }),
    [state, me, missed, markSeen, engine]
  );

  return (
    <CallContext.Provider value={value}>
      {children}
      <CallScreen call={state.call} online={state.online} engine={engine} />
    </CallContext.Provider>
  );
}
