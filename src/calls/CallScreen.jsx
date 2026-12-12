import { useEffect } from 'react';
import { Maximize2, Mic, MicOff, Minimize2, MonitorUp, MonitorX, Phone, PhoneOff, Video, VideoOff } from 'lucide-react';
import { Elapsed, Face, Media, RoundButton } from './CallParts';
import { canShareScreen } from './media';
import { firstName } from './format';
import { t } from '../i18n';

function IncomingCall({ call, engine }) {
  useEffect(() => {
    const title = document.title;
    let flip = false;
    const id = setInterval(() => {
      flip = !flip;
      document.title = flip ? t("📞 {v0} is calling…", { v0: call.peer.name }) : title;
    }, 1000);
    return () => {
      clearInterval(id);
      document.title = title;
    };
  }, [call.peer.name]);

  return (
    <div className="fixed z-[60] bottom-4 end-4 start-4 sm:left-auto sm:w-80 rounded-xl bg-ink-950 text-cream-50 shadow-[4px_5px_0_rgb(21_18_15/0.35)] border border-ink-800 p-5 animate-call-pop" role="alertdialog" aria-label={t("Incoming call from {v0}", { v0: call.peer.name })}>
      <div className="flex items-center gap-3">
        <div className="relative">
          <span className="absolute inset-0 rounded-full bg-sage-500/40 animate-ping" />
          <Face name={call.peer.name} className="relative h-12 w-12 text-base" />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-sand-300">{t("Incoming")}{' '}{call.kind === 'video' ? 'video' : 'voice'}{' '}{t("call")}</p>
          <p className="font-display text-lg font-semibold truncate">{call.peer.name}</p>
          {call.peer.job_title && <p className="text-[11px] text-cream-200/70 truncate">{call.peer.job_title}</p>}
        </div>
      </div>
      <div className="flex justify-around mt-5">
        <RoundButton danger label={t("Decline")} onClick={engine.decline}>
          <PhoneOff className="w-6 h-6" />
        </RoundButton>
        {call.kind === 'video' && (
          <RoundButton label={t("Voice only")} onClick={() => engine.accept(true)}>
            <Phone className="w-6 h-6" />
          </RoundButton>
        )}
        <RoundButton accept label={t("Accept")} onClick={() => engine.accept(false)}>
          {call.kind === 'video' ? <Video className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
        </RoundButton>
      </div>
    </div>
  );
}

function statusLine(call, isOnline) {
  switch (call.phase) {
    case 'starting':
      return call.kind === 'video' ? t("Starting your camera…") : t("Starting your microphone…");
    case 'ringing':
      return isOnline ? t("Ringing…") : t("Calling… {v0} isn't online right now, so they may see a missed call.", { v0: firstName(call.peer.name) });
    case 'connecting':
      return t("Connecting…");
    case 'ended':
      return call.reason;
    default:
      return call.reconnecting ? t("Reconnecting…") : null;
  }
}

const peerShowsVideo = (call) => call.phase === 'live' && !!call.remoteStream && (call.peerSharing || (call.peerHasCamera && !call.peerCameraOff));

function Controls({ call, engine, small = false }) {
  const icon = small ? 'w-4 h-4' : 'w-6 h-6';
  const live = call.phase === 'live';
  return (
    <>
      <RoundButton small={small} showLabel={!small} label={call.muted ? t("Unmute") : t("Mute")} active={call.muted} onClick={engine.toggleMute}>
        {call.muted ? <MicOff className={icon} /> : <Mic className={icon} />}
      </RoundButton>
      {!small && call.hasCamera && (
        <RoundButton label={call.cameraOff ? t("Camera on") : t("Camera off")} active={call.cameraOff} onClick={engine.toggleCamera}>
          {call.cameraOff ? <VideoOff className={icon} /> : <Video className={icon} />}
        </RoundButton>
      )}
      {!small && live && canShareScreen() && (
        <RoundButton label={call.sharing ? t("Stop sharing") : t("Share screen")} active={call.sharing} onClick={call.sharing ? engine.stopShare : engine.startShare}>
          {call.sharing ? <MonitorX className={icon} /> : <MonitorUp className={icon} />}
        </RoundButton>
      )}
      {small && (
        <RoundButton small showLabel={false} label={t("Open call")} onClick={() => engine.setMinimized(false)}>
          <Maximize2 className={icon} />
        </RoundButton>
      )}
      <RoundButton small={small} showLabel={!small} danger label={call.phase === 'ringing' || call.phase === 'starting' ? t("Cancel") : t("End call")} onClick={engine.hangup}>
        <PhoneOff className={icon} />
      </RoundButton>
    </>
  );
}

// Small floating window: the call keeps going while you use the rest of the app.
function MiniCall({ call, online, engine }) {
  const video = peerShowsVideo(call);
  const live = call.phase === 'live';
  return (
    <div className="fixed z-[60] bottom-4 end-4 w-72 rounded-xl overflow-hidden bg-ink-950 text-cream-50 border border-ink-800 shadow-[4px_5px_0_rgb(21_18_15/0.35)] animate-call-pop" role="dialog" aria-label={t("Call with {v0}", { v0: call.peer.name })}>
      {video ? (
        <button type="button" onClick={() => engine.setMinimized(false)} className="block w-full aspect-video bg-black cursor-pointer" aria-label={t("Open call")}>
          <Media stream={call.remoteStream} muted className="w-full h-full object-contain" />
        </button>
      ) : null}
      <div className="flex items-center gap-3 px-3.5 pt-3">
        {!video && <Face name={call.peer.name} className="h-9 w-9 text-sm" />}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm truncate">{call.peer.name}</p>
          <p className="text-[11px] text-cream-200/75 truncate">
            {live && !call.reconnecting ? <Elapsed since={call.startedAt} /> : statusLine(call, online.has(call.peer.id))}
            {call.sharing ? t(" · sharing your screen") : ''}
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2 px-3.5 pb-3 pt-2.5">
        <Controls call={call} engine={engine} small />
      </div>
    </div>
  );
}

function FullCall({ call, online, engine }) {
  const live = call.phase === 'live';
  const ended = call.phase === 'ended';
  const remoteVideo = peerShowsVideo(call);
  const preview = call.sharing ? call.screenStream : call.hasCamera && !call.cameraOff ? call.localStream : null;
  const line = statusLine(call, online.has(call.peer.id));

  return (
    <div className="fixed inset-0 z-[60] bg-ink-950 text-cream-50 flex flex-col" role="dialog" aria-label={t("Call with {v0}", { v0: call.peer.name })}>
      {!ended && (
        <button
          type="button"
          onClick={() => engine.setMinimized(true)}
          title={t("Minimize: keep talking while you use the app")}
          aria-label={t("Minimize call")}
          className="absolute z-20 top-4 start-4 flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-2 text-xs font-semibold cursor-pointer"
        >
          <Minimize2 className="w-4 h-4" />{' '}{t("Minimize")}
        </button>
      )}

      {!remoteVideo && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="relative">
            {(call.phase === 'ringing' || call.phase === 'connecting') && <span className="absolute -inset-3 rounded-full border-2 border-sand-300/40 animate-ping" />}
            <Face name={call.peer.name} className="relative h-28 w-28 text-4xl" />
          </div>
          <div>
            <h2 className="font-display text-3xl font-semibold">{call.peer.name}</h2>
            {call.peer.job_title && <p className="text-cream-200/70 text-sm mt-1">{call.peer.job_title}</p>}
          </div>
          <p className={`text-sm max-w-sm ${ended ? 'text-sand-300 font-semibold' : 'text-cream-200/80'}`}>{live && !call.reconnecting ? <Elapsed since={call.startedAt} /> : line}</p>
          {live && call.peerMuted && (
            <p className="text-xs text-cream-200/60 flex items-center gap-1">
              <MicOff className="w-3.5 h-3.5" /> {firstName(call.peer.name)}{' '}{t("is muted")}
            </p>
          )}
        </div>
      )}

      {remoteVideo && (
        <div className="relative z-10 ps-36 pe-5 py-3 min-h-16">
          <p className="font-display text-xl font-semibold">
            {call.peer.name}
            {call.peerSharing ? <span className="ms-2 text-xs font-sans font-semibold text-sand-300">{t("is sharing their screen")}</span> : null}
          </p>
          <p className="text-xs text-cream-200/80">
            {call.reconnecting ? t("Reconnecting…") : <Elapsed since={call.startedAt} />}
            {call.peerMuted ? t(" · muted") : ''}
          </p>
        </div>
      )}

      {remoteVideo && (
        // The video gets its own space between the name and the buttons, so it never covers them.
        <div className="relative flex-1 min-h-0 bg-black">
          <Media stream={call.remoteStream} muted className="absolute inset-0 w-full h-full object-contain" />
          {preview && !ended && (
            <div className={`absolute z-10 end-3 bottom-3 w-32 sm:w-48`}>
          <Media stream={preview} muted mirror={!call.sharing} className="w-full aspect-video object-cover rounded-lg border border-white/30 bg-black shadow-lg" />
          {call.sharing && <p className="mt-1 text-[10px] text-center text-sand-300 font-semibold">{t("You're sharing your screen")}</p>}
        </div>
          )}
        </div>
      )}

      {!remoteVideo && preview && !ended && (
        <div className={`absolute z-10 end-4 top-4 w-32 sm:w-48`}>
          <Media stream={preview} muted mirror={!call.sharing} className="w-full aspect-video object-cover rounded-lg border border-white/30 bg-black shadow-lg" />
          {call.sharing && <p className="mt-1 text-[10px] text-center text-sand-300 font-semibold">{t("You're sharing your screen")}</p>}
        </div>
      )}

      {call.notice && !ended && <p className="relative z-10 text-center text-xs text-sand-300 px-6">{call.notice}</p>}

      {!ended && (
        <div className={`relative z-10 shrink-0 flex justify-center gap-5 sm:gap-8 bg-ink-950 ${remoteVideo ? 'pb-6 pt-4' : 'pb-10 pt-6'}`}>
          <Controls call={call} engine={engine} />
        </div>
      )}
    </div>
  );
}

// Everything on screen during a one-to-one call.
export default function CallScreen({ call, online, engine }) {
  if (!call) return null;
  if (call.phase === 'incoming') return <IncomingCall call={call} engine={engine} />;
  return (
    <>
      {call.remoteStream && <Media stream={call.remoteStream} audioOnly />}
      {call.minimized && call.phase !== 'ended' ? <MiniCall call={call} online={online} engine={engine} /> : <FullCall call={call} online={online} engine={engine} />}
    </>
  );
}
