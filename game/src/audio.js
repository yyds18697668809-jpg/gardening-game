// Synthesised sound effects (WebAudio, no audio files): a soft thup for planting,
// filtered noise for water, a little chime for harvest, a ding for coins.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slide = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, freq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    click() { tone(660, 0.06, 'sine', 0.12); },
    plant() { tone(220, 0.12, 'sine', 0.2, 0, -120); noise(0.08, 0.08, 800); },
    water() { noise(0.35, 0.16, 1400); },
    harvest() { tone(523, 0.12, 'sine', 0.18); tone(659, 0.12, 'sine', 0.18, 0.08); tone(784, 0.2, 'sine', 0.18, 0.16); },
    coin() { tone(988, 0.1, 'sine', 0.14); tone(1319, 0.18, 'sine', 0.14, 0.07); },
    error() { tone(160, 0.15, 'square', 0.08, 0, -40); },
    weed() { noise(0.15, 0.12, 500); },
    day() { tone(392, 0.14, 'triangle', 0.14); tone(523, 0.14, 'triangle', 0.14, 0.12); tone(659, 0.22, 'triangle', 0.14, 0.24); },
    season() { tone(523, 0.16, 'triangle', 0.16); tone(659, 0.16, 'triangle', 0.16, 0.14); tone(784, 0.16, 'triangle', 0.16, 0.28); tone(1047, 0.3, 'triangle', 0.16, 0.42); },
  };
}
