(() => {
  const $ = id => document.getElementById(id);
  const home = $('home'), darshan = $('darshan');
  let viewer = null, current = null, toastTimer = 0, seq = [], running = false;

  // ---------- home ----------
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const badge = t => !t.pano ? 'भगवान के दर्शन · Deity' : t.full ? '360°' : t.god ? 'मंदिर + भगवान के दर्शन' : 'मंदिर · Temple view';
  $('grid').innerHTML = TEMPLES.map(t => `
    <button class="card" type="button" data-id="${t.id}">
      <div class="ph"><img src="thumbs/${t.id}.jpg" alt="${esc(t.en)}" loading="lazy"><span class="badge">${badge(t)}</span></div>
      <div class="tx">
        <h3>${esc(t.hi)}</h3>
        <div class="en" lang="en">${esc(t.en)}</div>
        <div class="meta">${esc(t.placeHi)} · <span lang="en">${esc(t.placeEn)}</span></div>
      </div>
      <div class="go">दर्शन करें <small lang="en">Enter</small></div>
    </button>`).join('');
  $('creditlist').innerHTML = TEMPLES.map(t =>
    (t.god ? `<li>${esc(t.god.en)}: <a href="${esc(t.god.credit.url)}" target="_blank" rel="noopener">photo by ${esc(t.god.credit.author)}</a>, ${esc(t.god.credit.license)}${t.god.credit.src ? '' : ', via Wikimedia Commons'}${t.god.what ? ' (' + esc(t.god.what) + ')' : ''}</li>` : '') +
    (!t.pano ? '' : `<li>${esc(t.en)}: <a href="${esc(t.credit.url)}" target="_blank" rel="noopener">photo by ${esc(t.credit.author)}</a>, ${esc(t.credit.license)}${t.credit.src ? '' : ', via Wikimedia Commons'}${t.credit.note ? ' (' + esc(t.credit.note) + ')' : ''}</li>`)).join('');
  $('grid').addEventListener('click', e => {
    const card = e.target.closest('.card');
    if (card) { Sound.unlock(); location.hash = card.dataset.id; }
  });

  // ---------- puja actions ----------
  const ACTS = [
    { id: 'bell', ic: 'bell', hi: 'घंटी', en: 'Ring bell', run: ringBell },
    { id: 'diya', ic: 'diya', hi: 'दीया', en: 'Light diya', run: diya },
    { id: 'dhoop', ic: 'dhoop', hi: 'धूप', en: 'Incense', run: dhoop },
    { id: 'jal', ic: 'jal', hi: 'जल', en: 'Offer water', run: jal },
    { id: 'phool', ic: 'phool', hi: 'फूल', en: 'Flowers', run: flowers },
    { id: 'aarti', ic: 'aarti', hi: 'आरती', en: 'Aarti', run: aarti },
    { id: 'prasad', ic: 'prasad', hi: 'प्रसाद', en: 'Prasad', run: prasad },
    { id: 'shankh', ic: 'shankh', hi: 'शंख', en: 'Conch', run: shankh }
  ];
  $('acts').innerHTML = ACTS.map(a =>
    `<button class="act" type="button" data-act="${a.id}"><img class="ic" src="icons/${a.ic}.jpg" alt="">${a.hi}<small lang="en">${a.en}</small></button>`).join('');
  $('acts').addEventListener('click', e => {
    const b = e.target.closest('.act');
    if (!b) return;
    stopSequence();
    ACTS.find(a => a.id === b.dataset.act).run();
  });

  function toast(hi, en, ms = 2600) {
    const el = $('toast');
    el.innerHTML = esc(hi) + (en ? `<small lang="en">${esc(en)}</small>` : '');
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), ms);
  }
  function setView(god) {
    if (!current) return;
    god = !!current.god && (god || !current.pano);
    $('god').hidden = !god;
    $('stage').classList.toggle('godmode', god);
    $('v-god').setAttribute('aria-pressed', String(god));
    $('v-temple').setAttribute('aria-pressed', String(!god));
    const cr = god ? current.god.credit : current.credit;
    $('credit').textContent = 'Photo: ' + cr.author + ' · ' + cr.license + (god && current.god.what ? ' · ' + current.god.what : '');
    $('credit').href = cr.url;
    if (god) $('loading').hidden = true;
    if (god) fitGod();
  }
  // Fill the screen with the deity photo when its shape is close to the screen's; otherwise show all of it.
  function fitGod() {
    const im = $('god-img'), st = $('stage').getBoundingClientRect();
    if (!im.naturalWidth || !st.height) return;
    const k = (im.naturalWidth / im.naturalHeight) / (st.width / st.height);
    im.classList.toggle('fill', k > 0.62 && k < 1.6);
  }
  $('god-img').addEventListener('load', fitGod);
  window.addEventListener('resize', fitGod);
  $('v-god').addEventListener('click', () => setView(true));
  $('v-temple').addEventListener('click', () => { setView(false); if (viewer) { try { viewer.resize(); } catch (e) {} } });
  function faceTemple() {
    if (viewer && current && $('god').hidden) { try { viewer.lookAt(current.pitch || 0, current.yaw || 0, current.hfov || 95, 900); } catch (e) {} }
  }

  function ringBell() {
    Sound.bigBell();
    const b = $('bell');
    b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring');
  }
  function diya() {
    Sound.strike();
    if (Puja.lightDiya()) toast('दीया जलाया', 'Diya lit');
    else toast('सभी दीये जल रहे हैं', 'All the diyas are lit');
  }
  function dhoop() { Sound.strike(); Puja.lightDhoop(); toast('धूप-अगरबत्ती अर्पित', 'Incense offered'); }
  function jal() {
    faceTemple(); Sound.water(5); Puja.pourJal(5000);
    toast(current && current.shiva ? 'जल अभिषेक' : 'जल अर्पित', current && current.shiva ? 'Water poured on the Shivling' : 'Water offered', 4200);
  }
  function flowers() { faceTemple(); Sound.chime(880); Puja.offerFlowers(); toast('पुष्प अर्पित', 'Flowers offered'); }
  function prasad() { Sound.chime(660); Puja.offerPrasad(); toast('प्रसाद अर्पित', 'Prasad offered'); }
  function shankh() { Sound.shankh(); toast(current ? current.jaiHi : 'जय हो', current ? current.jaiEn : '', 4200); }
  function aarti(onDone) {
    if (Puja.aartiOn) return;
    faceTemple(); Sound.aartiStart();
    Puja.startAarti(7,
      n => toast('आरती  ' + n + ' / 7', 'Aarti, round ' + n + ' of 7', 3200),
      () => {
        Sound.aartiStop(); Sound.bigBell();
        toast('आरती संपन्न', 'Aarti complete', 3500);
        if (typeof onDone === 'function') onDone();
      });
  }

  // ---------- full puja, one tap ----------
  function setRunning(on) {
    running = on;
    $('full').classList.toggle('running', on);
    $('full-label').textContent = on ? 'पूजा रोकें' : 'पूरी पूजा करें';
    $('full-en').textContent = on ? 'Stop the puja' : 'Do the full puja';
  }
  function stopSequence() {
    seq.forEach(clearTimeout); seq = [];
    if (running) { Puja.stopAarti(); Sound.aartiStop(); setRunning(false); }
  }
  function fullPuja() {
    if (running) { stopSequence(); return; }
    setRunning(true);
    const at = (ms, fn) => seq.push(setTimeout(fn, ms));
    at(0, ringBell);
    at(2200, diya);
    at(4600, dhoop);
    at(7200, jal);
    at(13000, flowers);
    at(16500, () => aarti(() => {
      at(2500, prasad);
      at(5500, flowers);
      at(8000, () => { shankh(); setRunning(false); seq = []; });
    }));
  }
  $('full').addEventListener('click', fullPuja);
  $('bell').addEventListener('click', () => { stopSequence(); ringBell(); });

  // ---------- look controls ----------
  const hideHint = () => $('hint').classList.add('off');
  const turn = d => { hideHint(); if (viewer) { try { viewer.setYaw(viewer.getYaw() + d, 600); } catch (e) {} } };
  const zoom = d => { if (viewer) { try { viewer.setHfov(viewer.getHfov() + d, 400); } catch (e) {} } };
  $('left').addEventListener('click', () => turn(-35));
  $('right').addEventListener('click', () => turn(35));
  $('zin').addEventListener('click', () => zoom(-18));
  $('zout').addEventListener('click', () => zoom(18));
  $('face').addEventListener('click', faceTemple);
  $('stage').addEventListener('pointerdown', e => { if (e.target.closest('#pano')) hideHint(); });

  $('mute').addEventListener('click', () => {
    const m = !Sound.muted;
    Sound.setMuted(m);
    $('mute').setAttribute('aria-pressed', String(m));
    $('mute-ico').textContent = m ? 'ध्वनि बंद' : 'ध्वनि चालू';
    $('mute-en').textContent = m ? 'Sound off' : 'Sound on';
  });
  $('back').addEventListener('click', () => { location.hash = ''; });

  // ---------- open / close a temple ----------
  function closeTemple() {
    stopSequence(); Sound.aartiStop(); Puja.clear();
    if (viewer) { try { viewer.destroy(); } catch (e) {} viewer = null; }
    current = null;
    darshan.hidden = true; home.hidden = false;
    document.title = 'Mandir Darshan 360';
  }
  function openTemple(t) {
    if (viewer) { try { viewer.destroy(); } catch (e) {} viewer = null; }
    stopSequence(); Puja.clear();
    current = t;
    home.hidden = true; darshan.hidden = false;
    $('t-hi').textContent = t.hi;
    $('t-en').textContent = t.en + ', ' + t.placeEn;
    $('views').hidden = !(t.god && t.pano);
    if (t.god) { $('god-img').src = t.god.img; $('god-img').alt = t.god.en; $('god-bg').style.backgroundImage = 'url("' + t.god.img + '")'; }
    setView(true);
    $('hint').classList.remove('off');
    $('loading').hidden = false;
    $('loading').innerHTML = 'दर्शन खुल रहे हैं…<small lang="en">Opening the view…</small>';
    Puja.init($('fx'));
    const cfg = {
      type: 'equirectangular', panorama: t.pano, autoLoad: true, showControls: false,
      yaw: t.yaw || 0, pitch: t.pitch || 0, hfov: t.hfov || 95, minHfov: 40, maxHfov: 110,
      friction: 0.2, keyboardZoom: false
    };
    if (!t.full) {
      // Never zoom out past the edges of a wide photo, whatever the screen shape.
      const st = $('stage').getBoundingClientRect(), rad = Math.PI / 180;
      const fit = 2 * Math.atan(Math.tan(t.vaov * 0.94 / 2 * rad) * st.width / Math.max(1, st.height)) / rad;
      cfg.maxHfov = Math.max(20, Math.min(t.haov * 0.96, fit, 110));
      cfg.minHfov = Math.min(30, cfg.maxHfov * 0.5);
      cfg.hfov = cfg.maxHfov;
      t.hfov = cfg.hfov;
      cfg.haov = t.haov; cfg.vaov = t.vaov; cfg.vOffset = t.vOffset || 0;
      cfg.minYaw = -t.haov / 2; cfg.maxYaw = t.haov / 2;
      cfg.minPitch = (t.vOffset || 0) - t.vaov / 2; cfg.maxPitch = (t.vOffset || 0) + t.vaov / 2;
      cfg.backgroundColor = [0.08, 0.03, 0.02];
    }
    if (!t.pano) { toast(t.jaiHi, t.jaiEn, 3600); setTimeout(Puja.resize, 60); return; }
    try {
      viewer = pannellum.viewer('pano', cfg);
      viewer.on('load', () => {
        $('loading').hidden = true;
        if (current !== t) return;
        toast(t.jaiHi, t.jaiEn, 3600);
        setTimeout(hideHint, 9000);
      });
      viewer.on('error', () => {
        $('loading').innerHTML = 'यह दृश्य नहीं खुल सका। कृपया दोबारा कोशिश करें।<small lang="en">This view could not open. Go back and try again.</small>';
      });
    } catch (e) {
      $('loading').innerHTML = 'यह दृश्य इस फ़ोन पर नहीं खुल सका।<small lang="en">This view could not open on this device.</small>';
    }
    setTimeout(Puja.resize, 60);
  }
  function route() {
    const id = location.hash.replace(/^#/, '');
    const t = TEMPLES.find(x => x.id === id);
    if (t) { if (current !== t) openTemple(t); } else if (!darshan.hidden || current) closeTemple();
  }
  window.addEventListener('hashchange', route);
  route();
})();
