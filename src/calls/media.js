// Camera, microphone and screen helpers shared by calls and meetings.

export const NETWORK_BLOCKED = "Couldn't connect. One of you may be on a network that blocks calls (some office or hotel Wi-Fi). Try mobile data.";

// Public STUN servers help browsers find each other for free. A TURN relay
// (for very strict networks) can be added later in Vercel's settings.
export function iceServers() {
  const servers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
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
  const device = kind === 'video' ? 'camera and microphone' : 'microphone';
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return `Your ${device} is blocked for this site. Click the icon next to the web address, allow the ${device}, then try again.`;
    case 'NotFoundError':
    case 'OverconstrainedError':
      return `No ${device} was found on this device.`;
    case 'NotReadableError':
      return `Your ${device} is being used by another app. Close it and try again.`;
    case 'Unsupported':
      return 'This browser cannot make calls. Use an up-to-date Chrome, Edge, Safari or Firefox.';
    default:
      return `Could not start your ${device}.`;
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
  pc.getTransceivers().forEach((t) => {
    if (t.receiver.track?.kind === 'video' && t.direction === 'recvonly') t.direction = 'sendrecv';
  });
}

export function videoSender(pc) {
  return pc.getTransceivers().find((t) => t.receiver.track?.kind === 'video' && !t.stopped)?.sender ?? null;
}
