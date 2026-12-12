// Ring sounds made by the browser itself (no sound files to download).
let ctx = null;
let stopCurrent = null;

const PATTERNS = {
  // Incoming: two quick bright rings, then a pause.
  incoming: { freqs: [660, 880], level: 0.12, cycle: 2.4, on: [[0, 0.35], [0.5, 0.85]] },
  // Outgoing: the calm "ringing" you hear while waiting for an answer.
  outgoing: { freqs: [400, 450], level: 0.05, cycle: 3, on: [[0, 0.4], [0.6, 1]] }
};

export function startTone(type) {
  stopTone();
  const p = PATTERNS[type];
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume?.();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    const oscillators = p.freqs.map((f) => {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      o.connect(gain);
      o.start();
      return o;
    });
    let next = ctx.currentTime + 0.05;
    const schedule = () => {
      while (next < ctx.currentTime + 6) {
        for (const [a, b] of p.on) {
          gain.gain.setValueAtTime(p.level, next + a);
          gain.gain.setValueAtTime(0, next + b);
        }
        next += p.cycle;
      }
    };
    schedule();
    const timer = setInterval(schedule, 2000);
    // Phones vibrate too (browsers only allow it after the person has tapped the page).
    if (type === 'incoming' && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([400, 200, 400]);
    stopCurrent = () => {
      clearInterval(timer);
      gain.gain.cancelScheduledValues(0);
      gain.gain.value = 0;
      oscillators.forEach((o) => {
        try {
          o.stop();
        } catch {
          /* already stopped */
        }
        o.disconnect();
      });
      gain.disconnect();
    };
  } catch {
    stopCurrent = null; // sound isn't available; the call still works
  }
}

export function stopTone() {
  stopCurrent?.();
  stopCurrent = null;
}
