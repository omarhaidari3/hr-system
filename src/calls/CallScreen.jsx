import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react';

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';

function Media({ stream, muted = false, mirror = false, className = '', audioOnly = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream ?? null;
  }, [stream]);
  if (audioOnly) return <audio ref={ref} autoPlay />;
  return <video ref={ref} autoPlay playsInline muted={muted} className={`${className} ${mirror ? '-scale-x-100' : ''}`} />;
}

function Elapsed({ since }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return (
    <span className="font-mono tabular-nums">
      {h ? `${h}:` : ''}
      {mm}:{String(s % 60).padStart(2, '0')}
    </span>
  );
}

function RoundButton({ onClick, label, active = false, danger = false, accept = false, children }) {
  const tone = danger
    ? 'bg-brand-600 hover:bg-brand-700 text-white border-brand-800'
    : accept
      ? 'bg-sage-600 hover:bg-sage-700 text-white border-sage-800'
      : active
        ? 'bg-cream-50 text-ink-900 border-cream-50'
        : 'bg-white/10 hover:bg-white/20 text-white border-white/20';
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label} className="flex flex-col items-center gap-1.5 cursor-pointer group">
      <span className={`h-14 w-14 rounded-full border flex items-center justify-center transition-colors ${tone}`}>{children}</span>
      <span className="text-[10px] text-cream-200/80 group-hover:text-white">{label}</span>
    </button>
  );
}

function IncomingCall({ call, engine }) {
  useEffect(() => {
    const title = document.title;
    let flip = false;
    const id = setInterval(() => {
      flip = !flip;
      document.title = flip ? `📞 ${call.peer.name} is calling…` : title;
    }, 1000);
    return () => {
      clearInterval(id);
      document.title = title;
    };
  }, [call.peer.name]);

  return (
    <div className="fixed z-[60] bottom-4 right-4 left-4 sm:left-auto sm:w-80 rounded-xl bg-ink-950 text-cream-50 shadow-[4px_5px_0_rgb(21_18_15/0.35)] border border-ink-800 p-5 animate-call-pop" role="alertdialog" aria-label={`Incoming call from ${call.peer.name}`}>
      <div className="flex items-center gap-3">
        <div className="relative">
          <span className="absolute inset-0 rounded-full bg-sage-500/40 animate-ping" />
          <div className="relative h-12 w-12 rounded-full bg-sand-300 text-brand-900 font-display font-semibold flex items-center justify-center">{initials(call.peer.name)}</div>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-sand-300">Incoming {call.kind === 'video' ? 'video' : 'voice'} call</p>
          <p className="font-display text-lg font-semibold truncate">{call.peer.name}</p>
          {call.peer.job_title && <p className="text-[11px] text-cream-200/70 truncate">{call.peer.job_title}</p>}
        </div>
      </div>
      <div className="flex justify-around mt-5">
        <RoundButton danger label="Decline" onClick={engine.decline}>
          <PhoneOff className="w-6 h-6" />
        </RoundButton>
        {call.kind === 'video' && (
          <RoundButton label="Voice only" onClick={() => engine.accept(true)}>
            <Phone className="w-6 h-6" />
          </RoundButton>
        )}
        <RoundButton accept label="Accept" onClick={() => engine.accept(false)}>
          {call.kind === 'video' ? <Video className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
        </RoundButton>
      </div>
    </div>
  );
}

function statusLine(call, isOnline) {
  const first = call.peer.name.split(' ')[0];
  switch (call.phase) {
    case 'starting':
      return call.kind === 'video' ? 'Starting your camera…' : 'Starting your microphone…';
    case 'ringing':
      return isOnline ? 'Ringing…' : `Calling… ${first} isn't online right now, so they may see a missed call.`;
    case 'connecting':
      return 'Connecting…';
    case 'ended':
      return call.reason;
    default:
      return call.reconnecting ? 'Reconnecting…' : null;
  }
}

// Everything on screen during a call.
export default function CallScreen({ call, online, engine }) {
  if (!call) return null;
  if (call.phase === 'incoming') return <IncomingCall call={call} engine={engine} />;

  const live = call.phase === 'live';
  const remoteVideo = live && !call.peerCameraOff && call.remoteStream?.getVideoTracks().some((t) => t.readyState === 'live');
  const localVideo = call.localStream?.getVideoTracks().length > 0 && !call.cameraOff;
  const hasCamera = call.localStream?.getVideoTracks().length > 0;
  const line = statusLine(call, online.has(call.peer.id));
  const ended = call.phase === 'ended';

  return (
    <div className="fixed inset-0 z-[60] bg-ink-950 text-cream-50 flex flex-col" role="dialog" aria-label={`Call with ${call.peer.name}`}>
      {call.remoteStream && <Media stream={call.remoteStream} audioOnly />}
      {remoteVideo && <Media stream={call.remoteStream} muted className="absolute inset-0 w-full h-full object-contain bg-black" />}

      {!remoteVideo && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="relative">
            {(call.phase === 'ringing' || call.phase === 'connecting') && <span className="absolute -inset-3 rounded-full border-2 border-sand-300/40 animate-ping" />}
            <div className="relative h-28 w-28 rounded-full bg-sand-300 text-brand-900 font-display text-4xl font-semibold flex items-center justify-center">{initials(call.peer.name)}</div>
          </div>
          <div>
            <h2 className="font-display text-3xl font-semibold">{call.peer.name}</h2>
            {call.peer.job_title && <p className="text-cream-200/70 text-sm mt-1">{call.peer.job_title}</p>}
          </div>
          <p className={`text-sm max-w-sm ${ended ? 'text-sand-300 font-semibold' : 'text-cream-200/80'}`}>
            {live && !call.reconnecting ? <Elapsed since={call.startedAt} /> : line}
          </p>
          {live && call.peerMuted && <p className="text-xs text-cream-200/60 flex items-center gap-1"><MicOff className="w-3.5 h-3.5" /> {call.peer.name.split(' ')[0]} is muted</p>}
        </div>
      )}

      {remoteVideo && (
        <div className="relative z-10 p-5 bg-gradient-to-b from-black/60 to-transparent">
          <p className="font-display text-xl font-semibold">{call.peer.name}</p>
          <p className="text-xs text-cream-200/80">{call.reconnecting ? 'Reconnecting…' : <Elapsed since={call.startedAt} />}{call.peerMuted ? ' · muted' : ''}</p>
        </div>
      )}

      {localVideo && !ended && (
        <Media stream={call.localStream} muted mirror className={`absolute z-10 right-4 ${remoteVideo ? 'bottom-32' : 'top-4'} w-28 sm:w-44 aspect-[3/4] sm:aspect-video object-cover rounded-lg border border-white/30 bg-black shadow-lg`} />
      )}

      {!ended && (
        <div className={`relative z-10 flex justify-center gap-6 sm:gap-8 pb-10 pt-6 ${remoteVideo ? 'mt-auto bg-gradient-to-t from-black/70 to-transparent' : ''}`}>
          <RoundButton label={call.muted ? 'Unmute' : 'Mute'} active={call.muted} onClick={engine.toggleMute}>
            {call.muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </RoundButton>
          {hasCamera && (
            <RoundButton label={call.cameraOff ? 'Camera on' : 'Camera off'} active={call.cameraOff} onClick={engine.toggleCamera}>
              {call.cameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
            </RoundButton>
          )}
          <RoundButton danger label={call.phase === 'ringing' || call.phase === 'starting' ? 'Cancel' : 'End call'} onClick={engine.hangup}>
            <PhoneOff className="w-6 h-6" />
          </RoundButton>
        </div>
      )}
    </div>
  );
}
