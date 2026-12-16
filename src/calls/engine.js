import { supabase } from '../lib/supabase';
import { COMPANY } from '../lib/config';
import { startTone, stopTone } from './tones';
import { NETWORK_BLOCKED, addVideoSlot, getMedia, getScreen, iceServers, mediaError, openVideoSlot, videoSender } from './media';
import { t } from '../i18n';

// Free calls between employees.
//
// The voice and video go straight between the two browsers (WebRTC), so there is
// no call server to pay for. Supabase only does the "ringing":
//   - a row in the `calls` table rings the other person and keeps the history,
//   - a private channel "call:<id>", open only to those two people, carries the
//     connection details the browsers swap to find each other,
//   - the "staff-online" channel shows who has the app open.
//
// This file has no React in it: the CallProvider shows its state on screen.

const RING_SECONDS = 35;
const CONNECT_SECONDS = 30;
const nowIso = () => new Date().toISOString();

export class CallEngine {
  constructor(me) {
    this.me = me;
    this.state = { directory: [], online: new Set(), history: [], call: null };
    this.listeners = new Set();
    this.channels = [];
    this.generation = 0;
    this.pc = null;
    this.chan = null;
    this.local = null;
    this.iceQueue = [];
    this.timer = null;
    this.dropTimer = null;
    this.closeTimer = null;
    this.screenTrack = null;
    this.isBusyElsewhere = () => false; // set by the provider (e.g. in a meeting)
  }

  // ---- state for React (useSyncExternalStore) ----
  subscribe = (fn) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = () => this.state;

  set(patch) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  setCall(patch) {
    if (this.state.call) this.set({ call: { ...this.state.call, ...patch } });
  }

  person(id) {
    return this.state.directory.find((p) => p.id === id) ?? { id, name: t("A colleague") };
  }

  // ---- start / stop with the workspace ----
  async start() {
    const generation = ++this.generation;
    try {
      await supabase.realtime.setAuth(); // private channels check the person's sign-in
    } catch {
      /* the channel join below reports any problem */
    }
    if (generation !== this.generation) return;

    supabase.rpc('staff_directory').then(({ data }) => {
      if (data && generation === this.generation) this.set({ directory: data });
    });
    this.loadHistory();

    const rows = supabase
      .channel(`calls-${this.me}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'calls', filter: `callee_id=eq.${this.me}` }, (e) => this.onRow(e))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'calls', filter: `caller_id=eq.${this.me}` }, (e) => this.onRow(e))
      .subscribe();

    const presence = supabase.channel(`staff-online:${COMPANY.id}`, { config: { private: true, presence: { key: this.me } } });
    presence
      .on('presence', { event: 'sync' }, () => this.set({ online: new Set(Object.keys(presence.presenceState())) }))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') presence.track({ since: nowIso() });
      });

    this.channels = [rows, presence];
    window.addEventListener('beforeunload', this.onUnload);
  }

  stop() {
    this.generation++;
    this.hangup();
    this.finish(null);
    clearTimeout(this.closeTimer);
    this.channels.forEach((c) => supabase.removeChannel(c));
    this.channels = [];
    window.removeEventListener('beforeunload', this.onUnload);
  }

  onUnload = () => {
    const c = this.state.call;
    if (c && c.phase !== 'ended') this.send('hangup');
  };

  loadHistory() {
    supabase
      .from('calls')
      .select('id, caller_id, callee_id, kind, status, created_at, answered_at, ended_at')
      .order('created_at', { ascending: false })
      .limit(60)
      .then(({ data }) => data && this.set({ history: data }));
  }

  // ---- actions (buttons) ----
  startCall = async (personId, kind = 'audio') => {
    const current = this.state.call;
    if ((current && current.phase !== 'ended') || personId === this.me || this.isBusyElsewhere()) return;
    clearTimeout(this.closeTimer);
    const peer = this.person(personId);
    this.set({ call: { id: null, kind, direction: 'out', peer, phase: 'starting', muted: false, cameraOff: kind !== 'video', minimized: false, sharing: false } });
    const stillStarting = () => this.state.call?.phase === 'starting' && this.state.call.peer.id === personId;

    let stream;
    try {
      stream = await getMedia(kind);
    } catch (err) {
      if (stillStarting()) this.finish(mediaError(err, kind));
      return;
    }
    if (!stillStarting()) return stream.getTracks().forEach((track) => track.stop());
    this.local = stream;
    this.setCall({ localStream: stream, hasCamera: stream.getVideoTracks().length > 0 });

    const { data, error } = await supabase.from('calls').insert({ caller_id: this.me, callee_id: personId, kind }).select().single();
    if (error || !data) return this.finish(t("Couldn't start the call. Check your internet connection and try again."));
    if (!stillStarting()) {
      supabase.from('calls').update({ status: 'cancelled', ended_at: nowIso() }).eq('id', data.id).then(() => this.loadHistory());
      return;
    }
    this.setCall({ id: data.id, phase: 'ringing' });
    try {
      await this.joinChannel(data.id);
    } catch {
      return this.finish(t("Couldn't start the call. Check your internet connection and try again."), 'failed');
    }
    if (this.state.call?.id !== data.id || this.state.call.phase !== 'ringing') return;
    startTone('outgoing');
    this.timer = setTimeout(() => this.finish(t("No answer"), 'missed'), RING_SECONDS * 1000);
  };

  accept = async (voiceOnly = false) => {
    const c = this.state.call;
    if (!c || c.phase !== 'incoming') return;
    stopTone();
    clearTimeout(this.timer);
    const kind = voiceOnly ? 'audio' : c.kind;
    this.setCall({ phase: 'connecting', cameraOff: kind !== 'video' });
    try {
      this.local = await getMedia(kind);
    } catch (err) {
      return this.finish(mediaError(err, kind), 'failed');
    }
    if (this.state.call?.id !== c.id) return this.local.getTracks().forEach((track) => track.stop());
    this.setCall({ localStream: this.local, hasCamera: this.local.getVideoTracks().length > 0 });
    try {
      await this.joinChannel(c.id);
    } catch {
      return this.finish(t("Couldn't connect the call. Check your internet connection."), 'failed');
    }
    this.createPeer();
    // The caller sends its connection offer as soon as it sees "answered".
    await supabase.from('calls').update({ status: 'answered', answered_at: nowIso() }).eq('id', c.id);
    this.timer = setTimeout(() => this.state.call?.phase === 'connecting' && this.finish(NETWORK_BLOCKED, 'failed'), CONNECT_SECONDS * 1000);
  };

  decline = () => this.finish(null, 'declined');

  hangup = () => {
    const c = this.state.call;
    if (!c || c.phase === 'ended') return;
    if (c.phase === 'starting') return this.finish(null);
    if (c.phase === 'incoming') return this.decline();
    if (c.direction === 'out' && c.phase === 'ringing') return this.finish(t("Call cancelled"), 'cancelled');
    this.send('hangup');
    this.finish(t("Call ended"), 'ended');
  };

  toggleMute = () => {
    const c = this.state.call;
    if (!c || !this.local) return;
    const muted = !c.muted;
    this.local.getAudioTracks().forEach((track) => (track.enabled = !muted));
    this.setCall({ muted });
    this.sendMediaState();
  };

  toggleCamera = () => {
    const c = this.state.call;
    const tracks = this.local?.getVideoTracks() ?? [];
    if (!c || !tracks.length) return;
    const cameraOff = !c.cameraOff;
    tracks.forEach((track) => (track.enabled = !cameraOff));
    this.setCall({ cameraOff });
    this.sendMediaState();
  };

  sendMediaState() {
    const c = this.state.call;
    if (c) this.send('media', { muted: c.muted, cameraOff: c.cameraOff, hasCamera: !!c.hasCamera, sharing: !!c.sharing });
  }

  setMinimized = (minimized) => this.setCall({ minimized });

  startShare = async () => {
    const c = this.state.call;
    if (!c || c.phase !== 'live' || !this.pc || c.sharing) return;
    let track;
    try {
      track = await getScreen();
    } catch {
      return this.setCall({ notice: t("Screen sharing is not available in this browser.") });
    }
    if (!track) return; // picker closed
    if (!this.pc || this.state.call?.id !== c.id) return track.stop();
    this.screenTrack = track;
    track.onended = () => this.stopShare();
    await videoSender(this.pc)?.replaceTrack(track);
    this.setCall({ sharing: true, screenStream: new MediaStream([track]), notice: null });
    this.sendMediaState();
  };

  stopShare = async () => {
    const track = this.screenTrack;
    if (!track) return;
    this.screenTrack = null;
    track.onended = null;
    track.stop();
    if (this.pc) await videoSender(this.pc)?.replaceTrack(this.local?.getVideoTracks()[0] ?? null);
    this.setCall({ sharing: false, screenStream: null });
    this.sendMediaState();
  };

  // ---- ringing, through the calls table ----
  onRow({ eventType, new: row }) {
    this.loadHistory();
    if (!row?.id) return;
    if (eventType === 'INSERT' && row.callee_id === this.me && row.status === 'ringing') return this.onIncoming(row);
    const c = this.state.call;
    if (eventType !== 'UPDATE' || !c || c.id !== row.id || c.phase === 'ended') return;

    if (c.direction === 'out') {
      if (row.status === 'answered' && c.phase === 'ringing') this.sendOffer();
      else if (row.status === 'declined') this.finish(t("Call declined"));
      else if (row.status === 'busy') this.finish(t("{v0} is on another call", { v0: c.peer.name.split(' ')[0] }));
      else if (row.status === 'ended' || row.status === 'failed') this.finish(t("Call ended"));
    } else if (c.phase === 'incoming') {
      if (row.status !== 'ringing') this.finish(null); // the caller gave up
    } else if (row.status === 'ended' || row.status === 'failed') {
      this.finish(t("Call ended"));
    }
  }

  onIncoming(row) {
    const c = this.state.call;
    if ((c && c.phase !== 'ended') || this.isBusyElsewhere()) {
      supabase.from('calls').update({ status: 'busy', ended_at: nowIso() }).eq('id', row.id).then(() => this.loadHistory());
      return;
    }
    clearTimeout(this.closeTimer);
    this.set({
      call: { id: row.id, kind: row.kind, direction: 'in', peer: this.person(row.caller_id), phase: 'incoming', muted: false, cameraOff: row.kind !== 'video', minimized: false, sharing: false }
    });
    startTone('incoming');
    this.timer = setTimeout(() => this.state.call?.id === row.id && this.state.call.phase === 'incoming' && this.finish(null), (RING_SECONDS + 5) * 1000);
  }

  // ---- connecting the two browsers ----
  joinChannel(id) {
    return new Promise((resolve, reject) => {
      const ch = supabase.channel(`call:${id}`, { config: { private: true, broadcast: { self: false } } });
      ch.on('broadcast', { event: 'signal' }, ({ payload }) => this.onSignal(id, payload));
      ch.subscribe((status, err) => {
        if (status === 'SUBSCRIBED') resolve();
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reject(err ?? new Error(status));
      });
      this.chan = ch;
    });
  }

  send(type, data = {}) {
    this.chan?.send({ type: 'broadcast', event: 'signal', payload: { type, from: this.me, ...data } });
  }

  createPeer() {
    const pc = new RTCPeerConnection({ iceServers: iceServers() });
    this.pc = pc;
    this.local.getTracks().forEach((track) => pc.addTrack(track, this.local));
    if (this.state.call?.direction === 'out') addVideoSlot(pc, this.local);
    pc.onicecandidate = (e) => e.candidate && this.send('ice', { candidate: e.candidate.toJSON() });
    pc.ontrack = (e) => this.setCall({ remoteStream: e.streams[0] ?? new MediaStream([e.track]), tracks: pc.getReceivers().length });
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      const s = pc.connectionState;
      if (s === 'connected') {
        clearTimeout(this.timer);
        clearTimeout(this.dropTimer);
        const wasLive = this.state.call?.phase === 'live';
        this.setCall(wasLive ? { reconnecting: false } : { phase: 'live', startedAt: Date.now(), reconnecting: false });
        if (!wasLive) this.sendMediaState();
      } else if (s === 'disconnected') {
        this.setCall({ reconnecting: true });
        clearTimeout(this.dropTimer);
        this.dropTimer = setTimeout(() => this.finish(t("Connection lost"), 'ended'), 12000);
      } else if (s === 'failed') {
        this.finish(this.state.call?.phase === 'live' ? t("Connection lost") : NETWORK_BLOCKED, 'failed');
      }
    };
    return pc;
  }

  async sendOffer() {
    stopTone();
    clearTimeout(this.timer);
    this.setCall({ phase: 'connecting' });
    try {
      const pc = this.createPeer();
      await pc.setLocalDescription(await pc.createOffer());
      this.send('offer', { sdp: pc.localDescription.toJSON() });
    } catch {
      return this.finish(t("Couldn't connect the call."), 'failed');
    }
    this.timer = setTimeout(() => this.state.call?.phase === 'connecting' && this.finish(NETWORK_BLOCKED, 'failed'), CONNECT_SECONDS * 1000);
  }

  async onSignal(callId, msg) {
    const c = this.state.call;
    const pc = this.pc;
    if (!c || c.id !== callId || !msg || msg.from === this.me) return;
    try {
      if (msg.type === 'offer' && pc) {
        await pc.setRemoteDescription(msg.sdp);
        openVideoSlot(pc);
        await this.flushIce();
        await pc.setLocalDescription(await pc.createAnswer());
        this.send('answer', { sdp: pc.localDescription.toJSON() });
      } else if (msg.type === 'answer' && pc) {
        await pc.setRemoteDescription(msg.sdp);
        await this.flushIce();
      } else if (msg.type === 'ice') {
        if (pc?.remoteDescription) await pc.addIceCandidate(msg.candidate);
        else this.iceQueue.push(msg.candidate);
      } else if (msg.type === 'media') {
        this.setCall({ peerMuted: !!msg.muted, peerCameraOff: !!msg.cameraOff, peerHasCamera: !!msg.hasCamera, peerSharing: !!msg.sharing });
      } else if (msg.type === 'hangup') {
        this.finish(t("Call ended"));
      }
    } catch (err) {
      console.warn('Call signal problem', msg.type, err);
    }
  }

  async flushIce() {
    const queued = this.iceQueue;
    this.iceQueue = [];
    for (const candidate of queued) await this.pc?.addIceCandidate(candidate).catch(() => {});
  }

  // ---- ending ----
  // reason: text shown briefly on screen (null = just close). dbStatus: saved to history.
  finish(reason, dbStatus = null) {
    const c = this.state.call;
    if (!c || c.phase === 'ended') return;
    clearTimeout(this.timer);
    clearTimeout(this.dropTimer);
    stopTone();
    if (this.pc) {
      this.pc.onicecandidate = this.pc.ontrack = this.pc.onconnectionstatechange = null;
      this.pc.close();
      this.pc = null;
    }
    this.local?.getTracks().forEach((track) => track.stop());
    this.local = null;
    if (this.screenTrack) {
      this.screenTrack.onended = null;
      this.screenTrack.stop();
      this.screenTrack = null;
    }
    this.iceQueue = [];
    if (this.chan) {
      supabase.removeChannel(this.chan);
      this.chan = null;
    }
    if (dbStatus && c.id) {
      supabase.from('calls').update({ status: dbStatus, ended_at: nowIso() }).eq('id', c.id).then(() => this.loadHistory());
    }
    if (!reason) return this.set({ call: null });
    this.setCall({ phase: 'ended', reason, localStream: null, remoteStream: null, screenStream: null, sharing: false });
    this.closeTimer = setTimeout(() => this.state.call?.phase === 'ended' && this.set({ call: null }), 2600);
  }
}
