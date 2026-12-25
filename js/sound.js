// All puja sounds are made in the browser with Web Audio. No audio files.
const Sound = (() => {
  let ac = null, master = null, muted = false, noiseBuf = null;
  const timers = new Set();

  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = muted ? 0 : 0.9;
        master.connect(ac.destination);
      } catch (e) { ac = null; return null; }
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }

  function noise() {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    return s;
  }

  // A struck bell: a few inharmonic partials, each fading at its own rate.
  function bell(freq = 620, vol = 0.5, len = 3.2, when = 0) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + when;
    const parts = [[0.5, 0.5, 1.0], [1, 1, 0.9], [1.19, 0.5, 0.7], [1.56, 0.35, 0.55], [2, 0.55, 0.5], [2.51, 0.3, 0.35], [2.66, 0.25, 0.3], [3.01, 0.2, 0.22], [4.1, 0.14, 0.15]];
    for (const [ratio, amp, life] of parts) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = freq * ratio;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * amp * 0.4, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len * life);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + len * life + 0.05);
    }
  }

  const bigBell = () => bell(590, 0.75, 4.2);
  const ghanti = (when = 0) => bell(1650, 0.3, 0.9, when);

  // Small hand cymbals: a short bright ring.
  function manjira(when = 0) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + when;
    for (const f of [3100, 4630, 6220]) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.4);
    }
  }

  // Conch: a long reedy note that swells, rises slightly and fades.
  function shankh() {
    const a = ctx(); if (!a) return;
    const t = a.currentTime, len = 4.2;
    const out = a.createGain(), lp = a.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(1500, t + 1.2);
    lp.frequency.linearRampToValueAtTime(900, t + len);
    lp.Q.value = 2.5;
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.42, t + 0.9);
    out.gain.setValueAtTime(0.42, t + len - 1.1);
    out.gain.exponentialRampToValueAtTime(0.0001, t + len);
    lp.connect(out); out.connect(master);
    const lfo = a.createOscillator(), lg = a.createGain();
    lfo.frequency.value = 5.2; lg.gain.value = 3;
    lfo.connect(lg); lfo.start(t); lfo.stop(t + len);
    for (const [mult, type, amp] of [[1, 'sawtooth', 0.5], [2, 'sine', 0.25], [1.003, 'sawtooth', 0.3]]) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(285 * mult, t);
      o.frequency.linearRampToValueAtTime(312 * mult, t + 0.8);
      o.frequency.setValueAtTime(312 * mult, t + len - 0.6);
      o.frequency.linearRampToValueAtTime(300 * mult, t + len);
      lg.connect(o.frequency);
      g.gain.value = amp;
      o.connect(g); g.connect(lp);
      o.start(t); o.stop(t + len + 0.05);
    }
    const n = noise(), ng = a.createGain();
    ng.gain.value = 0.05; n.connect(ng); ng.connect(lp);
    n.start(t); n.stop(t + len);
  }

  // Pouring water: band-passed noise with a wobbling filter.
  function water(len = 5) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime;
    const n = noise(), bp = a.createBiquadFilter(), g = a.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.9;
    const lfo = a.createOscillator(), lg = a.createGain();
    lfo.frequency.value = 9; lg.gain.value = 700;
    lfo.connect(lg); lg.connect(bp.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.5);
    g.gain.setValueAtTime(0.16, t + len - 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(bp); bp.connect(g); g.connect(master);
    n.start(t); lfo.start(t); n.stop(t + len); lfo.stop(t + len);
  }

  // A soft match-strike for lighting a diya or incense.
  function strike() {
    const a = ctx(); if (!a) return;
    const t = a.currentTime;
    const n = noise(), hp = a.createBiquadFilter(), g = a.createGain();
    hp.type = 'highpass'; hp.frequency.value = 3000;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    n.connect(hp); hp.connect(g); g.connect(master);
    n.start(t); n.stop(t + 0.55);
  }

  // Soft pluck for flowers and prasad.
  function chime(freq = 880) {
    const a = ctx(); if (!a) return;
    [1, 1.5, 2].forEach((m, i) => bell(freq * m, 0.14, 1.1, i * 0.09));
  }

  // Aarti rhythm: hand bell and cymbals in a steady beat, with the big bell now and then.
  let aartiTimer = null;
  function aartiStart() {
    if (!ctx()) return;
    aartiStop();
    let beat = 0;
    const tick = () => {
      ghanti(); ghanti(0.21);
      if (beat % 2 === 0) manjira(); else { manjira(); manjira(0.21); }
      if (beat % 8 === 0) bell(590, 0.5, 3.5);
      beat++;
    };
    tick();
    aartiTimer = setInterval(tick, 420);
  }
  function aartiStop() { if (aartiTimer) { clearInterval(aartiTimer); aartiTimer = null; } }

  function setMuted(m) {
    muted = m;
    if (master && ac) master.gain.setTargetAtTime(m ? 0 : 0.9, ac.currentTime, 0.05);
  }

  return { unlock: ctx, bigBell, ghanti, shankh, water, strike, chime, aartiStart, aartiStop, setMuted, get muted() { return muted; } };
})();
