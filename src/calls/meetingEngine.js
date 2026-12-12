import { supabase } from '../lib/supabase';
import { startTone, stopTone } from './tones';
import { addVideoSlot, getMedia, getScreen, iceServers, mediaError, openVideoSlot, videoSender } from './media';
import { t } from '../i18n';

// Group meetings, still free: every person connects straight to every other
// person ("mesh"). That works well for small groups; above about 6 people the
// upload gets too heavy, so meetings are capped.
export const MAX_PEOPLE = 6;
const ALERT_BEFORE_MS = 60_000; // pop up 1 minute before the start
const ALERT_AFTER_MS = 10 * 60_000; // ... until 10 minutes after
const JOIN_EARLY_MS = 10 * 60_000; // "Join" shows 10 minutes early

export const meetingIsOpen = (m, now = Date.now()) =>
  !m.cancelled && now >= Date.parse(m.starts_at) - JOIN_EARLY_MS && now <= Date.parse(m.ends_at);

const DISMISSED_KEY = 'hr-meeting-alerts-dismissed';

export class MeetingEngine {
  constructor(me, myName) {
    this.me = me;
    this.myName = myName;
    this.state = { meetings: [], room: null, alerts: [], pendingInvites: 0 };
    this.listeners = new Set();
    this.generation = 0;
    this.channels = [];
    this.tick = null;
    this.alerted = new Set();
    this.dismissed = new Set(JSON.parse(sessionStorage.getItem(DISMISSED_KEY) || '[]'));
    // room internals
    this.chan = null;
    this.key = null;
    this.local = null;
    this.screenTrack = null;
    this.pcs = new Map();
    this.iceQueues = new Map();
    this.closeTimer = null;
    this.isBusyElsewhere = () => false; // set by the provider (e.g. on a call)
  }

  subscribe = (fn) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = () => this.state;

  set(patch) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  setRoom(patch) {
    if (this.state.room) this.set({ room: { ...this.state.room, ...patch } });
  }

  setPeer(key, patch) {
    const room = this.state.room;
    if (!room) return;
    this.set({ room: { ...room, peers: { ...room.peers, [key]: { ...(room.peers[key] ?? {}), ...patch } } } });
  }

  // ---- meeting list ----
  start() {
    const generation = ++this.generation;
    this.loadMeetings();
    const ch = supabase
      .channel(`meetings-${this.me}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meetings' }, () => generation === this.generation && this.loadMeetings())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meeting_invites' }, () => generation === this.generation && this.loadMeetings())
      .subscribe();
    this.channels = [ch];
    this.tick = setInterval(() => this.checkAlerts(), 15_000);
  }

  stop() {
    this.generation++;
    this.leave(null);
    clearInterval(this.tick);
    clearTimeout(this.closeTimer);
    this.channels.forEach((c) => supabase.removeChannel(c));
    this.channels = [];
  }

  loadMeetings() {
    const since = new Date(Date.now() - 45 * 86400_000).toISOString();
    supabase
      .from('meetings')
      .select('*, meeting_invites(employee_id, response)')
      .gte('ends_at', since)
      .order('starts_at')
      .limit(400)
      .then(({ data }) => {
        if (!data) return;
        this.set({ meetings: data });
        this.checkAlerts();
      });
  }

  myResponse(m) {
    if (m.organizer_id === this.me) return 'organizer';
    return m.meeting_invites?.find((i) => i.employee_id === this.me)?.response ?? 'pending';
  }

  checkAlerts() {
    const now = Date.now();
    const alerts = this.state.meetings.filter((m) => {
      if (m.cancelled || this.dismissed.has(m.id) || this.state.room?.meetingId === m.id) return false;
      if (this.myResponse(m) === 'declined') return false;
      if (m.instant && m.organizer_id === this.me) return false;
      const start = Date.parse(m.starts_at);
      return now >= start - ALERT_BEFORE_MS && now <= Math.min(Date.parse(m.ends_at), start + ALERT_AFTER_MS);
    });
    const fresh = alerts.filter((m) => !this.alerted.has(m.id));
    fresh.forEach((m) => this.alerted.add(m.id));
    if (fresh.length && !this.state.room && !this.isBusyElsewhere()) {
      startTone('incoming');
      setTimeout(stopTone, 6000);
    }
    const same = alerts.length === this.state.alerts.length && alerts.every((m, i) => m.id === this.state.alerts[i]?.id);
    if (!same) this.set({ alerts });
    const pendingInvites = this.state.meetings.filter((m) => !m.cancelled && Date.parse(m.ends_at) > now && this.myResponse(m) === 'pending').length;
    if (pendingInvites !== this.state.pendingInvites) this.set({ pendingInvites });
  }

  dismissAlert = (id) => {
    this.dismissed.add(id);
    sessionStorage.setItem(DISMISSED_KEY, JSON.stringify([...this.dismissed]));
    stopTone();
    this.checkAlerts();
  };

  // ---- organizing ----
  schedule = async ({ title, notes = '', startsAt, endsAt, invitees, instant = false }) => {
    const { data: meeting, error } = await supabase
      .from('meetings')
      .insert({ title: title.trim(), notes: notes.trim() || null, organizer_id: this.me, starts_at: startsAt, ends_at: endsAt, instant })
      .select()
      .single();
    if (error || !meeting) throw new Error("Couldn't save the meeting. Check your internet connection and try again.");
    if (invitees.length) {
      const { error: inviteError } = await supabase.from('meeting_invites').insert(invitees.map((employee_id) => ({ meeting_id: meeting.id, employee_id })));
      if (inviteError) {
        await supabase.from('meetings').delete().eq('id', meeting.id);
        throw new Error("Couldn't invite those people. Try again.");
      }
    }
    this.loadMeetings();
    return meeting;
  };

  startNow = async ({ title, invitees, video }) => {
    const now = Date.now();
    const meeting = await this.schedule({ title, invitees, startsAt: new Date(now).toISOString(), endsAt: new Date(now + 60 * 60_000).toISOString(), instant: true });
    this.dismissed.add(meeting.id);
    return this.join(meeting, { video });
  };

  respond = async (meetingId, response) => {
    const { error } = await supabase.from('meeting_invites').update({ response }).eq('meeting_id', meetingId).eq('employee_id', this.me);
    if (error) throw new Error("Couldn't save your answer. Try again.");
    this.loadMeetings();
  };

  cancel = async (meetingId) => {
    const { error } = await supabase.from('meetings').update({ cancelled: true }).eq('id', meetingId);
    if (error) throw new Error("Couldn't cancel the meeting. Try again.");
    this.loadMeetings();
  };

  // ---- the meeting room ----
  join = async (meeting, { video = true } = {}) => {
    if (this.state.room || this.isBusyElsewhere()) return;
    clearTimeout(this.closeTimer);
    stopTone();
    this.dismissed.add(meeting.id);
    // Joining counts as accepting the invitation.
    if (this.myResponse(meeting) === 'pending') this.respond(meeting.id, 'accepted').catch(() => {});
    this.set({
      alerts: this.state.alerts.filter((m) => m.id !== meeting.id),
      room: { meetingId: meeting.id, title: meeting.title, phase: 'joining', peers: {}, muted: false, cameraOff: !video, hasCamera: false, sharing: false, minimized: false }
    });

    let stream;
    try {
      stream = await getMedia(video ? 'video' : 'audio');
    } catch (err) {
      if (video) {
        try {
          stream = await getMedia('audio'); // no camera: join with voice only
        } catch {
          return this.leave(mediaError(err, 'video'));
        }
      } else return this.leave(mediaError(err, 'audio'));
    }
    if (this.state.room?.meetingId !== meeting.id) return stream.getTracks().forEach((track) => track.stop());
    this.local = stream;
    const hasCamera = stream.getVideoTracks().length > 0;
    this.setRoom({ localStream: stream, hasCamera, cameraOff: !hasCamera });

    this.key = `${this.me}:${Math.random().toString(36).slice(2, 10)}`;
    const ch = supabase.channel(`meeting:${meeting.id}`, { config: { private: true, broadcast: { self: false }, presence: { key: this.key } } });
    ch.on('broadcast', { event: 'signal' }, ({ payload }) => this.onSignal(payload));
    ch.on('presence', { event: 'sync' }, () => this.onPresence());
    this.chan = ch;
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        if (this.state.room?.phase !== 'joining') return;
        this.setRoom({ phase: 'live', startedAt: Date.now() });
        this.track();
      } else if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && this.state.room?.phase === 'joining') {
        this.leave("Couldn't join the meeting. Check your internet connection and try again.");
      }
    });
  };

  meta() {
    const r = this.state.room;
    return { employee_id: this.me, name: this.myName, muted: !!r?.muted, cameraOff: !!r?.cameraOff, hasCamera: !!r?.hasCamera, sharing: !!r?.sharing, joinedAt: this.joinedAt ?? (this.joinedAt = Date.now()) };
  }

  track() {
    this.chan?.track(this.meta());
  }

  onPresence() {
    const room = this.state.room;
    if (!room || !this.chan) return;
    const presence = this.chan.presenceState();
    const keys = Object.keys(presence).filter((k) => k !== this.key);

    // Too many people: the most recent arrival leaves.
    if (keys.length >= MAX_PEOPLE) {
      const mine = this.joinedAt ?? Infinity;
      const earlier = keys.filter((k) => (presence[k]?.[0]?.joinedAt ?? 0) < mine).length;
      if (earlier >= MAX_PEOPLE) return this.leave(t("This meeting is full ({v0} people). Try again when someone leaves.", { v0: MAX_PEOPLE }));
    }

    const peers = {};
    for (const k of keys) {
      const meta = presence[k]?.[0] ?? {};
      peers[k] = { ...(room.peers[k] ?? {}), ...meta, key: k };
    }
    this.set({ room: { ...room, peers } });

    for (const k of Object.keys(room.peers)) if (!keys.includes(k)) this.closePeer(k);
    // The person with the "smaller" key starts each connection, so two people never both do.
    for (const k of keys) if (!this.pcs.has(k) && this.key < k) this.connect(k, true);
  }

  connect(peerKey, offerer) {
    const pc = new RTCPeerConnection({ iceServers: iceServers() });
    this.pcs.set(peerKey, pc);
    this.local.getTracks().forEach((track) => pc.addTrack(track, this.local));
    if (offerer) addVideoSlot(pc, this.local);
    pc.onicecandidate = (e) => e.candidate && this.send(peerKey, 'ice', { candidate: e.candidate.toJSON() });
    pc.ontrack = (e) => this.setPeer(peerKey, { stream: e.streams[0] ?? new MediaStream([e.track]) });
    pc.onconnectionstatechange = () => {
      if (this.pcs.get(peerKey) !== pc) return;
      this.setPeer(peerKey, { status: pc.connectionState });
      if (pc.connectionState === 'failed') {
        this.closePeer(peerKey, true);
        // try once more after a moment
        if (this.key < peerKey) setTimeout(() => this.state.room?.peers[peerKey] && !this.pcs.has(peerKey) && this.connect(peerKey, true), 2000);
      }
    };
    if (offerer) {
      (async () => {
        try {
          if (this.screenTrack) await videoSender(pc)?.replaceTrack(this.screenTrack);
          await pc.setLocalDescription(await pc.createOffer());
          this.send(peerKey, 'offer', { sdp: pc.localDescription.toJSON() });
        } catch (err) {
          console.warn('Meeting offer problem', err);
        }
      })();
    }
    return pc;
  }

  send(to, type, data = {}) {
    this.chan?.send({ type: 'broadcast', event: 'signal', payload: { type, from: this.key, to, ...data } });
  }

  async onSignal(msg) {
    if (!msg || msg.to !== this.key || !this.state.room || !this.local) return;
    const from = msg.from;
    try {
      if (msg.type === 'offer') {
        const pc = this.pcs.get(from) ?? this.connect(from, false);
        await pc.setRemoteDescription(msg.sdp);
        openVideoSlot(pc);
        if (this.screenTrack) await videoSender(pc)?.replaceTrack(this.screenTrack);
        await this.flushIce(from);
        await pc.setLocalDescription(await pc.createAnswer());
        this.send(from, 'answer', { sdp: pc.localDescription.toJSON() });
      } else if (msg.type === 'answer') {
        await this.pcs.get(from)?.setRemoteDescription(msg.sdp);
        await this.flushIce(from);
      } else if (msg.type === 'ice') {
        const pc = this.pcs.get(from);
        if (pc?.remoteDescription) await pc.addIceCandidate(msg.candidate);
        else this.iceQueues.set(from, [...(this.iceQueues.get(from) ?? []), msg.candidate]);
      }
    } catch (err) {
      console.warn('Meeting signal problem', msg.type, err);
    }
  }

  async flushIce(key) {
    const queued = this.iceQueues.get(key) ?? [];
    this.iceQueues.delete(key);
    const pc = this.pcs.get(key);
    for (const c of queued) await pc?.addIceCandidate(c).catch(() => {});
  }

  closePeer(key, keepTile = false) {
    const pc = this.pcs.get(key);
    if (pc) {
      pc.onicecandidate = pc.ontrack = pc.onconnectionstatechange = null;
      pc.close();
      this.pcs.delete(key);
    }
    this.iceQueues.delete(key);
    if (!keepTile && this.state.room?.peers[key]) {
      const peers = { ...this.state.room.peers };
      delete peers[key];
      this.setRoom({ peers });
    }
  }

  // ---- buttons in the room ----
  toggleMute = () => {
    const r = this.state.room;
    if (!r || !this.local) return;
    const muted = !r.muted;
    this.local.getAudioTracks().forEach((track) => (track.enabled = !muted));
    this.setRoom({ muted });
    this.track();
  };

  toggleCamera = () => {
    const r = this.state.room;
    const tracks = this.local?.getVideoTracks() ?? [];
    if (!r || !tracks.length) return;
    const cameraOff = !r.cameraOff;
    tracks.forEach((track) => (track.enabled = !cameraOff));
    this.setRoom({ cameraOff });
    this.track();
  };

  setMinimized = (minimized) => this.setRoom({ minimized });

  startShare = async () => {
    const r = this.state.room;
    if (!r || r.sharing) return;
    let track;
    try {
      track = await getScreen();
    } catch {
      return this.setRoom({ notice: t("Screen sharing is not available in this browser.") });
    }
    if (!track) return;
    if (!this.state.room) return track.stop();
    this.screenTrack = track;
    track.onended = () => this.stopShare();
    await Promise.all([...this.pcs.values()].map((pc) => videoSender(pc)?.replaceTrack(track)));
    this.setRoom({ sharing: true, screenStream: new MediaStream([track]), notice: null });
    this.track();
  };

  stopShare = async () => {
    const track = this.screenTrack;
    if (!track) return;
    this.screenTrack = null;
    track.onended = null;
    track.stop();
    const camera = this.local?.getVideoTracks()[0] ?? null;
    await Promise.all([...this.pcs.values()].map((pc) => videoSender(pc)?.replaceTrack(camera)));
    this.setRoom({ sharing: false, screenStream: null });
    this.track();
  };

  // reason: message shown briefly (null = close at once)
  leave = (reason = null) => {
    const room = this.state.room;
    if (!room) return;
    for (const key of [...this.pcs.keys()]) this.closePeer(key, true);
    this.local?.getTracks().forEach((track) => track.stop());
    this.local = null;
    if (this.screenTrack) {
      this.screenTrack.onended = null;
      this.screenTrack.stop();
      this.screenTrack = null;
    }
    if (this.chan) {
      this.chan.untrack?.();
      supabase.removeChannel(this.chan);
      this.chan = null;
    }
    this.key = null;
    this.joinedAt = null;
    if (!reason) {
      this.set({ room: null });
    } else {
      this.set({ room: { meetingId: room.meetingId, title: room.title, phase: 'ended', reason, peers: {} } });
      this.closeTimer = setTimeout(() => this.state.room?.phase === 'ended' && this.set({ room: null }), 4000);
    }
    this.checkAlerts();
  };
}
