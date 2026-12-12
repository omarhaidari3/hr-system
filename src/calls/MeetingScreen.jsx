import { CalendarClock, Maximize2, Mic, MicOff, Minimize2, MonitorUp, MonitorX, PhoneOff, Users, Video, VideoOff, X } from 'lucide-react';
import { Elapsed, Face, Media, RoundButton } from './CallParts';
import { canShareScreen } from './media';
import { firstName, useNow } from './format';
import { t } from '../i18n';

const showsVideo = (p) => !!p.stream && (p.sharing || (p.hasCamera && !p.cameraOff));

function Tile({ fill = false, name, stream, video, muted, sharing, you = false, status, big = false, mirror = false }) {
  return (
    <div className={`relative rounded-lg overflow-hidden bg-ink-900 border border-white/10 ${big || fill ? 'h-full min-h-0' : 'aspect-video'} flex items-center justify-center`}>
      {video ? (
        <Media stream={stream} muted mirror={mirror} className={`absolute inset-0 w-full h-full ${sharing ? 'object-contain bg-black' : 'object-cover'}`} />
      ) : (
        <Face name={name} className={big ? 'h-28 w-28 text-4xl' : 'h-16 w-16 text-xl'} />
      )}
      <div className="absolute start-2 bottom-2 flex items-center gap-1.5 rounded-md bg-black/55 px-2 py-1 text-[11px] font-semibold">
        {muted && <MicOff className="w-3 h-3 text-sand-300" />}
        {you ? `${name} (you)` : name}
        {sharing && <span className="text-sand-300 font-normal">{t("· sharing screen")}</span>}
      </div>
      {!you && status && status !== 'connected' && (
        <div className="absolute end-2 top-2 rounded-md bg-black/55 px-2 py-1 text-[10px] text-cream-200">{status === 'failed' ? t("Connection problem") : t("Connecting…")}</div>
      )}
    </div>
  );
}

function RoomControls({ room, engine, small = false }) {
  const icon = small ? 'w-4 h-4' : 'w-6 h-6';
  return (
    <>
      <RoundButton small={small} showLabel={!small} label={room.muted ? t("Unmute") : t("Mute")} active={room.muted} onClick={engine.toggleMute}>
        {room.muted ? <MicOff className={icon} /> : <Mic className={icon} />}
      </RoundButton>
      {!small && room.hasCamera && (
        <RoundButton label={room.cameraOff ? t("Camera on") : t("Camera off")} active={room.cameraOff} onClick={engine.toggleCamera}>
          {room.cameraOff ? <VideoOff className={icon} /> : <Video className={icon} />}
        </RoundButton>
      )}
      {!small && canShareScreen() && (
        <RoundButton label={room.sharing ? t("Stop sharing") : t("Share screen")} active={room.sharing} onClick={room.sharing ? engine.stopShare : engine.startShare}>
          {room.sharing ? <MonitorX className={icon} /> : <MonitorUp className={icon} />}
        </RoundButton>
      )}
      {small && (
        <RoundButton small showLabel={false} label={t("Open meeting")} onClick={() => engine.setMinimized(false)}>
          <Maximize2 className={icon} />
        </RoundButton>
      )}
      <RoundButton small={small} showLabel={!small} danger label={t("Leave")} onClick={() => engine.leave(null)}>
        <PhoneOff className={icon} />
      </RoundButton>
    </>
  );
}

function FullRoom({ room, engine, myName }) {
  const peers = Object.values(room.peers);
  const me = { id: 'me', name: myName, you: true, muted: room.muted, sharing: room.sharing, stream: room.sharing ? room.screenStream : room.localStream, video: room.sharing || (room.hasCamera && !room.cameraOff) };
  const tiles = [...peers.map((p) => ({ id: p.key, name: p.name, stream: p.stream, video: showsVideo(p), muted: p.muted, sharing: p.sharing, status: p.status })), me];
  const presenter = tiles.find((tile) => tile.sharing && tile.video);
  const others = presenter ? tiles.filter((tile) => tile !== presenter) : tiles;
  const cols = tiles.length <= 1 ? 'grid-cols-1' : tiles.length <= 4 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 lg:grid-cols-3';

  return (
    <div className="fixed inset-0 z-[60] bg-ink-950 text-cream-50 flex flex-col" role="dialog" aria-label={t("Meeting: {v0}", { v0: room.title })}>
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3 border-b border-white/10">
        <button
          type="button"
          onClick={() => engine.setMinimized(true)}
          title={t("Minimize: stay in the meeting while you use the app")}
          className="flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-2 text-xs font-semibold cursor-pointer"
        >
          <Minimize2 className="w-4 h-4" />{' '}{t("Minimize")}
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold truncate">{room.title}</p>
          <p className="text-[11px] text-cream-200/70 flex items-center gap-2">
            {room.phase === 'live' ? <Elapsed since={room.startedAt} /> : t("Joining…")}
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" /> {peers.length + 1}
            </span>
          </p>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden p-3 sm:p-5">
        {presenter ? (
          <div className="h-full grid gap-3 grid-rows-[minmax(0,1fr)_auto] lg:grid-rows-1 lg:grid-cols-[1fr_14rem]">
            <Tile {...presenter} big mirror={false} />
            <div className="min-h-0 grid gap-3 grid-cols-3 lg:grid-cols-1 content-start overflow-y-auto">
              {others.map((tile) => (
                <Tile key={tile.id} {...tile} mirror={tile.you && !tile.sharing} />
              ))}
            </div>
          </div>
        ) : (
          <div className={`h-full grid gap-3 ${cols} auto-rows-fr max-w-6xl mx-auto`}>
            {tiles.map((tile) => (
              <Tile key={tile.id} {...tile} fill mirror={tile.you && !tile.sharing} />
            ))}
          </div>
        )}
      </div>

      {peers.length === 0 && room.phase === 'live' && <p className="shrink-0 text-center text-xs text-cream-200/70">{t("Waiting for others to join…")}</p>}
      {room.notice && <p className="shrink-0 text-center text-xs text-sand-300 px-6">{room.notice}</p>}
      <div className="shrink-0 flex justify-center gap-5 sm:gap-8 pb-6 pt-4 bg-ink-950">
        <RoomControls room={room} engine={engine} />
      </div>
    </div>
  );
}

function MiniRoom({ room, engine }) {
  const peers = Object.values(room.peers);
  const featured = peers.find((p) => p.sharing && showsVideo(p)) ?? peers.find(showsVideo);
  return (
    <div className="fixed z-[60] bottom-4 end-4 w-72 rounded-xl overflow-hidden bg-ink-950 text-cream-50 border border-ink-800 shadow-[4px_5px_0_rgb(21_18_15/0.35)] animate-call-pop" role="dialog" aria-label={t("Meeting: {v0}", { v0: room.title })}>
      {featured && (
        <button type="button" onClick={() => engine.setMinimized(false)} className="block w-full aspect-video bg-black cursor-pointer" aria-label={t("Open meeting")}>
          <Media stream={featured.stream} muted className="w-full h-full object-contain" />
        </button>
      )}
      <div className="px-3.5 pt-3">
        <p className="font-semibold text-sm truncate">{room.title}</p>
        <p className="text-[11px] text-cream-200/75 truncate">
          {room.phase === 'live' ? <Elapsed since={room.startedAt} /> : t("Joining…")} · {peers.length + 1}{' '}{t("in the meeting")}{room.sharing ? t(" · sharing your screen") : ''}
        </p>
      </div>
      <div className="flex justify-end gap-2 px-3.5 pb-3 pt-2.5">
        <RoomControls room={room} engine={engine} small />
      </div>
    </div>
  );
}

function Alerts({ alerts, engine, people, me }) {
  const now = useNow(5_000);
  if (!alerts.length) return null;
  return (
    <div className="fixed z-[59] bottom-4 start-4 end-4 sm:right-auto sm:w-80 space-y-3">
      {alerts.slice(0, 3).map((m) => {
        const organizer = m.organizer_id === me ? t("You") : people.get(m.organizer_id)?.name ?? t("A colleague");
        const started = Date.parse(m.starts_at) <= now;
        return (
          <div key={m.id} className="rounded-xl bg-ink-950 text-cream-50 border border-ink-800 shadow-[4px_5px_0_rgb(21_18_15/0.35)] p-4 animate-call-pop" role="alertdialog" aria-label={t("Meeting {v0}", { v0: m.title })}>
            <div className="flex items-start gap-3">
              <span className="p-2 rounded-lg bg-sand-300 text-brand-900">
                <CalendarClock className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase tracking-wider text-sand-300">{m.instant ? t("{v0} started a meeting", { v0: firstName(organizer) }) : started ? t("Meeting started") : t("Meeting starts in a minute")}</p>
                <p className="font-display text-base font-semibold truncate">{m.title}</p>
                <p className="text-[11px] text-cream-200/70">{t("Organizer:")}{' '}{organizer}</p>
              </div>
              <button type="button" onClick={() => engine.dismissAlert(m.id)} aria-label={t("Dismiss")} className="p-1 rounded-md text-cream-200/70 hover:text-white hover:bg-white/10 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2 mt-3">
              <button type="button" onClick={() => engine.join(m, { video: true })} className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-sage-600 hover:bg-sage-700 border border-sage-800 px-3 py-2 text-xs font-semibold cursor-pointer">
                <Video className="w-4 h-4" />{' '}{t("Join")}
              </button>
              <button type="button" onClick={() => engine.join(m, { video: false })} className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-2 text-xs font-semibold cursor-pointer">
                <Mic className="w-4 h-4" />{' '}{t("Audio only")}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function MeetingScreen({ room, alerts, engine, people, me, myName, hidden }) {
  return (
    <>
      {!hidden && <Alerts alerts={alerts} engine={engine} people={people} me={me} />}
      {room && Object.values(room.peers).map((p) => p.stream && <Media key={`a-${p.key}`} stream={p.stream} audioOnly />)}
      {room?.phase === 'ended' && (
        <div className="fixed z-[60] bottom-4 end-4 start-4 sm:left-auto sm:w-80 rounded-xl bg-ink-950 text-cream-50 border border-ink-800 p-4 text-xs animate-call-pop" role="status">
          <p className="font-semibold text-sm mb-1">{room.title}</p>
          <p className="text-sand-300">{room.reason}</p>
        </div>
      )}
      {room && room.phase !== 'ended' && (room.minimized ? <MiniRoom room={room} engine={engine} /> : <FullRoom room={room} engine={engine} myName={myName} />)}
    </>
  );
}
