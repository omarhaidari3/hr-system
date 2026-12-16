import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { CallContext, isMissedForMe } from './callContext';
import { CallEngine } from './engine';
import { MeetingEngine } from './meetingEngine';
import { loadRelay } from './media';
import CallScreen from './CallScreen';
import MeetingScreen from './MeetingScreen';

// Wraps the signed-in workspace: receives calls and meeting reminders on every
// page, and shows the call and meeting screens.
export default function CallProvider({ profile, children }) {
  const me = profile.id;
  const [{ calls, meetings }] = useState(() => {
    const c = new CallEngine(me);
    const m = new MeetingEngine(me, profile.name);
    // One call or meeting at a time.
    c.isBusyElsewhere = () => !!m.state.room && m.state.room.phase !== 'ended';
    m.isBusyElsewhere = () => !!c.state.call && c.state.call.phase !== 'ended';
    return { calls: c, meetings: m };
  });
  const callState = useSyncExternalStore(calls.subscribe, calls.getSnapshot);
  const meetingState = useSyncExternalStore(meetings.subscribe, meetings.getSnapshot);

  useEffect(() => {
    loadRelay();
    const relayTimer = setInterval(loadRelay, 3600 * 1000);
    calls.start();
    meetings.start();
    return () => {
      clearInterval(relayTimer);
      calls.stop();
      meetings.stop();
    };
  }, [calls, meetings]);

  const seenKey = `hr-calls-seen-${me}`;
  const [seenAt, setSeenAt] = useState(() => Number(localStorage.getItem(seenKey)) || 0);
  const markSeen = useCallback(() => {
    const at = Date.now();
    localStorage.setItem(seenKey, String(at));
    setSeenAt(at);
  }, [seenKey]);

  const missed = useMemo(
    () => callState.history.filter((r) => Date.parse(r.created_at) > seenAt && isMissedForMe(r, me)).length,
    [callState.history, seenAt, me]
  );
  const people = useMemo(() => new Map(callState.directory.map((p) => [p.id, p])), [callState.directory]);
  const myResponse = useCallback((m) => meetings.myResponse(m), [meetings]);

  const inCall = !!callState.call && callState.call.phase !== 'ended';
  const inRoom = !!meetingState.room && meetingState.room.phase !== 'ended';

  const value = useMemo(
    () => ({
      ...callState,
      me,
      people,
      missed,
      markSeen,
      startCall: calls.startCall,
      busy: inCall || inRoom,
      meetings: meetingState.meetings,
      pendingInvites: meetingState.pendingInvites,
      inRoom,
      myResponse,
      joinMeeting: meetings.join,
      scheduleMeeting: meetings.schedule,
      startMeetingNow: meetings.startNow,
      respondToMeeting: meetings.respond,
      cancelMeeting: meetings.cancel
    }),
    [callState, me, people, missed, markSeen, calls, inCall, inRoom, meetingState.meetings, meetingState.pendingInvites, myResponse, meetings]
  );

  return (
    <CallContext.Provider value={value}>
      {children}
      <CallScreen call={callState.call} online={callState.online} engine={calls} />
      <MeetingScreen room={meetingState.room} alerts={meetingState.alerts} engine={meetings} people={people} me={me} myName={profile.name} hidden={inCall} />
    </CallContext.Provider>
  );
}
