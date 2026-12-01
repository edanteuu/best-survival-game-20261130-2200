// Synthesized WebAudio sounds for ASHFALL v2: no audio files, everything is
// generated. A soft wind-and-drum ambience loop, chop/gather thunks, beast
// growls and charges, craft chimes, drinking, healing and UI ticks. All
// audio starts only after the first user gesture (browser autoplay rule);
// the M key mutes.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambience = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  function startAmbience() {
    if (!ctx || ambience) return;
    // A slow wind pad: two detuned sines + a low drum pulse every 2 seconds.
    const padGain = ctx.createGain();
    padGain.gain.value = 0.05;
    padGain.connect(master);
    for (const f of [110, 164.8, 220.5]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      osc.connect(padGain);
      osc.start();
    }
    ambience = setInterval(() => {
      if (!muted) tone(55, 0.5, 'sine', 0.12, 40);
    }, 2000);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
      startAmbience();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    chop() { noise(0.09, 0.35, 900); tone(180, 0.08, 'triangle', 0.2, 90); },
    gather() { tone(660, 0.12, 'sine', 0.22, 880); tone(990, 0.1, 'sine', 0.12, 1180); },
    eat() { tone(520, 0.09, 'sine', 0.2, 700); tone(700, 0.09, 'sine', 0.15, 900); },
    build() { noise(0.18, 0.3, 600); tone(220, 0.2, 'triangle', 0.25, 330); },
    hurt() { tone(160, 0.25, 'sawtooth', 0.25, 70); },
    wolfDie() { tone(300, 0.4, 'sawtooth', 0.2, 60); noise(0.3, 0.15, 500); },
    beastDie() { tone(260, 0.45, 'sawtooth', 0.22, 55); noise(0.35, 0.16, 480); },
    boarCharge() { tone(120, 0.5, 'sawtooth', 0.2, 210); noise(0.4, 0.18, 700); },
    craft() { tone(880, 0.1, 'triangle', 0.2, 1175); tone(1175, 0.14, 'triangle', 0.16, 1568); },
    drink() { tone(400, 0.2, 'sine', 0.16, 260); noise(0.18, 0.08, 1200); },
    heal() { tone(587, 0.22, 'sine', 0.16, 880); tone(880, 0.3, 'sine', 0.12, 1175); },
    beacon() { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'triangle', 0.2), i * 140)); noise(0.8, 0.12, 900); },
    growl() { tone(90, 0.7, 'sawtooth', 0.14, 55); tone(65, 0.7, 'square', 0.07, 45); },
    dawn() { tone(392, 0.5, 'sine', 0.18, 523); tone(523, 0.6, 'sine', 0.15, 659); },
    night() { tone(220, 0.8, 'sine', 0.16, 165); tone(110, 1.0, 'sine', 0.12, 82); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.2), i * 160)); },
    lose() { [330, 262, 196, 131].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.18), i * 200)); },
    click() { tone(800, 0.05, 'sine', 0.15); },
  };
}
