/* BriefReady — scroll-driven 3D story for "How it works".
 * One pinned CSS-3D stage; scroll progress is the timeline. Six chapters, each an ABSOLUTE scene state
 * (camera + every object), interpolated with a dwell so each state holds while its text is read.
 * Transforms + opacity only, rendered only while the section is on screen and only while moving. */
(function () {
  'use strict';
  const story = document.getElementById('story'); if (!story) return;
  const world = document.getElementById('sWorld'), stage = story.querySelector('.stage');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 6, chs = [...story.querySelectorAll('.s-chs .ch')];
  const $ = s => world.querySelector(s);
  const card = $('#sCard'), trays = { c: $('.s-tray.c'), u: $('.s-tray.u'), m: $('.s-tray.m') }, wall = $('.s-wall'), phone = $('.s-phone'), doc = $('.s-doc');
  const flash = document.createElement('i'); flash.className = 's-flash'; wall.appendChild(flash);

  // ---- chips (labels and quotes match what the real engine returns for this request) ----
  const CHIPS = [
    ['c1', 'c', 'Project type', '“website”'], ['c2', 'c', 'Feature', '“Order online”'],
    ['u1', 'u', 'Pages · list not final', '“Home, Menu”'], ['u2', 'u', 'Design', '“Modern”'], ['u3', 'u', 'Deadline · not a date', '“ASAP”'], ['u4', 'u', 'Budget · cap or estimate?', '“around 40k”'],
    ['m1', 'm', 'Content owner', 'To be confirmed'], ['m2', 'm', 'Definition of done', 'To be confirmed'], ['m3', 'm', 'Revisions', 'To be confirmed']];
  const QS = ['What is the latest date this must be live?', 'Who provides the text, photos and logo?', 'Is 40k your maximum, or an estimate?'];
  const mk = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; world.appendChild(d); return d; };
  const chipEl = CHIPS.map(([k, t, l, v]) => mk('s-chip ' + t, '<i>' + l + '</i><b>' + v + '</b>'));
  const fake = mk('s-chip f', '<i>Guess · no quote</i><b>“5 pages, launch 1 Jan”</b><s>✕ blocked by the firewall</s>');
  const qEl = QS.map(q => mk('s-q', q));
  // floor grid + drifting vague words live INSIDE the 3D world, so the camera moves them with real parallax
  const floor = mk('s-floor', '');
  const DUST = [['ASAP', -520, -260, -260], ['modern', 470, -300, -340], ['जल्दी चाहिए', -600, 120, -420], ['around 40k', 560, 170, -200], ['simple', -180, -380, -520], ['சீக்கிரம்', 250, -420, -600], ['সস্তা', -420, 330, -160], ['jaldi', 640, -60, -480], ['etc.', 60, 360, -380]];
  const dustEl = DUST.map(([w, x, y, z], n) => { const d = mk('s-dust notranslate', '<span style="--d:' + (n * .7).toFixed(1) + 's">' + w + '</span>'); d.style.transform = 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px) translate(-50%,-50%)'; return d; });
  // big ghost chapter numeral + a labelled progress rail (2D, outside the world)
  const ghost = document.createElement('div'); ghost.className = 's-num mono'; ghost.setAttribute('aria-hidden', 'true'); stage.appendChild(ghost);
  const NAMES = chs.map(c => ((c.querySelector('.kicker') || {}).textContent || '').replace(/^\d+\s*·\s*/, ''));
  const dots = document.getElementById('sDots'); dots.classList.add('s-rail'); const fill = document.createElement('i'); fill.className = 's-fill'; dots.appendChild(fill);
  for (let i = 0; i < N; i++) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Go to step ' + (i + 1) + (NAMES[i] ? ': ' + NAMES[i] : '')); b.tabIndex = -1; b.onclick = () => go(i); b.appendChild(Object.assign(document.createElement('span'), { className: 'mono', textContent: NAMES[i] || '' })); dots.appendChild(b); }

  // ---- maths ----
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const L = (a, b, f) => a + (b - a) * f, LA = (A, B, f) => A.map((v, i) => L(v, B[i], f));
  const at = (S, x, stagger) => { // sample an absolute per-chapter state list at story position x with a dwell
    const i = Math.min(N - 2, Math.floor(x)), loc = x - i;
    const f = RM ? (loc < .5 ? 0 : 1) : io(sm(.22 + (stagger || 0), .78 + (stagger || 0) * .3, loc));
    return LA(S[i], S[i + 1], f);
  };
  const T = (el, s) => { // s = [x,y,z,rx,ry,scale,opacity]
    const tr = 'translate3d(' + s[0].toFixed(1) + 'px,' + s[1].toFixed(1) + 'px,' + s[2].toFixed(1) + 'px) translate(-50%,-50%) rotateX(' + s[3].toFixed(2) + 'deg) rotateY(' + s[4].toFixed(2) + 'deg) scale(' + s[5].toFixed(3) + ')';
    if (el._t !== tr) { el.style.transform = tr; el._t = tr; }
    const o = s[6] < .01 ? '0' : s[6].toFixed(3); if (el._o !== o) { el.style.opacity = o; el._o = o; el.style.visibility = o === '0' ? 'hidden' : 'visible'; }
  };

  // ---- scene states (absolute; one row per chapter) ----
  const CAM = [ // focus x,y,z · rotX · rotY · dolly
    [0, -40, 0, 6, -14, 0], [0, -40, 0, 2, 12, 170], [0, 40, 0, 16, 0, -170], [-250, 90, 60, 10, -26, 40], [17, 40, 0, 8, 6, -330], [100, -10, 0, 2, -8, -20]];
  const CARD = [[0, -40, 0, 0, 0, 1, 1], [0, -40, 0, 0, 0, 1.05, 1], [0, -250, -160, 0, 0, .78, .5], [0, -250, -220, 0, 0, .7, .22], [-60, -260, -260, 0, 0, .6, 0], [0, -260, -300, 0, 0, .5, 0]];
  const TX = { c: -290, u: 0, m: 290 }, SHIFT = [0, 0, 0, 0, -140, -140];
  const trayS = k => [0, 1, 2, 3, 4, 5].map(c => {
    const x = TX[k] + SHIFT[c];
    return [[x, 520, -100, 30, 0, .9, 0], [x, 420, -60, 25, 0, .9, 0], [x, 110, 0, 0, 0, 1, 1], [x, 110, 0, 0, 0, 1, 1], [x, 110, 0, 0, 0, 1, .9], [x, 150, -220, 0, 0, .8, 0]][c];
  });
  const TRAY = { c: trayS('c'), u: trayS('u'), m: trayS('m') };
  const WALL = [[-290, 110, 140, 0, 0, 1, 0], [-290, 110, 140, 0, 0, 1, 0], [-290, 110, 150, 0, 0, 1, 0], [-290, 110, 150, 0, 0, 1, 1], [-430, 110, 150, 0, 0, 1, 0], [-430, 110, 150, 0, 0, 1, 0]];
  const PHONE = [[700, -40, 0, 0, -20, 1, 0], [700, -40, 0, 0, -20, 1, 0], [700, -40, 0, 0, -20, 1, 0], [660, -40, 0, 0, -20, 1, 0], [470, -30, 60, 0, -14, 1, 1], [330, -20, 40, 0, -10, .95, 1]];
  const DOC = [[-110, -10, -400, 0, 0, .9, 0], [-110, -10, -400, 0, 0, .9, 0], [-110, -10, -400, 0, 0, .9, 0], [-110, -10, -400, 0, 0, .9, 0], [-110, -10, -360, 0, 0, .9, 0], [-110, -10, 0, 0, 0, 1, 1]];
  const FLOOR = [[0, 330, -120, 90, 0, 1, .55], [0, 330, -120, 90, 0, 1, .7], [0, 380, -60, 90, 0, 1, .9], [-200, 380, 0, 90, 0, 1, .9], [100, 380, -60, 90, 0, 1, .75], [100, 400, -200, 90, 0, 1, .6]];
  let CHIP = [], Q = [];
  function layout() { // measured once per resize: where each quoted word sits inside the message card
    const cw = card.offsetWidth, chh = card.offsetHeight, off = {};
    card.querySelectorAll('span[data-k]').forEach(sp => { off[sp.dataset.k] = [sp.offsetLeft + sp.offsetWidth / 2 - cw / 2, sp.offsetTop + sp.offsetHeight / 2 - chh / 2]; });
    const slot = { c: 0, u: 0, m: 0 }, FAN = Object.keys(off).sort((p, q) => (off[p][1] - off[q][1]) || (off[p][0] - off[q][0]));
    CHIP = CHIPS.map(([k, t], n) => {
      const o = off[k] || [0, 0], si = slot[t]++, rows = [];
      const inCard = (sc, z, op) => [o[0] * sc, -40 + o[1] * sc, z, 0, 0, op ? .92 : .62, op];
      const inTray = c => [TX[t] + SHIFT[c], 17 + si * 56, 14, 0, 0, 1, 1];
      const inDoc = [-177, -172 + n * 46, 10, 0, 0, .92, 1];
      if (t === 'm') { const hid = [TX.m, 60 + si * 56, -120, 0, 0, .6, 0]; rows.push(hid, hid); }
      else { const j = FAN.indexOf(k); rows.push(inCard(1, 0, 0), [(j % 3 - 1) * 250, j < 3 ? -215 : 130, 90, 0, 0, 1, 1]); }
      rows.push(inTray(2), inTray(3), inTray(4), inDoc);
      return rows;
    });
    const src = [CHIP[4], CHIP[6], CHIP[5]]; // deadline · content owner · budget
    Q = QS.map((_, n) => { const s3 = src[n][3], h = [s3[0], s3[1], s3[2], 0, 0, .7, 0]; return [h, h, h, h, [470, -170 + n * 82, 72, 0, -14, 1, 1], [330, -165 + n * 82, 52, 0, -10, .95, 1]]; });
    scaleW = innerWidth <= 900 ? Math.min(stage.clientWidth / 720, stage.clientHeight / 620) : Math.min(stage.clientWidth / 1000, stage.clientHeight / 800, 1.15);
    dirty = true;
  }

  // ---- render ----
  let target = 0, cur = 0, scaleW = .6, dirty = true, inView = false, raf = 0, last = 0, onCh = -1, mx = 0, mxT = 0;
  function readScroll() { const r = story.getBoundingClientRect(), span = r.height - innerHeight; target = clamp(-r.top / Math.max(1, span)) * (N - 1); }
  function render(x) {
    const c = at(CAM, x);
    world.style.transform = 'scale3d(' + scaleW.toFixed(3) + ',' + scaleW.toFixed(3) + ',' + scaleW.toFixed(3) + ') translateZ(' + c[5].toFixed(1) + 'px) rotateX(' + (-c[3]).toFixed(2) + 'deg) rotateY(' + (c[4] + mx * 5).toFixed(2) + 'deg) translate3d(' + (-c[0]).toFixed(1) + 'px,' + (-c[1]).toFixed(1) + 'px,' + (-c[2]).toFixed(1) + 'px)';
    T(card, at(CARD, x)); T(floor, at(FLOOR, x));
    const pf = (x / (N - 1)).toFixed(3); if (fill._p !== pf) { fill._p = pf; fill.style.transform = 'scaleY(' + pf + ')'; } for (const k in trays) T(trays[k], at(TRAY[k], x)); T(wall, at(WALL, x)); T(phone, at(PHONE, x)); T(doc, at(DOC, x));
    chipEl.forEach((el, n) => T(el, at(CHIP[n], x, n * .012)));
    qEl.forEach((el, n) => T(el, at(Q[n], x, n * .03)));
    // the firewall beat: a guess flies at the wall, bounces off, and stays rejected while you read
    const a = sm(2.45, 2.92, x), b = sm(2.92, 3.02, x), out = sm(3.4, 3.62, x);
    const hitP = [-290, 30, 232], startP = [-720, -150, 300], restP = [-450, -30, 300];
    const p = b > 0 ? LA(hitP, restP, io(b)) : LA(startP, hitP, a * a);
    T(fake, [p[0], p[1], p[2], 0, b > 0 ? -8 * b : 0, 1, x < 2.45 ? 0 : clamp(a * 4) * (1 - out)]);
    const fl = (1 - sm(2.95, 3.25, x)) * sm(2.86, 2.93, x); if (flash._o !== fl.toFixed(2)) { flash.style.opacity = flash._o = fl.toFixed(2); }
    phone.style.setProperty('--ok', sm(4.45, 4.85, x).toFixed(2)); doc.style.setProperty('--seal', sm(4.6, 4.95, x).toFixed(2));
    story.classList.toggle('lit2', x > .45);
    const ch = Math.round(x); if (ch !== onCh) { onCh = ch; chs.forEach((e, i) => e.classList.toggle('on', i === ch)); [...dots.querySelectorAll('button')].forEach((d, i) => { d.classList.toggle('on', i === ch); d.classList.toggle('done', i < ch); });
      ghost.classList.remove('swap'); void ghost.offsetWidth; ghost.textContent = String(ch + 1).padStart(2, '0'); ghost.classList.add('swap');
      story.dataset.ch = ch; dustEl.forEach(d => d.classList.toggle('gone', ch >= 2)); }
  }
  function tick(now) {
    raf = 0; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    if (dirty) { readScroll(); dirty = false; }
    const k = RM ? 1 : 1 - Math.exp(-dt * 7.5); cur += (target - cur) * k; mx += (mxT - mx) * k;
    if (Math.abs(target - cur) < .0004) cur = target;
    render(cur);
    if (inView && (cur !== target || Math.abs(mxT - mx) > .002)) raf = requestAnimationFrame(tick); else last = 0;
  }
  const kick = () => { if (!raf && inView) raf = requestAnimationFrame(tick); };
  addEventListener('scroll', () => { dirty = true; kick(); }, { passive: true });
  addEventListener('resize', () => { layout(); kick(); });
  if (matchMedia('(hover:hover)').matches && !RM) stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); mxT = (e.clientX - r.left) / r.width - .5; kick(); }, { passive: true });
  new IntersectionObserver(es => es.forEach(e => {
    inView = e.isIntersecting; window.SS3D && window.SS3D.pause && window.SS3D.pause(inView && e.intersectionRatio > .6);
    if (inView) { dirty = true; kick(); }
  }), { threshold: [0, .6, 1] }).observe(stage);
  function go(i) { const span = story.offsetHeight - innerHeight; scrollTo({ top: story.getBoundingClientRect().top + scrollY + span * i / (N - 1), behavior: RM ? 'auto' : 'smooth' }); }
  const init = () => { layout(); readScroll(); cur = target; render(cur); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); init();
  window.BRStory = { go, state: () => ({ cur, target }) };
})();
