/* BriefReady fx — shared UI layer: el() builder, reticle cursor, magnetic buttons,
 * scramble headings, toasts, hold-to-confirm, API client with offline fallback,
 * procedural audio (landing = real-sounding thunder/arcs, console = soft tonal blips). */
(function (root) {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LITE = (navigator.hardwareConcurrency || 8) <= 4;
  // append(a, null, b) would print the word "null": optional parts of a screen are skipped instead
  // a double click on an action button counts once: the second click within 0.7 s is dropped (steppers and toggles marked data-repeat are exempt)
  document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('button, input[type=submit], a.btn'); if (!b || b.closest('[data-repeat]') || b.matches('[data-repeat]')) return; const n = Date.now(), t = +b.dataset.lc || 0; if (n - t < 700) { e.stopImmediatePropagation(); e.preventDefault(); return; } b.dataset.lc = n; }, true);
  ['append', 'prepend'].forEach(fn => { const orig = Element.prototype[fn]; if (orig && !orig.__br) { const f = function (...a) { return orig.apply(this, a.filter(x => x != null && x !== false)); }; f.__br = true; Element.prototype[fn] = f; } });

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const k in (attrs || {})) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'style') n.style.cssText = v;
      else if (k === 'dataset') Object.assign(n.dataset, v); else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) n.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    return n;
  }

  // ---------- reticle cursor (own rAF, lerped) ----------
  function cursor() {
    if (matchMedia('(hover:none)').matches) return;
    document.body.classList.add('reticle');
    const c = el('div', { class: 'cur', 'aria-hidden': 'true' }, el('i')); document.body.appendChild(c);
    const lab = c.firstChild; let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, last = '';
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    document.addEventListener('pointerover', e => c.classList.toggle('big', !!e.target.closest('a,button,input,textarea,select,[role=button],.mag,label')));
    (function loop() {
      x += (tx - x) * (RM ? 1 : .28); y += (ty - y) * (RM ? 1 : .28);
      c.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      const s = String(Math.round(tx)).padStart(4, '0') + ' · ' + String(Math.round(ty)).padStart(4, '0'); if (s !== last) { lab.textContent = s; last = s; }
      requestAnimationFrame(loop);
    })();
    // keep the cursor the last child (always on top of late overlays)
    new MutationObserver(() => { if (document.body.lastElementChild !== c) document.body.appendChild(c); }).observe(document.body, { childList: true });
    root.FX.cursorEl = c;
  }

  // ---------- magnetic buttons ----------
  function magnetic() {
    if (RM || matchMedia('(hover:none)').matches) return;
    let rects = new Map(); const refresh = () => { rects = new Map(); document.querySelectorAll('.mag').forEach(b => rects.set(b, null)); };
    refresh(); addEventListener('resize', () => rects.forEach((v, k) => rects.set(k, null)));
    addEventListener('scroll', () => rects.forEach((v, k) => rects.set(k, null)), { passive: true });
    addEventListener('pointermove', e => {
      document.querySelectorAll('.mag').forEach(b => {
        let r = rects.get(b); if (!r) { b.style.transform = ''; r = b.getBoundingClientRect(); rects.set(b, r); }
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy);
        b.style.transform = d < 95 ? 'translate(' + dx * .22 + 'px,' + dy * .22 + 'px)' : '';
      });
    }, { passive: true });
  }

  // ---------- scramble / cipher-decode headings ----------
  const GLY = '0123456789ABCDEF#$%⚡/\\';
  function scramble(n) {
    const target = n.textContent; if (RM || !target.trim() || /[^\x00-\x7F]/.test(target)) return;
    let p = 0; clearInterval(n._sc);
    n._sc = setInterval(() => {
      p += 1.8; n.textContent = target.split('').map((ch, i) => i < p || ch === ' ' ? ch : GLY[(Math.random() * GLY.length) | 0]).join('');
      if (p >= target.length) { clearInterval(n._sc); n.textContent = target; }
    }, 22);
  }
  function scrambleOnView() {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { scramble(e.target); io.unobserve(e.target); } }), { threshold: .4 });
    document.querySelectorAll('[data-scramble]').forEach(n => io.observe(n));
  }

  // ---------- toasts ----------
  // One toast at a time: the rest wait in a queue (shown as "+N more"), so a burst of updates never covers the screen.
  let tbox, cur = null, more = null; const queue = [];
  function toast(msg, kind, ms) {
    if (!tbox) { tbox = el('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(tbox); }
    queue.push([msg, kind, ms]); if (queue.length > 12) queue.splice(0, queue.length - 12);
    if (!cur) next(); else badge();
  }
  function badge() {
    const n = queue.length;
    if (!n) { if (more) { more.remove(); more = null; } return; }
    if (!more) { more = el('button', { class: 'toast more', type: 'button', onclick: () => { queue.length = 0; badge(); document.dispatchEvent(new CustomEvent('br:toastmore')); } }); tbox.prepend(more); }
    more.textContent = '+' + n + ' more update' + (n === 1 ? '' : 's') + ' · show all';
  }
  function next() {
    const it = queue.shift(); badge(); if (!it) { cur = null; return; }
    const [msg, kind, ms] = it; const t = el('div', { class: 'toast ' + (kind || ''), text: msg }); cur = t; tbox.appendChild(t);
    let left = ms || Math.max(2200, 3800 - queue.length * 450), t0 = performance.now(), timer = 0;
    const go = () => { timer = setTimeout(() => { t.classList.add('out'); setTimeout(() => { t.remove(); next(); }, 380); }, left); };
    t.addEventListener('pointerenter', () => { clearTimeout(timer); left -= performance.now() - t0; });
    t.addEventListener('pointerleave', () => { t0 = performance.now(); go(); });
    go();
  }

  // ---------- hold-to-confirm (button or key) ----------
  function holdToConfirm(btn, onDone, ms) {
    ms = ms || 1000; let t0 = 0, raf = 0;
    const set = p => { btn.style.setProperty('--hp', p); if (root.FX.cursorEl) { root.FX.cursorEl.classList.toggle('hold', p > 0); root.FX.cursorEl.style.setProperty('--hp', p); } };
    const stop = () => { cancelAnimationFrame(raf); t0 = 0; set(0); };
    const tick = () => { const p = Math.min(100, (performance.now() - t0) / ms * 100); set(p); if (p >= 100) { stop(); onDone(); } else raf = requestAnimationFrame(tick); };
    const start = e => { if (e.button > 0) return; e.preventDefault(); t0 = performance.now(); raf = requestAnimationFrame(tick); };
    btn.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
    btn.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !t0) start(e); });
    btn.addEventListener('keyup', stop);
  }

  // ---------- API client (server when present, else offline mode) ----------
  let online = null;
  async function ping() {
    if (online !== null) return online;
    if (!/^https?:/.test(location.protocol)) return (online = false);
    try { const r = await fetch('api/health', { cache: 'no-store' }); const j = r.ok ? await r.json() : null; online = !!(j && j.app === 'briefready'); root.FX.health = j; }
    catch (e) { online = false; }
    return online;
  }
  async function api(path, body, method) {
    if (!(await ping())) throw new Error('offline');
    const h = { 'content-type': 'application/json' }; const tok = session() && session().token; if (tok) h.authorization = 'Bearer ' + tok;
    const r = await fetch('api/' + path, { method: method || (body ? 'POST' : 'GET'), headers: h, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || ('HTTP ' + r.status)); e.status = r.status; e.data = j; throw e; }
    return j;
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ss_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ss_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function session() { return store.get('session', null); }

  async function sha256(s) {
    if (crypto.subtle) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'fallback-' + (h >>> 0).toString(16);
  }

  // ---------- audio ----------
  let AC = null, master = null;
  const soundOn = () => store.get('sound', true);
  function ctx() {
    if (!AC) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .9; master.connect(AC.destination);
      document.addEventListener('visibilitychange', () => { if (document.hidden) AC.suspend(); else if (soundOn()) AC.resume(); }); }
    if (AC.state === 'suspended' && soundOn()) AC.resume().catch(() => {});
    return AC;
  }
  // seeded RNG so renders are repeatable
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Thunder: N-wave crack → tearing rip of micro-impulses → rolling rumble, centroid ~2 kHz falling to ~150 Hz, decorrelated per ear.
  function renderThunder(ac, seed, dur) {
    dur = dur || 4.2; const sr = ac.sampleRate, n = Math.floor(sr * dur), buf = ac.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const r = rng(seed * 7 + ch * 1013), d = buf.getChannelData(ch);
      const crackN = Math.floor(sr * .006), ripEnd = Math.floor(sr * .16), off = ch ? Math.floor(sr * .0009) : 0;
      for (let i = 0; i < crackN; i++) d[i + off] = (1 - 2 * i / crackN) * .95;
      for (let i = crackN; i < ripEnd; i++) if (r() < .35) d[i] += (r() * 2 - 1) * (1 - i / ripEnd) * .8;
      // rolls: overlapping swells
      const rolls = []; for (let k = 0; k < 7; k++) rolls.push([.12 + r() * (dur * .55), .35 + r() * 1.2, .35 + r() * .65]);
      let lp = 0, brown = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr; brown = (brown + (r() * 2 - 1) * .06) * .995;
        let env = Math.exp(-t * 1.1) * .55; for (const [at, len, a] of rolls) { const x = (t - at) / len; if (x > -0.3 && x < 1.6) env += a * Math.exp(-((x - .25) ** 2) * 6) * Math.exp(-t * .5); }
        const fc = 150 + 1850 * Math.exp(-t * 1.8); const a = 1 - Math.exp(-2 * Math.PI * fc / sr);
        lp += a * ((r() * 2 - 1) * .5 + brown * 4 - lp);
        d[i] += lp * env * 1.4;
        if (t < .5) d[i] += (r() * 2 - 1) * Math.max(0, .5 - t) * .25 * (r() < .2 ? 1 : 0);
      }
      let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] = d[i] / peak * .92 * (i > n - sr * .4 ? (n - i) / (sr * .4) : 1);
    }
    return buf;
  }
  // Electric arc: mains-hum harmonics gated by random breakdowns.
  function renderArc(ac, seed, dur) {
    dur = dur || .7; const sr = ac.sampleRate, n = Math.floor(sr * dur), buf = ac.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) { const r = rng(seed + ch * 99), d = buf.getChannelData(ch); let gate = 0, hold = 0;
      for (let i = 0; i < n; i++) { const t = i / sr; if (--hold <= 0) { gate = r() < .6 ? r() : 0; hold = Math.floor(sr * (.004 + r() * .03)); }
        let s = 0; for (let h = 1; h <= 9; h++) s += Math.sin(2 * Math.PI * 100 * h * t + h) / h; s = Math.sign(s) * Math.pow(Math.abs(s), .5);
        d[i] = (s * .35 + (r() * 2 - 1) * .45) * gate * Math.min(1, t * 40) * Math.min(1, (dur - t) * 6) * .6; } }
    return buf;
  }
  function impulse(ac, secs, decay) { const sr = ac.sampleRate, n = sr * secs, b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), r = rng(42 + c); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, decay); } return b; }
  const bank = {};
  function play(buf, at, gain, pan, dest) {
    const ac = ctx(); if (!ac || !soundOn()) return null; const s = ac.createBufferSource(); s.buffer = buf; const g = ac.createGain(); g.gain.value = gain == null ? 1 : gain;
    let node = g; if (ac.createStereoPanner && pan) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    s.connect(g); node.connect(dest || master); s.start(at || ac.currentTime); return s;
  }
  const SFX = {
    thunder(gain, at) { const ac = ctx(); if (!ac) return; bank.th = bank.th || [1, 2, 3].map(k => renderThunder(ac, k)); return play(bank.th[(Math.random() * 3) | 0], at, gain == null ? .8 : gain); },
    arc(gain, at) { const ac = ctx(); if (!ac) return; bank.arc = bank.arc || renderArc(ac, 7); return play(bank.arc, at, gain == null ? .35 : gain, (Math.random() - .5) * .8); },
    // console voice: soft tonal, pentatonic — deliberately unlike the landing
    tone(i, dur, type) { const ac = ctx(); if (!ac || !soundOn()) return; const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; const f = notes[((i % 6) + 6) % 6];
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(.08, ac.currentTime + .01); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + (dur || .25)); o.connect(g); g.connect(master); o.start(); o.stop(ac.currentTime + (dur || .25) + .05); },
    chord(arr) { arr.forEach((n, k) => setTimeout(() => SFX.tone(n, .6, 'triangle'), k * 70)); },
    impulse
  };
  function setSound(on) { store.set('sound', !!on); const ac = ctx(); if (ac) on ? ac.resume() : ac.suspend(); }

  root.FX = { el, cursor, magnetic, scramble, scrambleOnView, toast, holdToConfirm, api, ping, store, session, sha256, ctx, get master() { return master; }, SFX, rng, setSound, soundOn, RM, LITE,
    initAll() { cursor(); magnetic(); scrambleOnView(); } };
})(window);
