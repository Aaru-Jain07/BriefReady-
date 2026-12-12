/* BriefReady sign-in — a living storm scene that reacts to the cursor AND to typing.
 * Server auth when online (PBKDF2, hashed sessions, emailed reset codes, phone OTP, OAuth);
 * offline: on-device accounts (PBKDF2 in the browser) with clearly labelled demo codes. */
(function () {
  'use strict';
  const { el, api, ping, store, SFX, RM } = window.FX; const I = window.I18N; const t = I.t;
  I.init(); I.bindSelect(document.getElementById('langSel')); FX.magnetic();

  // ================= THE SCENE: the brief desk =================
  // Messy client requests float as paper cards. Your cursor is a clarity lens: under it every card shows
  // what is confirmed (green), vague (amber) and hedged. Typing tidies the desk — as the form fills, the
  // chaos of cards lines up into an ordered stack, each keystroke inks a glyph and stamps the nearest card.
  const E = window.SpecEngine;
  const cv = document.getElementById('scene'), g = cv.getContext('2d'); let W, H, dpr = Math.min(devicePixelRatio || 1, 1.5);
  const S = { mx: innerWidth * .7, my: innerHeight * .4, lx: innerWidth * .7, ly: innerHeight * .4, order: 0, orderT: 0, strength: 0, valid: 0, ink: [], stamps: [], beams: 0, done: 0 };
  const COLS = { c: '#3ddc97', v: '#ff9f43', u: '#ff9f43' };
  let cards = [];
  function layoutCard(text, w) {
    const r = E.analyze(text); const marks = [];
    r.vague.forEach(v => marks.push([v.start, v.end, 'v'])); r.items.filter(i => i.quote && i.status === 'confirmed').forEach(i => marks.push([i.quote.start, i.quote.end, 'c']));
    const kind = i => { const m = marks.find(m => i >= m[0] && i < m[1]); return m ? m[2] : null; };
    g.font = '13px "Space Grotesk", sans-serif'; const lines = []; let line = [], lw = 0, pos = 0;
    for (const word of text.split(/(\s+)/)) { const ww = g.measureText(word).width; if (lw + ww > w - 28 && line.length && word.trim()) { lines.push(line); line = []; lw = 0; } if (!(line.length === 0 && !word.trim())) { line.push({ t: word, x: lw, k: kind(pos), w: ww }); lw += ww; } pos += word.length; }
    if (line.length) lines.push(line); return { lines: lines.slice(0, 4), clarity: r.scores.clarity };
  }
  function makeCards() {
    const n = W < 700 ? 6 : 10; cards = [];
    for (let i = 0; i < n; i++) { const w = 230 + Math.random() * 60; const L = layoutCard(E.randomRequest(Date.now() + i * 104729), w);
      cards.push({ w, h: 34 + L.lines.length * 19, L, z: .5 + Math.random() * .7, x: Math.random() * W, y: Math.random() * H, rot: (Math.random() - .5) * .5, vx: (Math.random() - .5) * 12, vy: (Math.random() - .5) * 8, stamp: null, slot: i }); }
  }
  function resize() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); makeCards(); }
  resize(); addEventListener('resize', resize);
  addEventListener('pointermove', e => { S.mx = e.clientX; S.my = e.clientY; }, { passive: true });
  function ordered(c) { // tidy slots in two columns beside the auth card
    const auth = document.getElementById('auth').getBoundingClientRect(); const left = c.slot % 2 === 0, row = Math.floor(c.slot / 2), rows = Math.ceil(cards.length / 2);
    const colX = left ? Math.max(20, auth.left - c.w - 40) : Math.min(W - c.w - 20, auth.right + 40); return { x: W < 900 ? 20 + (c.slot % 3) * (W / 3) : colX, y: 70 + row * Math.max(118, (H - 110) / rows), rot: 0 };
  }
  function nearestCard(x, y) { let b = null, d = 1e9; for (const c of cards) { const dd = Math.hypot(c.x + c.w / 2 - x, c.y + c.h / 2 - y); if (dd < d) { d = dd; b = c; } } return b; }
  function recompute() { const f = [...document.querySelectorAll('#views input')]; if (!f.length) return; const filled = f.filter(i => i.value.trim().length > (i.type === 'password' ? 7 : 1)).length; S.orderT = Math.min(1, (filled / f.length) * .8 + S.strength * .2); }
  document.addEventListener('input', e => {
    if (e.target.tagName !== 'INPUT') return; recompute(); const r = e.target.getBoundingClientRect(); const x = r.left + Math.min(r.width - 12, 14 + e.target.value.length * 8.2 % (r.width - 24)), y = r.top + r.height / 2;
    const ch = e.target.type === 'password' ? '•' : (e.data || '').slice(-1) || '✓'; const c = nearestCard(x, y - 200);
    S.ink.push({ x, y, ch, tx: c ? c.x + c.w / 2 : x, ty: c ? c.y + c.h / 2 : y - 200, t: 0 });
    if (c && Math.random() < .5) c.stamp = { kind: e.target.type === 'email' && /@.+\./.test(e.target.value) ? 'c' : ['c', 'u', 'v'][(Math.random() * 3) | 0], t: 0 };
    S.beams = 1; SFX.tone(e.target.value.length % 6, .06);
  });
  document.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') { S.beams = 1; recompute(); } });
  let last = performance.now(), T = 0;
  function card(c, lens) {
    g.save(); g.translate(c.x + c.w / 2, c.y + c.h / 2); g.rotate(c.rot); g.translate(-c.w / 2, -c.h / 2);
    g.fillStyle = lens ? '#25221b' : 'rgba(30,27,22,' + (.55 + c.z * .3) + ')'; g.strokeStyle = lens ? '#ffe45c' : '#423c33'; g.lineWidth = lens ? 1.5 : 1;
    g.beginPath(); g.roundRect(0, 0, c.w, c.h, 8); g.fill(); g.stroke();
    g.font = '600 9px "IBM Plex Mono", monospace'; g.fillStyle = lens ? '#fff0a3' : '#948c7e'; g.fillText(lens ? TX.str('CLARITY') + ' ' + c.L.clarity + '/100' : TX.str('CLIENT REQUEST'), 14, 16);
    g.font = '13px "Space Grotesk", sans-serif';
    c.L.lines.forEach((ln, i) => ln.forEach(w => { const y = 34 + i * 19; if (lens && w.k) { g.fillStyle = COLS[w.k] + '33'; g.fillRect(14 + w.x - 1, y - 13, w.w + 2, 17); g.fillStyle = COLS[w.k]; } else g.fillStyle = lens ? '#f4efe6' : 'rgba(199,189,168,' + (.35 + c.z * .4) + ')'; g.fillText(w.t, 14 + w.x, y); }));
    if (c.stamp) { const s = c.stamp; const k = Math.min(1, s.t * 4); g.save(); g.translate(c.w - 70, c.h / 2); g.rotate(-.2); g.scale(2 - k, 2 - k); g.globalAlpha = Math.min(1, k) * Math.max(0, 1 - Math.max(0, s.t - 1.4)); g.strokeStyle = g.fillStyle = s.kind === 'c' ? '#3ddc97' : s.kind === 'u' ? '#ff9f43' : '#ff5a5f'; g.lineWidth = 2; g.strokeRect(-48, -13, 96, 26); g.font = '700 11px "IBM Plex Mono"'; g.textAlign = 'center'; g.fillText(TX.str(s.kind === 'c' ? 'CONFIRMED' : s.kind === 'u' ? 'UNCLEAR' : 'MISSING'), 0, 4); g.restore(); }
    g.restore();
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; T += RM ? 0 : dt;
    S.order += (Math.max(S.orderT, S.done) - S.order) * Math.min(1, dt * 2.5); S.valid = Math.max(0, S.valid - dt); S.beams = Math.max(0, S.beams - dt * 1.5);
    S.lx += (S.mx - S.lx) * .18; S.ly += (S.my - S.ly) * .18;
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#11100d'); bg.addColorStop(1, '#201d18'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(232,220,194,.07)'; g.lineWidth = 1; g.beginPath(); for (let x = (T * 6) % 48; x < W; x += 48) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y < H; y += 48) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    const e = S.order * S.order * (3 - 2 * S.order);
    for (const c of cards) {
      if (!RM) { c.x += c.vx * dt * c.z * (1 - e); c.y += c.vy * dt * c.z * (1 - e); c.rot += Math.sin(T * .3 + c.slot) * .0006 * (1 - e); }
      if (c.x < -c.w) c.x = W; if (c.x > W) c.x = -c.w; if (c.y < -c.h) c.y = H; if (c.y > H) c.y = -c.h;
      const o = ordered(c); c.dx = c.x + (o.x - c.x) * e; c.dy = c.y + (o.y - c.y) * e; c.dr = c.rot * (1 - e);
      if (c.stamp) { c.stamp.t += dt; if (c.stamp.t > 2.4) c.stamp = null; }
    }
    const draw = lens => cards.slice().sort((a, b) => a.z - b.z).forEach(c => card({ ...c, x: c.dx, y: c.dy, rot: c.dr }, lens));
    draw(false);
    // the clarity lens: under it, every card reveals its labels
    const R = 120; g.save(); g.beginPath(); g.arc(S.lx, S.ly, R, 0, 7); g.clip(); g.fillStyle = 'rgba(255,228,92,.05)'; g.fillRect(S.lx - R, S.ly - R, R * 2, R * 2); draw(true); g.restore();
    g.strokeStyle = '#ffe45c'; g.lineWidth = 1.5; g.beginPath(); g.arc(S.lx, S.ly, R, 0, 7); g.stroke();
    g.strokeStyle = '#fff0a3'; g.lineWidth = 3; g.beginPath(); g.arc(S.lx, S.ly, R + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * S.order); g.stroke();
    g.beginPath(); g.strokeStyle = 'rgba(255,228,92,.5)'; g.lineWidth = 1; const sa = T * 2; g.arc(S.lx, S.ly, R - 8, sa, sa + .9); g.stroke();
    g.font = '600 10px "IBM Plex Mono"'; g.fillStyle = '#fff0a3'; g.fillText(TX.str('BRIEF') + ' ' + Math.round(S.order * 100) + '%', S.lx + R * .72, S.ly + R * .9);
    // scan beam on keystrokes
    if (S.beams > 0) { const bx = (1 - S.beams) * W; const sg = g.createLinearGradient(bx - 80, 0, bx, 0); sg.addColorStop(0, 'transparent'); sg.addColorStop(1, 'rgba(252,236,146,' + (S.beams * .35) + ')'); g.fillStyle = sg; g.fillRect(bx - 80, 0, 82, H); }
    // ink glyphs fly from the field to a card
    for (const k of S.ink) { k.t += dt * 1.6; const p = Math.min(1, k.t), q = 1 - Math.pow(1 - p, 3); const x = k.x + (k.tx - k.x) * q, y = k.y + (k.ty - k.y) * q - Math.sin(p * Math.PI) * 60; g.globalAlpha = 1 - Math.max(0, p - .8) * 5; g.fillStyle = '#fff0a3'; g.font = '600 18px "IBM Plex Mono"'; g.fillText(k.ch, x, y); }
    g.globalAlpha = 1; S.ink = S.ink.filter(k => k.t < 1);
    if (S.valid > 0) { g.strokeStyle = 'rgba(61,220,151,' + S.valid + ')'; g.lineWidth = 2; g.beginPath(); g.arc(S.lx, S.ly, R + 14 + (1 - S.valid) * 40, 0, 7); g.stroke(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function strikeTo() { S.beams = 1; } // kept for the auth flow
  S.charge = 0; S.conv = 0;

  // ================= AUTH =================
  const V = document.getElementById('views'), status = document.getElementById('status');
  let server = false, cfg = { providers: {} };
  // new passwords: 8+ characters, a letter and a number or symbol, and not one of the passwords everyone tries first
  const weakPw = pw => pw.length < 8 ? 'Password must be at least 8 characters.' : !/[a-z]/i.test(pw) || !/[^a-z]/i.test(pw) ? 'Use letters and at least one number or symbol.' : /^(password|passw0rd|qwerty|letmein|welcome|admin|iloveyou|abc|monkey|dragon|football|india|login|user|test)[\d!@#.]*$/i.test(pw) || /^(\d)\1+$/.test(pw) || /^(12345678|123456789|1234567890|abcd1234|abc12345|qwerty123|11111111)$/i.test(pw) ? 'That password is too easy to guess — try a short phrase with a number.' : '';
  // sign-in providers appear only when the app owner has switched them on; otherwise there is no button that leads nowhere
  const prune = () => { document.querySelectorAll('[data-sms]').forEach(b => { if (cfg && cfg.sms) b.hidden = false; else b.remove(); }); const on = (cfg && cfg.providers) || {}; document.querySelectorAll('.soc button[data-p]').forEach(b => { if (!on[b.dataset.p]) b.remove(); }); document.querySelectorAll('.soc').forEach(s => { if (!s.children.length) { s.previousElementSibling && s.previousElementSibling.classList.contains('or') && s.previousElementSibling.remove(); s.remove(); } }); };
  let cfgDone = false;
  (async () => { server = await ping(); if (server) { try { cfg = await api('config'); } catch (e) {} } cfgDone = true; prune(); status.textContent = server ? 'Server online · your account is stored securely on the server' : 'Offline mode · accounts stay on this device · codes shown on screen as demo codes';
    if (new URLSearchParams(location.search).get('demo') === '1') { status.textContent = 'Opening the demo workspace…'; demoLogin(); } })();   // one click from the landing page straight into the demo

  const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
  async function pbkdf2(pw, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']); return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, k, 256)); }
  const local = {
    users: () => store.get('users', {}),
    async register(name, email, pw) { const u = local.users(); if (u[email]) throw new Error('An account with this email already exists on this device.'); const salt = b64(crypto.getRandomValues(new Uint8Array(16))); u[email] = { name, salt, hash: await pbkdf2(pw, salt) }; store.set('users', u); return { name, email, token: 'local-' + salt.slice(0, 10), isNew: true, mode: 'device' }; },
    async login(email, pw) { const u = local.users()[email]; if (!u || u.hash !== await pbkdf2(pw, u.salt)) throw new Error('Email or password is incorrect.'); return { name: u.name, email, token: 'local-' + u.salt.slice(0, 10), isNew: false, mode: 'device' }; },
    async reset(email, pw) { const u = local.users(); if (!u[email]) return; const salt = b64(crypto.getRandomValues(new Uint8Array(16))); u[email].salt = salt; u[email].hash = await pbkdf2(pw, salt); store.set('users', u); }
  };
  const codes = {};
  const DEMO = { email: 'demo@briefready.app', password: 'BriefReady@2026', name: 'Demo Judge' };
  async function demoLogin() {
    try { let sess;
      if (server) {
        // a private copy per visitor; the same browser keeps its own copy (and its edits) when it comes back
        let j = null; const keep = store.get('demo_copy', null);
        if (keep && keep.token) { try { const r = await fetch('/api/auth/me', { headers: { authorization: 'Bearer ' + keep.token } }); if (r.ok) j = { token: keep.token, user: (await r.json()).user }; } catch (e) {} }
        if (!j) { try { j = await api('auth/demo', {}); } catch (e) { j = await api('auth/login', { email: DEMO.email, password: DEMO.password }); } store.set('demo_copy', { token: j.token }); }
        sess = Object.assign(j.user, { token: j.token, isNew: false, mode: 'server' }); }
      else { try { sess = await local.login(DEMO.email, DEMO.password); } catch (e) { sess = await local.register(DEMO.name, DEMO.email, DEMO.password); } sess.isNew = !store.get('tour_seen_' + DEMO.email, false); sess.demo = true; }
      sess.demo = true; enter(sess);
    } catch (x) { status.textContent = 'Demo login failed: ' + x.message; }
  }
  function enter(sess) {
    store.set('session', sess); S.done = 1; cards.forEach(c => c.stamp = { kind: 'c', t: 0 }); SFX.chord([0, 2, 4]);
    setTimeout(() => { const nx = new URLSearchParams(location.search).get('next'); location.href = nx && /^(market|profile|console)\.html([?#][\w=&#-]*)?$/.test(nx) ? nx : 'console.html' + (sess.demo ? '#guide' : sess.isNew ? '#welcome' : ''); }, RM ? 30 : 320);
  }
  function strength(pw) { let s = 0; if (pw.length >= 8) s++; if (pw.length >= 12) s++; if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++; return s / 5; }
  function field(id, labelKey, type, extra) {
    const input = el('input', Object.assign({ id, type, required: true, autocomplete: extra && extra.ac || 'on' }, extra && extra.attrs));
    const wrap = el('div', { class: 'in' }, input); const f = el('div', { class: 'f' }, el('label', { for: id, 'data-i18n': labelKey, text: t(labelKey) }), wrap);
    if (type === 'password') {
      const eye = el('button', { class: 'eye', type: 'button', 'aria-label': 'Show password', 'aria-pressed': 'false', text: '👁' }); wrap.appendChild(eye);
      eye.addEventListener('click', () => { const show = input.type === 'password'; input.type = show ? 'text' : 'password'; eye.setAttribute('aria-pressed', show); eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });
      const hint = el('div', { class: 'hint', 'aria-live': 'polite' }); f.appendChild(hint);
      input.addEventListener('keyup', e => { hint.textContent = e.getModifierState && e.getModifierState('CapsLock') ? '⚠ Caps Lock is on' : ''; });
      if (extra && extra.meter) { const m = el('div', { class: 'str' }, el('i')); f.appendChild(m); input.addEventListener('input', () => { const s = strength(input.value); S.strength = s; recompute(); m.firstChild.style.width = s * 100 + '%'; m.firstChild.style.background = s > .75 ? 'var(--ok)' : s > .45 ? 'var(--warn)' : 'var(--bad)'; }); }
    }
    if (type === 'email') input.addEventListener('input', () => { const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value); if (ok && !input.classList.contains('ok')) { S.valid = 1; SFX.tone(4, .15); } input.classList.toggle('ok', ok); });
    return f;
  }
  const err = () => el('p', { class: 'err', role: 'alert' });
  function view(nodes) { V.textContent = ''; const v = el('div', { class: 'view' }, nodes); V.appendChild(v); I.apply(V); const f = v.querySelector('input'); if (f) f.focus(); }

  function main(mode) {
    const tabs = el('div', { class: 'tabs', role: 'tablist' },
      el('button', { type: 'button', role: 'tab', 'aria-selected': String(mode === 'in'), 'data-i18n': 'si_signin', onclick: () => main('in') }),
      el('button', { type: 'button', role: 'tab', 'aria-selected': String(mode === 'up'), 'data-i18n': 'si_create', onclick: () => main('up') }));
    const e = err(); const form = el('form', { novalidate: true });
    if (mode === 'up') form.appendChild(field('name', 'si_name', 'text', { ac: 'name' }));
    form.appendChild(field('email', 'si_email', 'email', { ac: 'email' }));
    form.appendChild(field('pw', 'si_password', 'password', { ac: mode === 'up' ? 'new-password' : 'current-password', meter: mode === 'up', attrs: { minlength: 8 } }));
    form.appendChild(el('div', { class: 'row2' }, el('button', { class: 'link', type: 'button', 'data-i18n': 'si_forgot', onclick: forgot }), el('button', { class: 'link', type: 'button', 'data-i18n': 'si_phone', 'data-sms': '1', hidden: !(cfg && cfg.sms), onclick: phone })));   // only when an SMS provider is set up
    form.appendChild(e); form.appendChild(el('button', { class: 'btn pri go mag', type: 'submit', 'data-i18n': mode === 'up' ? 'si_create' : 'si_signin' }));
    form.addEventListener('submit', async ev => {
      ev.preventDefault(); e.textContent = ''; const em = form.email.value.trim().toLowerCase(), pw = form.pw.value, nm = form.name ? form.name.value.trim() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return (e.textContent = 'Enter a valid email address.');
      if (pw.length < 8) return (e.textContent = 'Password must be at least 8 characters.');
      if (mode === 'up' && weakPw(pw)) return (e.textContent = weakPw(pw));
      if (mode === 'up' && !nm) return (e.textContent = 'Tell us your name.');
      try {
        let s; if (server) { const j = await api(mode === 'up' ? 'auth/register' : 'auth/login', { name: nm, email: em, password: pw }); s = Object.assign(j.user, { token: j.token, isNew: mode === 'up', mode: 'server' }); }
        else s = mode === 'up' ? await local.register(nm, em, pw) : await local.login(em, pw);
        enter(s);
      } catch (x) { e.textContent = x.message; SFX.tone(0, .3, 'sawtooth'); }
    });
    const soc = el('div', { class: 'soc' }); [['google', 'Google', 'G'], ['microsoft', 'Microsoft', '▦'], ['github', 'GitHub', '⌥'], ['apple', 'Apple', '']].forEach(([id, n, ic]) => soc.appendChild(el('button', { type: 'button', 'data-p': id, onclick: () => social(id, n) }, el('b', { 'aria-hidden': 'true', text: ic }), n)));
    const demo = el('div', { class: 'demobox' },
      el('button', { class: 'btn pri mag', type: 'button', text: '▶ Try the demo — no sign-up', onclick: demoLogin }),
      el('small', null, 'Judges: opens a guided tour and a feature checklist · ', el('code', { class: 'notranslate', text: DEMO.email }), ' / ', el('code', { class: 'notranslate', text: DEMO.password })));
    view([tabs, demo, form, el('div', { class: 'or', 'data-i18n': 'si_or' }), soc]); if (cfgDone) prune();
  }
  function social(id, name) {
    if (server && cfg.providers && cfg.providers[id]) { location.href = 'auth/oauth/' + id; return; }
    const sh = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': name + ' sign-in' });
    const close = () => sh.remove();
    sh.appendChild(el('div', { class: 'card', style: 'max-width:420px' }, el('p', { class: 'kicker', text: name + ' · not configured' }),
      el('p', { text: name + ' sign-in needs the app owner to add ' + (id === 'google' ? 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET' : id.toUpperCase() + '_CLIENT_ID and ' + id.toUpperCase() + '_CLIENT_SECRET') + ' to the server .env file. BriefReady never shows a copy of ' + name + "'s login page." }),
      el('div', { class: 'row2' }, el('button', { class: 'btn ghost sm', type: 'button', text: 'Close', onclick: close }), el('button', { class: 'btn pri sm', type: 'button', text: 'Use on-device demo account', onclick: () => { close(); enter({ name: 'Demo (' + name + ')', email: 'demo-' + id + '@device.local', token: 'local-demo-' + id, isNew: !store.get('tour_seen_demo-' + id + '@device.local', false), mode: 'device-demo' }); } }))));
    sh.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); document.body.appendChild(sh); sh.querySelector('button').focus();
  }
  function forgot() {
    const e = err(), info = el('div'); const f1 = el('form', { novalidate: true }, field('femail', 'si_email', 'email', { ac: 'email' }), e, info, el('button', { class: 'btn pri go', type: 'submit', text: 'Send reset code' }));
    f1.addEventListener('submit', async ev => { ev.preventDefault(); const em = f1.femail.value.trim().toLowerCase(); if (!/@/.test(em)) return (e.textContent = 'Enter your email.');
      let demo = null; if (server) { try { const j = await api('auth/forgot', { email: em }); demo = j.demoCode || null; } catch (x) { return (e.textContent = x.message); } }
      else { demo = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000); codes[em] = { code: demo, exp: Date.now() + 600000, tries: 0 }; }
      step2(em, demo); });
    function step2(em, demo) {
      const e2 = err(); const f2 = el('form', { novalidate: true }, el('p', { class: 'okmsg', text: 'If an account exists for ' + em + ', a 6-digit code is on its way. It expires in 10 minutes and works once.' }), demo ? el('p', { class: 'demo', text: 'DEMO CODE (no email service configured): ' + demo }) : null,
        field('code', 'si_password', 'text', { attrs: { inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code' } }), field('npw', 'si_password', 'password', { ac: 'new-password', meter: true }), e2, el('button', { class: 'btn pri go', type: 'submit', text: 'Set new password' }));
      [['code', '6-digit code'], ['npw', 'New password']].forEach(([id, tx]) => { const l = f2.querySelector('label[for=' + id + ']'); l.removeAttribute('data-i18n'); l.textContent = tx; });   /* own labels, not the translated "Password" one */
      f2.addEventListener('submit', async ev => { ev.preventDefault(); const c = f2.code.value.trim(), np = f2.npw.value; if (np.length < 8) return (e2.textContent = 'Password must be at least 8 characters.');
        try { if (server) await api('auth/reset', { email: em, code: c, password: np }); else { const k = codes[em]; if (!k || Date.now() > k.exp) throw new Error('Code expired — request a new one.'); if (++k.tries > 5) { delete codes[em]; throw new Error('Too many tries — request a new code.'); } if (k.code !== c) throw new Error('Wrong code.'); delete codes[em]; await local.reset(em, np); }
          main('in'); const f = V.querySelector('form'); if (f) { f.email.value = em; f.prepend(el('p', { class: 'okmsg', role: 'status', text: 'Password updated. Sign in with your new password.' })); f.pw.focus(); } }   /* straight back to sign-in with the email filled in */ catch (x) { e2.textContent = x.message; } });
      view([backBtn(), f2]);
    }
    view([backBtn(), el('p', { text: 'We will send a 6-digit code to reset your password.' }), f1]);
  }
  function phone() {
    const e = err(); const f1 = el('form', { novalidate: true }, field('ph', 'si_phone', 'tel', { ac: 'tel', attrs: { placeholder: '+91 98xxxxxxxx' } }), e, el('button', { class: 'btn pri go', type: 'submit', text: 'Send code by SMS' }));
    f1.addEventListener('submit', async ev => { ev.preventDefault(); const ph = f1.ph.value.replace(/[^\d+]/g, ''); if (ph.replace(/\D/g, '').length < 10) return (e.textContent = 'Enter a full phone number with country code.');
      let demo; if (server) { try { const j = await api('auth/phone/start', { phone: ph }); demo = j.demoCode; } catch (x) { return (e.textContent = x.message); } } else { demo = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000); codes[ph] = { code: demo, exp: Date.now() + 600000, tries: 0 }; }
      const e2 = err(); const f2 = el('form', { novalidate: true }, demo ? el('p', { class: 'demo', text: 'DEMO CODE (no SMS provider configured): ' + demo }) : el('p', { class: 'okmsg', text: 'Code sent to ' + ph }), field('otp', 'si_phone', 'text', { attrs: { inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code' } }), e2, el('button', { class: 'btn pri go', type: 'submit', text: 'Verify' }));
      { const l = f2.querySelector('label[for=otp]'); l.removeAttribute('data-i18n'); l.textContent = '6-digit code'; }
      f2.addEventListener('submit', async ev2 => { ev2.preventDefault(); const c = f2.otp.value.trim();
        try { let s; if (server) { const j = await api('auth/phone/verify', { phone: ph, code: c }); s = Object.assign(j.user, { token: j.token, isNew: j.isNew, mode: 'server' }); } else { const k = codes[ph]; if (!k || Date.now() > k.exp) throw new Error('Code expired.'); if (++k.tries > 5) { delete codes[ph]; throw new Error('Too many tries.'); } if (k.code !== c) throw new Error('Wrong code.'); delete codes[ph]; s = { name: 'Phone user', email: ph + '@phone.local', token: 'local-ph-' + ph.slice(-4), isNew: !store.get('tour_seen_' + ph + '@phone.local', false), mode: 'device' }; } enter(s); } catch (x) { e2.textContent = x.message; } });
      view([backBtn(), f2]); });
    view([backBtn(), el('p', { text: 'Sign in with a one-time code sent to your phone.' }), f1]);
  }
  const backBtn = () => el('button', { class: 'back', type: 'button', text: '← Back', onclick: () => main('in') });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('.sheet') && V.querySelector('.back')) main('in'); });
  // OAuth return: server redirects to signin.html?oauth=<one-time code>; exchange it for a session
  const oc = new URLSearchParams(location.search).get('oauth');
  if (oc) api('auth/oauth/exchange', { code: oc }).then(j => { history.replaceState(null, '', 'signin.html'); enter(Object.assign(j.user, { token: j.token, isNew: j.isNew, mode: 'server' })); }).catch(x => { status.textContent = 'Social sign-in failed: ' + x.message; });
  const s0 = store.get('session', null); main(s0 ? 'in' : 'up');
  I.onChange(() => I.apply(V));

  // ================= live preview: a random request sorted word by word; typing speeds it up =================
  (function preview() {
    const box = document.getElementById('pvText'); if (!box || !getComputedStyle(document.getElementById('pv')).display.match(/block/)) return;
    const arc = document.getElementById('pvArc'), sc = document.getElementById('pvScore'), ring = document.getElementById('pvRing'), q = document.getElementById('pvQ');
    const P = { c: document.getElementById('pvC'), u: document.getElementById('pvU'), m: document.getElementById('pvM') };
    let words = [], shown = 0, r = null, round = 0, timer = 0, hold = 0;
    function load() {
      const txt = E.randomRequest(Date.now() + ++round * 7919); r = E.analyze(txt); box.textContent = ''; words = []; shown = 0; q.classList.remove('s');
      const marks = []; r.vague.forEach(v => marks.push([v.start, v.end, 'v'])); r.items.filter(i => i.quote && i.status === 'confirmed').forEach(i => marks.push([i.quote.start, i.quote.end, 'c']));
      let pos = 0; txt.split(/(\s+)/).forEach(part => { if (/^\s+$/.test(part) || !part) { box.appendChild(document.createTextNode(part)); pos += part.length; return; }
        const m = marks.find(m => pos < m[1] && pos + part.length > m[0]); const w = document.createElement('w'); w.textContent = part; w._k = m ? m[2] : ''; box.appendChild(w); words.push(w); pos += part.length; });
      set(0, 0, 0, 0);
    }
    function set(score, c, u, m) {
      arc.style.strokeDashoffset = (283 * (1 - score / 100)).toFixed(1); sc.textContent = score;
      [['c', c], ['u', u], ['m', m]].forEach(([k, v]) => { if (P[k].textContent !== String(v)) { P[k].textContent = v; const pl = P[k].parentNode; pl.classList.add('bump'); setTimeout(() => pl.classList.remove('bump'), 260); } });
    }
    function step(n) {
      for (let i = 0; i < n && shown < words.length; i++) { const w = words[shown++]; w.classList.add('s'); if (w._k) setTimeout(() => w.classList.add(w._k), 160); }
      if (shown >= words.length && !hold) {
        const st = s => r.items.filter(i => i.status === s).length;
        set(r.scores.clarity, st('confirmed'), st('unclear') + r.vague.length, st('missing'));
        ring.classList.remove('pulse'); void ring.offsetWidth; ring.classList.add('pulse');
        const top = (r.questions || [])[0];
        q.textContent = ''; q.appendChild(el('b', { text: 'First question for the client' })); q.appendChild(document.createTextNode(top ? (top.q || top.text || top) : 'What is the latest date this must be live?')); q.classList.add('s');
        hold = setTimeout(() => { hold = 0; load(); }, RM ? 9000 : 4200);
      }
    }
    load();
    if (RM) { step(1e9); return; }
    timer = setInterval(() => step(1), 110);
    document.addEventListener('input', () => { step(3); });
    document.addEventListener('visibilitychange', () => { clearInterval(timer); if (!document.hidden) timer = setInterval(() => step(1), 110); });
  })();
})();
