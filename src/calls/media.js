import { supabase } from '../lib/supabase';
import { t } from '../i18n';
// Camera, microphone and screen helpers shared by calls and meetings.

export const NETWORK_BLOCKED = t("Couldn't connect. One of you may be on a network that blocks calls (some office or hotel Wi-Fi). Try mobile data.");

// Public STUN servers help browsers find each other for free. On strict networks
// (some office or hotel Wi-Fi) calls also need a TURN relay. The "turn" server
// function hands out short-lived relay passwords once the relay is set up;
// until then calls use STUN only. A fixed relay can also be set in Vercel's settings.
const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
let relay = null; // servers from the "turn" function
let relayLoadedAt = 0;

// Fetch relay passwords ahead of time (they last 24 hours; refreshed after 12).
export async function loadRelay() {
  if (Date.now() - relayLoadedAt < 12 * 3600 * 1000) return;
  relayLoadedAt = Date.now();
  try {
    const { data, error } = await supabase.functions.invoke('turn');
    if (!error && Array.isArray(data?.iceServers) && data.iceServers.length) relay = data.iceServers;
  } catch {
    // No relay set up yet: STUN only.
  }
}

export function iceServers() {
  if (relay) return relay;
  const servers = [...STUN];
  const url = import.meta.env.VITE_TURN_URL;
  if (url) {
    servers.push({
      urls: url.split(',').map((u) => u.trim()),
      username: import.meta.env.VITE_TURN_USERNAME,
      credential: import.meta.env.VITE_TURN_CREDENTIAL
    });
  }
  return servers;
}

export async function getMedia(kind) {
  if (!navigator.mediaDevices?.getUserMedia) {
    const err = new Error('unsupported');
    err.name = 'Unsupported';
    throw err;
  }
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    video: kind === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } : false
  });
}

export function mediaError(err, kind) {
  const device = kind === 'video' ? t("camera and microphone") : t('microphone');
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return t("Your {v0} is blocked for this site. Click the icon next to the web address, allow the {v1}, then try again.", { v0: device, v1: device });
    case 'NotFoundError':
    case 'OverconstrainedError':
      return t("No {v0} was found on this device.", { v0: device });
    case 'NotReadableError':
      return t("Your {v0} is being used by another app. Close it and try again.", { v0: device });
    case 'Unsupported':
      return t("This browser cannot make calls. Use an up-to-date Chrome, Edge, Safari or Firefox.");
    default:
      return t("Could not start your {v0}.", { v0: device });
  }
}

// Phones and tablets can't share their screen from a browser.
export const canShareScreen = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;

// Returns the screen track, or null if the person closed the picker.
export async function getScreen() {
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15, max: 30 } }, audio: false });
    return stream.getVideoTracks()[0] ?? null;
  } catch (err) {
    if (err?.name === 'NotAllowedError' || err?.name === 'AbortError') return null;
    throw err;
  }
}

// Every connection keeps one video "slot", even in voice calls, so a screen
// can be shared later without reconnecting.
export function addVideoSlot(pc, stream) {
  if (!stream.getVideoTracks().length) pc.addTransceiver('video', { direction: 'sendrecv' });
}

// The answering side: let the video slot send too (needed for screen sharing).
export function openVideoSlot(pc) {
  pc.getTransceivers().forEach((tr) => {
    if (tr.receiver.track?.kind === 'video' && tr.direction === 'recvonly') tr.direction = 'sendrecv';
  });
}

export function videoSender(pc) {
  return pc.getTransceivers().find((tr) => tr.receiver.track?.kind === 'video' && !tr.stopped)?.sender ?? null;
}
