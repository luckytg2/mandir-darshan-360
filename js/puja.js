// Puja offerings shown on a canvas on top of the photo.
// Every item (flowers, diya, aarti thali, prasad) is cut out of a real photograph in items/.
const Puja = (() => {
  let cv, c, W = 0, H = 0, dpr = 1, raf = 0, last = 0, now = 0;
  const flowers = [], drops = [], smoke = [], diyas = [];
  let aarti = null, jal = null, dhoop = null, prasad = null;
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);

  const img = {};
  for (const n of ['marigold', 'rose', 'diya', 'thali', 'prasad']) {
    img[n] = new Image();
    img[n].onload = () => kick();
    img[n].src = 'items/' + n + '.png';
  }
  const ready = i => i.complete && i.naturalWidth > 0;
  function put(i, x, y, w, alpha = 1, rot = 0) {
    if (!ready(i)) return;
    const h = w * i.naturalHeight / i.naturalWidth;
    c.save(); c.globalAlpha = alpha; c.translate(x, y); if (rot) c.rotate(rot);
    c.drawImage(i, -w / 2, -h / 2, w, h);
    c.restore();
  }
  function glow(x, y, r, a) {
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,180,70,${a})`); g.addColorStop(1, 'rgba(255,140,40,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.restore();
  }
  const flicker = seed => 0.9 + 0.1 * Math.sin(now * 0.011 + seed) + 0.05 * Math.sin(now * 0.029 + seed * 2.1);
  const clock = () => performance.now();

  // ---------- offerings ----------
  function offerFlowers(n = 44) {
    const base = W * H > 500000 ? 1 : 0.74;
    for (let i = 0; i < n; i++) {
      flowers.push({
        x: rnd(W * 0.1, W * 0.9), y: rnd(-H * 0.5, -20), vx: rnd(-25, 25), vy: rnd(130, 240),
        rot: rnd(0, TAU), vr: rnd(-1.6, 1.6), size: rnd(34, 62) * base, kind: Math.random() < 0.72 ? 'marigold' : 'rose',
        sway: rnd(0, TAU), rest: 0, restY: H - rnd(14, Math.max(30, H * 0.11))
      });
    }
    while (flowers.length > 240) flowers.shift();
    kick();
  }
  function lightDiya() {
    if (diyas.length >= 7) return false;
    const i = diyas.length, side = i % 2 ? 1 : -1, step = Math.ceil(i / 2);
    diyas.push({ off: side * step, seed: rnd(0, 10) });
    kick(); return true;
  }
  function startAarti(rounds, onRound, onDone) { aarti = { t0: clock(), rounds, per: 3000, onRound, onDone, lastRound: -1 }; kick(); }
  function stopAarti() { aarti = null; }
  function pourJal(ms = 5000) { jal = { t0: clock(), len: ms }; kick(); }
  function lightDhoop(ms = 45000) { dhoop = { t0: clock(), len: ms }; kick(); }
  function offerPrasad(ms = 30000) { prasad = { t0: clock(), len: ms }; kick(); }

  // ---------- frame ----------
  function frame(ts) {
    raf = 0;
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts; now = ts;
    c.clearRect(0, 0, W, H);
    let busy = false;
    const unit = Math.max(0.7, Math.min(1.25, Math.min(W, H) / 560));

    // incense: thin sticks at lower left, smoke rising
    if (dhoop) {
      const left = dhoop.len - (now - dhoop.t0);
      if (left <= 0) dhoop = null;
      else {
        busy = true;
        const bx = W * 0.12, by = H - 6, s = 70 * unit, fade = Math.max(0, Math.min(1, left / 2500));
        c.globalAlpha = fade;
        [-0.16, 0.02, 0.2].forEach((a, i) => {
          const tx = bx + Math.sin(a) * s * 1.6, ty = by - Math.cos(a) * s * 1.6;
          const g = c.createLinearGradient(bx, by, tx, ty);
          g.addColorStop(0, '#8a5a2a'); g.addColorStop(0.35, '#4a3020'); g.addColorStop(1, '#2a1c14');
          c.strokeStyle = g; c.lineWidth = 2.2;
          c.beginPath(); c.moveTo(bx + i * 3, by); c.lineTo(tx, ty); c.stroke();
          c.fillStyle = '#ff7a2a'; c.beginPath(); c.arc(tx, ty, 2.4 + 0.6 * Math.sin(now * 0.01 + i), 0, TAU); c.fill();
          glow(tx, ty, 9, 0.5);
          if (Math.random() < 0.2 && fade === 1) smoke.push({ x: tx, y: ty, r: 3, a: 0.16, vx: rnd(-5, 5), ph: rnd(0, TAU) });
        });
        c.globalAlpha = 1;
      }
    }
    for (let i = smoke.length - 1; i >= 0; i--) {
      const p = smoke[i];
      p.y -= 44 * dt; p.x += (p.vx + Math.sin(now * 0.0016 + p.ph) * 18) * dt; p.r += 9 * dt; p.a -= 0.03 * dt;
      if (p.a <= 0) { smoke.splice(i, 1); continue; }
      const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(236,236,240,${p.a})`); g.addColorStop(1, 'rgba(236,236,240,0)');
      c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
      busy = true;
    }

    // prasad plate at lower right
    if (prasad) {
      const age = now - prasad.t0, left = prasad.len - age;
      if (left <= 0) prasad = null;
      else {
        busy = true;
        const w = 190 * unit, rise = Math.max(0, Math.min(1, age / 600));
        put(img.prasad, W - w * 0.56, H - w * 0.3 + (1 - rise) * 140, w, Math.max(0, Math.min(1, left / 1500)));
      }
    }

    // flowers
    for (let i = flowers.length - 1; i >= 0; i--) {
      const f = flowers[i];
      let alpha = 1;
      if (!f.rest) {
        f.sway += dt * 2.4;
        f.x += (f.vx + Math.sin(f.sway) * 36) * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
        if (f.y >= f.restY) { f.y = f.restY; f.rest = now; }
        busy = true;
      } else {
        const age = now - f.rest;
        if (age > 40000) { flowers.splice(i, 1); continue; }
        if (age > 36000) { alpha = 1 - (age - 36000) / 4000; busy = true; }
      }
      put(img[f.kind], f.x, f.y, f.size, alpha, f.rot);
    }

    // diyas along the bottom, centre outward
    if (diyas.length) {
      busy = true;
      const w = 104 * unit, gap = Math.min(w * 0.92, W / 7.6);
      for (const d of diyas) {
        const x = W / 2 + d.off * gap, y = H - w * 0.26, f = flicker(d.seed);
        glow(x, y - w * 0.12, w * 0.75, 0.3 * f);
        put(img.diya, x, y, w, 0.88 + 0.12 * f);
      }
    }

    // water poured from above
    if (jal) {
      const age = now - jal.t0;
      if (age > jal.len + 1200) jal = null;
      else {
        busy = true;
        if (age < jal.len) for (let i = 0; i < 6; i++) drops.push({ x: W / 2 + rnd(-7, 7), y: -10, vx: rnd(-8, 8), vy: rnd(380, 520), l: rnd(16, 34) });
      }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.vy += 700 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y > H * 0.8) {
        drops.splice(i, 1);
        if (Math.random() < 0.35) { c.strokeStyle = 'rgba(215,240,255,.6)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(d.x + rnd(-14, 14), H * 0.8, rnd(8, 24), rnd(2, 5), 0, 0, TAU); c.stroke(); }
        continue;
      }
      c.strokeStyle = 'rgba(210,238,255,.7)'; c.lineWidth = 2.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x, d.y - d.l); c.stroke();
      c.lineCap = 'butt';
      busy = true;
    }

    // aarti: the plate of lamps moves clockwise in front of the deity
    if (aarti) {
      busy = true;
      const prog = Math.max(0, (now - aarti.t0) / aarti.per), round = Math.floor(prog);
      if (round !== aarti.lastRound && round < aarti.rounds) { aarti.lastRound = round; aarti.onRound && aarti.onRound(round + 1); }
      if (prog >= aarti.rounds) { const done = aarti.onDone; aarti = null; done && done(); }
      else {
        const a = -Math.PI / 2 + prog * TAU, R = Math.min(W * 0.26, H * 0.2), ease = Math.min(1, prog * 3);
        const x = W / 2 + Math.cos(a) * R * 1.25 * ease, y = H * 0.54 + Math.sin(a) * R * ease, w = 230 * unit;
        glow(x, y - w * 0.05, w * 0.95, 0.34 * flicker(1));
        put(img.thali, x, y, w);
      }
    }

    if (busy) kick();
  }
  function kick() { if (!raf && cv) raf = requestAnimationFrame(frame); }

  function resize() {
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const oldH = H;
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (oldH && oldH !== H) for (const f of flowers) { f.restY += H - oldH; if (f.rest) f.y = f.restY; }
    kick();
  }

  function init(canvas) {
    if (cv) { resize(); return; }
    cv = canvas; c = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
  }
  function clear() {
    flowers.length = drops.length = smoke.length = diyas.length = 0;
    aarti = jal = dhoop = prasad = null;
    if (c) c.clearRect(0, 0, W, H);
  }

  return { init, resize, clear, offerFlowers, lightDiya, startAarti, stopAarti, pourJal, lightDhoop, offerPrasad, get aartiOn() { return !!aarti; } };
})();
