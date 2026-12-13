/* BriefReady command centre. Engine output is the single source of truth; the UI never invents a value.
 * Server when online (accounts, briefs, AI proposals through the firewall, live FX/holidays/geocode, SSE alerts,
 * push/email/webhooks); offline everything runs in the browser and says so. */
(function () {
  'use strict';
  const { el, api, ping, store, SFX, RM, toast } = window.FX; const E = window.SpecEngine; const I = window.I18N; const t = I.t;
  const $ = id => document.getElementById(id);
  I.init(); I.bindSelect($('langSel')); FX.magnetic();
  // No account needed: anyone opening the link gets a guest workspace in this browser (judges, first-time visitors).
  let sess = store.get('session', null); if (sess && /@briefready\.app$/i.test(sess.email || '')) sess.demo = true;   /* every demo account (the shared one or a private copy) is the judge/demo experience */
  if (!sess) sess = { name: 'Guest', email: 'guest@this-browser', token: '', mode: 'guest' };
  const GUEST = sess.mode === 'guest';
  $('userBtn').textContent = GUEST ? 'Guest · Sign in' : (sess.name || sess.email);
  if (GUEST) $('userBtn').addEventListener('click', e => { e.stopImmediatePropagation(); location.href = 'signin.html'; }, true);

  // ---------------- state ----------------
  let briefs = [], cur = null, res = null, tab = 0, online = false, acct = false, cfg = {}, selIdx = -1;   // acct = signed in to a server account
  const live = { fx: null, fxState: 'unknown', hol: {}, places: store.get('places', []) };
  const notes = [];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const newBrief = (text) => ({ id: uid(), title: 'Untitled brief', client: { name: '', place: 'Mumbai' }, original: text || '', answers: '', edits: {}, checks: {}, versions: [], ledger: [], signed: null, quote: null, tone: 'friendly', updated: Date.now() });

  // ---------------- storage: server or this browser ----------------
  const SEEDED = new WeakSet();
  const DB = {
    async list() { if (acct) { try { return (await api('briefs')).briefs; } catch (e) {} } return store.get('briefs_' + sess.email, []); },
    async save(b) { if (!SEEDED.has(b)) b.updated = Date.now();   // demo projects keep their set order
      if (b._owner) { if (teamRole === 'viewer') return; try { await api('team/briefs/' + b._owner + '/' + b.id, b, 'PUT'); } catch (e) { toast('Could not save the team brief: ' + e.message, 'warn'); } return; }   // a teammate's brief goes back to its owner
      if (acct) { for (let attempt = 0; attempt < 2; attempt++) { try { const j = await api('briefs/' + b.id, b, 'PUT'); if (j && typeof j.rev === 'number') b.rev = j.rev; setBase(b); outbox(b, false); return; } catch (e) { if (e.status === 409 && e.data && e.data.brief && attempt === 0) { if (mergeStale(b, e.data.brief)) continue; return; } outbox(b, true); toast('No connection — this change is kept on this device and will sync when you are back online.', 'warn'); break; } } } const all = store.get('briefs_' + sess.email, []).filter(x => x.id !== b.id); all.unshift(b); store.set('briefs_' + sess.email, all.slice(0, 60)); },
    async del(id) { if (acct) { try { await api('briefs/' + id, null, 'DELETE'); return; } catch (e) {} } store.set('briefs_' + sess.email, store.get('briefs_' + sess.email, []).filter(x => x.id !== id)); }
  };
  /* two tabs on one brief: what each tab changed is merged; only a decision changed differently in both is taken from the newer copy, and this tab says so */
  /* edits made without a connection wait in this browser and are sent as soon as the connection is back; a reload never throws them away */
  function outbox(b, add) { const k = 'outbox_' + sess.email, o = store.get(k, {}); if (add) o[b.id] = b; else delete o[b.id]; store.set(k, o); }
  async function flushOutbox() { const o = store.get('outbox_' + sess.email, {}); for (const id in o) { const live = briefs.find(x => x.id === id); try { await DB.save(live || o[id]); } catch (e) {} } }
  addEventListener('online', () => setTimeout(flushOutbox, 800));
  const netDot = () => { const d = $('liveDot'); if (!d) return; const on = navigator.onLine && online, n = Object.keys(store.get('outbox_' + sess.email, {})).length; d.textContent = on ? (n ? '● syncing ' + n : '● live') : '● offline' + (n ? ' · ' + n + ' unsynced' : ''); d.classList.toggle('on', on && !n); };
  addEventListener('offline', netDot); addEventListener('online', () => setTimeout(netDot, 1500)); setInterval(netDot, 4000);
  const BASE = new WeakMap(); const jcopy = o => JSON.parse(JSON.stringify(o)); function setBase(b) { try { BASE.set(b, jcopy(b)); } catch (e) {} }
  function mergeStale(mine, theirs) { const base = BASE.get(mine) || {}, S = JSON.stringify, out = jcopy(theirs), clash = [];
    const skip = { rev: 1, updated: 1 };
    new Set(Object.keys(mine).concat(Object.keys(base))).forEach(k => { if (skip[k] || S(mine[k]) === S(base[k])) return;   // this tab did not change it: keep theirs
      const plain = v => v && typeof v === 'object' && !Array.isArray(v);
      if (plain(mine[k]) && plain(base[k] || {}) && plain(theirs[k] || {})) { const o = out[k] = Object.assign({}, theirs[k] || {}); new Set(Object.keys(mine[k]).concat(Object.keys(base[k] || {}))).forEach(sk => { const mv = mine[k][sk], bv = (base[k] || {})[sk], tv = (theirs[k] || {})[sk]; if (S(mv) === S(bv)) return; if (S(tv) !== S(bv) && S(tv) !== S(mv)) { clash.push(k + '.' + sk); return; } if (mv === undefined) delete o[sk]; else o[sk] = mv; }); return; }
      if (S(theirs[k]) !== S(base[k]) && S(theirs[k]) !== S(mine[k])) { clash.push(k); return; }
      if (mine[k] === undefined) delete out[k]; else out[k] = mine[k]; });
    out.rev = theirs.rev; Object.keys(mine).forEach(k => { if (!(k in out)) delete mine[k]; }); Object.assign(mine, out); setBase(Object.assign({}, theirs)); BASE.set(mine, jcopy(theirs));
    if (clash.length) toast('This brief was also changed in another tab or device. Both sets of changes are kept, except ' + clash.length + ' place(s) changed differently in both — the other tab\'s version is kept there.', 'warn');
    if (cur === mine) { res = null; render(); if (cur.original.trim()) analyze({ noAI: true }); } else renderList(); return true; }
  /* two tabs on one brief: the newer saved copy wins and this tab says so, instead of silently overwriting it */
  function staleCopy(mine, theirs) { const i = briefs.findIndex(x => x.id === mine.id); if (i < 0) return; const was = cur === mine; Object.keys(mine).forEach(k => { if (!(k in theirs)) delete mine[k]; }); Object.assign(mine, theirs); if (was) { open(mine); } else renderList();
    toast('This brief was changed in another tab or device. The latest version is loaded here — your last change in this tab was not saved; please make it again.', 'warn'); }
  const dirty = new Map(); let saveT = 0;
  const flush = () => { clearTimeout(saveT); const list = [...dirty.values()]; dirty.clear(); return Promise.all(list.map(b => DB.save(b))).then(renderList); };
  function persist() { if (!cur || SEEDED.has(cur)) return;   // demo projects being set up are saved in one go, not one change at a time
    dirty.set(cur.id, cur); clearTimeout(saveT); saveT = setTimeout(flush, 350);   // remembers WHICH brief changed, so switching briefs never loses a tick
    // a client link always shows the latest brief: lines, undecided points and (if shared) the price follow every change on their own
    if (cur.portal && acct && res) { const b = cur, r = res; clearTimeout(persist.sh); persist.sh = setTimeout(() => { if (cur !== b || res !== r) return; const key = JSON.stringify([portalLines(), portalOpen(), portalPay()]); if (key === b.portal.sent) return; b.portal.sent = key; api('portal/' + b.portal.token + '/lines', { lines: portalLines(), open: portalOpen(), pay: portalPay() }).then(() => api('portal/' + b.portal.token + '/status')).then(j => { const cs = j.signed ? { name: j.signed.name, at: j.signed.at, stale: !!j.signed.stale } : null; if (JSON.stringify(cs) !== JSON.stringify(b.clientSign || null)) { b.clientSign = cs; dirty.set(b.id, b); if (cs && cs.stale) notify('Signature now outdated', b.title + ' changed after the client signed — they are asked to sign again', 'warn'); if (cur === b) renderSide && renderSide(); } }).catch(() => { b.portal.sent = ''; }); }, 1200); } };
  addEventListener('pagehide', () => { if (dirty.size) { for (const b of dirty.values()) { b.updated = Date.now(); try { if (acct) fetch('api/briefs/' + b.id, { method: 'PUT', keepalive: true, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + sess.token }, body: JSON.stringify(b) }); else { const all = store.get('briefs_' + sess.email, []).filter(x => x.id !== b.id); all.unshift(b); store.set('briefs_' + sess.email, all.slice(0, 60)); } } catch (e) {} } dirty.clear(); } });

  // ---------------- thread / CLARA ----------------
  const tlog = $('tlog');
  function sys(kind, label, text) { tlog.appendChild(el('div', { class: 'sys ' + kind }, el('b', { text: label + ' ' }), text)); tlog.scrollTop = tlog.scrollHeight; }
  function threadMsg(text, who, src) { const m = el('div', { class: 'msg ' + who }, text); if (src) m.appendChild(el('span', { class: 'src', text: src })); tlog.appendChild(m); tlog.scrollTop = tlog.scrollHeight; SFX.tone(who === 'me' ? 1 : 4, .15); }
  const volt = window.CLARA.mount({ getResult: () => resolved(), onLog: threadMsg, onSample: () => loadSample('vague'), onTour: () => tour(true), speak: false });
  $('voltOpen').addEventListener('click', () => volt.toggle(true));
  const cIn = $('cIn'); const askThread = () => { const v = cIn.value.trim(); if (!v) return; cIn.value = ''; if (sess && cur) store.set('clara_ask_' + sess.email, cur.id); volt.ask(v); };
  $('cSend').addEventListener('click', askThread); cIn.addEventListener('keydown', e => { if (e.key === 'Enter') askThread(); });
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function dictate(btn, onText) { if (!SR) { toast('Voice input is not supported in this browser — please type.', 'warn'); return; } const r = new SR(); r.lang = I.voice(); r.interimResults = false; btn.classList.add('rec'); r.onresult = e => onText(e.results[0][0].transcript); r.onend = r.onerror = () => btn.classList.remove('rec'); try { r.start(); } catch (e) { btn.classList.remove('rec'); } }
  $('cMic').addEventListener('click', () => dictate($('cMic'), txt => { cIn.value = txt; askThread(); }));

  // ---------------- background lattice (console's own motion: pulses along a charged grid, no sparks) ----------------
  const lat = $('lattice'), lg = lat.getContext('2d'); let LW, LH; const pulses = [];
  const lsz = () => { LW = innerWidth; LH = innerHeight; lat.width = LW; lat.height = LH; }; lsz(); addEventListener('resize', lsz);
  function pulse(n) { for (let i = 0; i < (n || 3); i++) pulses.push({ h: Math.random() < .5, k: Math.floor(Math.random() * 40), p: 0, sp: .4 + Math.random() * .5, c: Math.random() < .5 ? '#ffe45c' : '#fff0a3' }); }
  (function lloop(now) {
    lg.clearRect(0, 0, LW, LH); const s = 64, tt = now / 1000;
    lg.strokeStyle = 'rgba(232,220,194,.07)'; lg.lineWidth = 1; lg.beginPath();
    for (let x = (tt * 4) % s; x < LW; x += s) { lg.moveTo(x, 0); lg.lineTo(x, LH); } for (let y = (tt * 2) % s; y < LH; y += s) { lg.moveTo(0, y); lg.lineTo(LW, y); } lg.stroke();
    for (const p of pulses) { p.p += p.sp * .016; const g = lg.createLinearGradient(0, 0, 1, 1); lg.strokeStyle = p.c; lg.globalAlpha = Math.max(0, 1 - p.p) * .8; lg.lineWidth = 2; lg.beginPath();
      if (p.h) { const y = (p.k * s + (tt * 2) % s) % LH; const x = p.p * LW; lg.moveTo(x - 120, y); lg.lineTo(x, y); } else { const x = (p.k * s + (tt * 4) % s) % LW; const y = p.p * LH; lg.moveTo(x, y - 120); lg.lineTo(x, y); } lg.stroke(); }
    lg.globalAlpha = 1; for (let i = pulses.length - 1; i >= 0; i--) if (pulses[i].p > 1.1) pulses.splice(i, 1);
    if (!RM) requestAnimationFrame(lloop);
  })(performance.now());

  // ---------------- sound + notifications ----------------
  const sb = $('sndBtn'); const syncS = () => { sb.setAttribute('aria-pressed', FX.soundOn()); sb.style.opacity = FX.soundOn() ? 1 : .45; }; sb.addEventListener('click', () => { FX.setSound(!FX.soundOn()); syncS(); }); syncS();
  const recent = new Map(); let quietBoot = true, seedBusy = false;   // events from loading the workspace (demo set-up, old alerts) go to the bell quietly, no pop-ups
  function notify(title, body, kind) { const key = title + '|' + String(body).slice(0, 40); if (Date.now() - (recent.get(key) || 0) < 6000) return; recent.set(key, Date.now()); notes.unshift({ at: new Date(), title, body }); $('bellN').textContent = notes.length; $('bellN').classList.remove('hidden'); tlog.appendChild(el('div', { class: 'alert' }, el('b', { text: title + ' · ' }), body)); tlog.scrollTop = tlog.scrollHeight; if (quietBoot) return; toast(title + ' — ' + body, kind || 'ok'); pulse(6); SFX.chord([0, 2, 4]); }
  document.addEventListener('br:toastmore', () => $('bellBtn').click());
  $('bellBtn').addEventListener('click', () => {
    const box = el('div', { class: 'card' }, el('p', { class: 'kicker', text: 'Notification centre' }),
      notes.length ? el('ul', { class: 'chk' }, notes.slice(0, 20).map(n => el('li', null, el('span', null, el('b', { text: n.title }), ' — ' + n.body, el('small', { class: 'dim', text: ' ' + n.at.toLocaleTimeString() }))))) : el('p', { class: 'dim', text: 'No alerts yet. Alerts fire when a brief is signed, when client answers change its status, and when a deadline does not fit.' }),
      el('p', { class: 'kicker', text: 'Delivery channels' }),
      el('ul', { class: 'chk' },
        el('li', null, el('span', { text: '● In-app live alerts — ' + (online ? 'connected (server-sent events)' : 'local only (offline mode)') })),
        el('li', null, el('span', { text: '● Phone / browser push — ' + (cfg.push ? 'available' : online ? 'server has no VAPID keys yet (run npm run keys)' : 'needs the server') })),
        el('li', null, el('span', { text: '● Email — ' + (cfg.email ? 'configured' : 'not configured (SMTP_* in .env)') })),
        el('li', null, el('span', { text: '● Signed webhook (Slack/Discord/any URL) — ' + (cfg.webhook ? 'configured' : 'not configured (WEBHOOK_URL in .env)') }))),
      el('div', { class: 'row' }, cfg.push ? el('button', { class: 'btn sm', type: 'button', text: 'Enable phone alerts', onclick: enablePush }) : null, el('button', { class: 'btn ghost sm', type: 'button', text: 'Close', onclick: () => m.remove() })));
    const m = el('div', { class: 'modal', onclick: e => { if (e.target === m) m.remove(); } }, box); document.body.appendChild(m); $('bellN').classList.add('hidden');
  });
  async function enablePush() {
    try { const reg = await navigator.serviceWorker.register('sw.js'); const perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error('Permission not granted');
      const key = Uint8Array.from(atob(cfg.vapidPublicKey.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((cfg.vapidPublicKey.length + 3) % 4)), c => c.charCodeAt(0));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }); await api('push/subscribe', sub.toJSON()); toast('Phone/browser alerts enabled', 'ok');
      await api('push/test', {}); } catch (e) { toast('Push not enabled: ' + e.message, 'warn'); }
  }

  // ---------------- user menu ----------------
  $('userBtn').addEventListener('click', () => {
    const m = el('div', { class: 'modal', onclick: e => { if (e.target === m) m.remove(); } }, el('div', { class: 'card' },
      el('p', { class: 'kicker', text: 'Account' }), el('p', null, el('b', { text: sess.name || '' }), el('br'), el('span', { class: 'dim', text: sess.email + ' · ' + (sess.mode || 'device') })),
      el('div', { class: 'row' }, el('button', { class: 'btn sm', type: 'button', text: 'Replay the tour', onclick: () => { m.remove(); tour(true); } }), el('button', { class: 'btn ghost sm', type: 'button', text: 'Sign out', onclick: async () => { try { await api('auth/logout', {}); } catch (e) {} store.set('session', null); location.href = 'signin.html'; } }), el('button', { class: 'btn ghost sm', type: 'button', text: 'Close', onclick: () => m.remove() })),
      GUEST ? null : el('div', { class: 'row', style: 'margin-top:12px' }, el('button', { class: 'btn sm', type: 'button', text: '☺ My profile', onclick: () => { m.remove(); profileModal(); } }), el('button', { class: 'btn sm', type: 'button', text: '👥 Team', onclick: () => { m.remove(); teamModal(); } }), el('a', { class: 'btn ghost sm', href: 'market.html', text: '⇄ Marketplace' })),
      GUEST ? null : dataBox(() => m.remove())));
    document.body.appendChild(m);
  });

  // ---------------- freelancer profile: private until switched on ----------------
  async function profileModal() {
    if (!acct) return toast('Profiles need a server account — sign in first.', 'warn');
    let j; try { j = await api('profile/me'); } catch (e) { return toast(e.message, 'warn'); } const P = j.profile, S = j.stats, L = P.links || {};
    const I = (k, v, ph, lab, attrs) => el('label', { class: 'f' }, lab, el('input', Object.assign({ class: 'inp', value: v || '', placeholder: ph, 'data-k': k }, attrs || {})));
    const pub = el('input', { type: 'checkbox', checked: !!P.public }), err = el('p', { class: 'err', role: 'alert' });
    const slug = el('input', { class: 'inp', value: P.slug || (sess.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30), 'data-k': 'slug', placeholder: 'your-name' }), prev = el('a', { class: 'mono', target: '_blank', rel: 'noopener', style: 'font-size:12px' });
    const upd = () => { prev.href = 'profile.html?u=' + slug.value; prev.textContent = location.origin + '/profile.html?u=' + slug.value; }; slug.addEventListener('input', upd); upd();
    const bio = el('textarea', { class: 'inp', 'data-k': 'bio', rows: 4, placeholder: 'What you do, for whom, and what makes working with you easy.' }); bio.value = P.bio || '';
    const port = el('textarea', { class: 'inp', rows: 3, placeholder: 'One link per line (up to 12)' }); port.value = (P.portfolio || []).join('\n');
    const box = el('div', { class: 'card stack pmodal' }, el('div', { class: 'row', style: 'justify-content:space-between' }, el('div', null, el('p', { class: 'kicker', text: 'Your freelancer profile' }), el('h3', { text: sess.name })), el('button', { class: 'btn ghost sm', type: 'button', text: 'Close', onclick: () => m.remove() })),
      el('div', { class: 'pstats' }, [[S.briefs, 'briefs'], [S.signed, 'signed'], [S.avgClarity == null ? '—' : S.avgClarity, 'avg clarity'], [S.clientsSigned, 'client sign-offs']].map(([v, l]) => el('div', null, el('b', { text: String(v) }), el('span', { text: l })))),
      el('p', { class: 'dim', style: 'margin:0;font-size:13px', text: 'These numbers are counted from your briefs. They cannot be edited, and there are no star ratings.' }),
      el('label', { class: 'toggle' }, pub, el('span', null, el('b', { text: 'Public profile' }), el('small', { class: 'dim', text: ' — off by default. When on, anyone with the link sees this page, and clients see it next to your marketplace applications.' }))),
      el('label', { class: 'f' }, 'Profile address', slug), prev,
      el('div', { class: 'grid2' }, I('headline', P.headline, 'Websites for restaurants & clinics, in Hindi and English', 'Headline'), I('role', P.role, 'Web designer', 'Role')),
      el('div', { class: 'grid3' }, I('skills', (P.skills || []).join(', '), 'Webflow, SEO, Hindi copy', 'Skills'), I('availability', P.availability, 'Available from Jan', 'Availability'), I('location', P.location, 'Pune, India', 'Location')),
      I('rate', P.rate, '₹1,500 / hour', 'Rate (optional)'), el('label', { class: 'f' }, 'About you', bio),
      el('div', { class: 'grid2' }, I('l_site', L.site, 'https://…', 'Website'), I('l_linkedin', L.linkedin, 'https://linkedin.com/in/…', 'LinkedIn'), I('l_github', L.github, 'https://github.com/…', 'GitHub'), I('l_instagram', L.instagram, 'https://instagram.com/…', 'Instagram')),
      el('label', { class: 'f' }, 'Portfolio links', port), err,
      el('div', { class: 'row' }, el('button', { class: 'btn pri', type: 'button', text: 'Save profile', onclick: async () => { err.textContent = ''; const v = k => (box.querySelector('[data-k="' + k + '"]') || {}).value || '';
        try { const r = await api('profile/me', { public: pub.checked, slug: slug.value, headline: v('headline'), role: v('role'), skills: v('skills'), availability: v('availability'), location: v('location'), rate: v('rate'), bio: bio.value, links: { site: v('l_site'), linkedin: v('l_linkedin'), github: v('l_github'), instagram: v('l_instagram') }, portfolio: port.value.split(/\n+/).map(x => x.trim()).filter(Boolean) }, 'PUT');
          toast(r.profile.public ? 'Profile saved and public' : 'Profile saved (private)', 'ok'); if (r.profile.public) prev.focus(); } catch (x) { err.textContent = x.message; } } }), el('a', { class: 'btn ghost', href: 'market.html', text: 'Marketplace →' })));
    const m = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Your freelancer profile', onclick: e => { if (e.target === m) m.remove(); } }, box);
    m.addEventListener('keydown', e => { if (e.key === 'Escape') m.remove(); }); document.body.appendChild(m); pub.focus();
  }
  // ---------------- team: owner · editor · viewer ----------------
  async function teamModal(joinTok) {
    if (!acct) { if (joinTok) { location.href = 'signin.html?next=' + encodeURIComponent('console.html?join=' + joinTok); return; } return toast('Teams need a server account — sign in first.', 'warn'); }
    if (joinTok) { try { const r = await api('team/join', { token: joinTok }); toast('You joined ' + r.team + ' as ' + r.role, 'ok'); loadTeam(); } catch (e) { toast(e.message, 'warn'); } }
    let j; try { j = await api('team'); } catch (e) { return toast(e.message, 'warn'); }
    const close = () => m.remove(), body = el('div', { class: 'card stack pmodal' }), m = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Team', onclick: e => { if (e.target === m) close(); } }, body);
    m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    const head = (k, h) => el('div', { class: 'row', style: 'justify-content:space-between' }, el('div', null, el('p', { class: 'kicker', text: k }), el('h3', { text: h })), el('button', { class: 'btn ghost sm', type: 'button', text: 'Close', onclick: close }));
    if (!j.team) { const name = el('input', { class: 'inp', placeholder: (sess.name || 'My') + "'s studio", 'aria-label': 'Team name' }), link = el('input', { class: 'inp', placeholder: 'Paste an invite link', 'aria-label': 'Invite link' });
      body.append(head('Team', 'Work on briefs together'), el('p', { class: 'dim', text: 'Owner invites people with a one-time link. Editors can change team briefs; viewers can only read them. Every change is logged.' }),
        el('div', { class: 'row' }, name, el('button', { class: 'btn pri', type: 'button', text: 'Create a team', onclick: async () => { try { await api('team', { name: name.value }); close(); teamModal(); loadTeam(); } catch (e) { toast(e.message, 'warn'); } } })),
        el('div', { class: 'row' }, link, el('button', { class: 'btn', type: 'button', text: 'Join', onclick: () => { const t = (link.value.match(/join=([\w-]+)/) || [, link.value.trim()])[1]; close(); teamModal(t); } })));
    } else { const T = j.team, own = j.role === 'owner';
      const role = el('select', { class: 'lang', 'aria-label': 'Role for the invite' }, el('option', { value: 'editor', text: 'Editor — can change briefs' }), el('option', { value: 'viewer', text: 'Viewer — read only' })), email = el('input', { class: 'inp', type: 'email', placeholder: 'Email (optional — sent if email is set up)', 'aria-label': 'Invite email' }), out = el('div');
      const log = el('ul', { class: 'tlog2' }); api('team/log').then(r => log.replaceChildren(...(r.log.length ? r.log.slice(0, 30).map(l => el('li', null, el('b', { text: l.who }), ' ' + l.act + (l.brief ? ' “' + l.brief + '”' : ''), el('time', { class: 'mono dim', text: ' · ' + new Date(l.at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) }))) : [el('li', { class: 'dim', text: 'No activity yet.' })]))).catch(() => {});
      body.append(head('Team · you are ' + j.role, T.name),
        el('table', { class: 'bt ttab' }, el('tbody', null, T.members.map(mb => el('tr', null, el('td', null, el('b', { text: mb.name }), el('div', { class: 'dim', style: 'font-size:12px', text: mb.email })),
          el('td', null, own && mb.role !== 'owner' ? el('select', { class: 'lang', 'aria-label': 'Role of ' + mb.name, onchange: async e => { try { await api('team/role', { uid: mb.id, role: e.target.value }); toast(mb.name + ' is now ' + e.target.value, 'ok'); loadTeam(); } catch (x) { toast(x.message, 'warn'); } } }, ['editor', 'viewer'].map(r => el('option', { value: r, text: r, selected: mb.role === r ? true : null }))) : el('span', { class: 'mono', text: mb.role })),
          el('td', null, own && mb.role !== 'owner' ? el('button', { class: 'btn ghost sm', type: 'button', text: 'Remove', onclick: async () => { await api('team/remove', { uid: mb.id }); close(); teamModal(); loadTeam(); } }) : null))))),
        own ? el('div', { class: 'stack' }, el('p', { class: 'kicker', text: 'Invite someone' }), el('div', { class: 'row' }, role, email, el('button', { class: 'btn pri', type: 'button', text: 'Create invite link', onclick: async () => {
          try { const r = await api('team/invite', { role: role.value, email: email.value, origin: location.origin }); const url = location.origin + location.pathname.replace(/[^/]*$/, '') + 'console.html?join=' + r.token;
            out.replaceChildren(el('div', { class: 'note ok' }, el('p', { style: 'margin:0 0 6px', text: (r.emailed ? 'Emailed. ' : '') + 'Send this link — it works once and expires in 7 days:' }), el('code', { class: 'fp', text: url }), ' ', el('button', { class: 'chip', type: 'button', text: 'Copy', onclick: () => copy(url) }))); } catch (x) { toast(x.message, 'warn'); } } })), out) : null,
        el('p', { class: 'kicker', text: 'Activity' }), log,
        el('div', { class: 'row' }, el('button', { class: 'btn ghost sm', type: 'button', text: own ? 'Close the team' : 'Leave the team', onclick: async () => { if (!confirm(own ? 'Close the team for everyone? Briefs stay with whoever wrote them.' : 'Leave ' + T.name + '?')) return; await api('team/remove', {}); close(); teamBriefs = []; teamRole = null; renderList(); toast(own ? 'Team closed' : 'You left the team', 'ok'); } })));
    }
    document.body.appendChild(m); (body.querySelector('input,select,button') || body).focus();
  }

  // your data: export everything, or delete the account and everything with it
  function dataBox(close) {
    const err = el('p', { class: 'err', role: 'alert' }), conf = el('input', { class: 'inp', placeholder: 'Type ' + sess.email + ' to confirm', 'aria-label': 'Type your email to confirm deletion', autocomplete: 'off' });
    const del = el('div', { class: 'stack danger', style: 'display:none' }, el('p', { class: 'note warn', text: 'This deletes your account, every brief, every client workspace link and every file clients sent you. It cannot be undone. Export first if you want a copy.' }), conf, err,
      el('button', { class: 'btn sm bad', type: 'button', text: 'Delete my account permanently', onclick: async () => { err.textContent = '';
        if (conf.value.trim().toLowerCase() !== String(sess.email).toLowerCase()) return (err.textContent = 'Type your email address exactly to confirm.');
        try { if (acct) await api('account/delete', { confirm: conf.value }); else Object.keys(localStorage).filter(k => k.startsWith('ss_')).forEach(k => localStorage.removeItem(k));
          store.set('session', null); location.href = 'index.html?deleted=1'; } catch (x) { err.textContent = x.message; } } }));
    return el('div', { class: 'stack', style: 'margin-top:14px;border-top:1px solid var(--line);padding-top:12px' }, el('p', { class: 'kicker', text: 'Your data' }),
      el('p', { class: 'dim', style: 'margin:0', text: 'Download everything BriefReady keeps about you, or delete it all.' }),
      el('div', { class: 'row' }, el('button', { class: 'btn sm', type: 'button', text: '⇩ Export my data', onclick: async () => {
          try { const data = acct ? await api('account/export') : { exportedAt: new Date().toISOString(), user: { name: sess.name, email: sess.email, mode: 'device' }, briefs };
            download('briefready-data-' + E.ymd(new Date()) + '.json', JSON.stringify(data, null, 2), 'application/json'); toast('Your data was downloaded', 'ok'); } catch (x) { toast('Export failed: ' + x.message, 'warn'); } } }),
        el('button', { class: 'btn ghost sm', type: 'button', text: 'Delete account…', onclick: () => { const show = del.style.display === 'none'; del.style.display = show ? '' : 'none'; if (show) conf.focus(); } })),
      del, el('p', { class: 'mono dim', style: 'font-size:11px;margin:0' }, el('a', { href: 'privacy.html', text: 'Privacy' }), ' · ', el('a', { href: 'terms.html', text: 'Terms' }), ' · ', el('a', { href: 'refund.html', text: 'Refunds' })));
  }
  // ---------------- analysis ----------------
  let lastAI = null;
  async function analyze(opts) {
    if (!cur) return; if (!cur.original.trim()) { toast('Paste a client request first (or pick a sample).', 'warn'); const ta = $('reqIn'); if (ta) ta.focus(); return; }
    /* the client's city named in the request becomes the client place, unless you chose one yourself */
    if (!cur.placeSet) { const AL = { Bangalore: 'Bengaluru', Bombay: 'Mumbai', 'New Delhi': 'Delhi', Gurgaon: 'Gurugram', Calcutta: 'Kolkata', Madras: 'Chennai', Poona: 'Pune' }; const txt = cur.original; let hit = null, at = 1e9;
      allPlaces().forEach(p => { [p.name].concat(Object.keys(AL).filter(k => AL[k] === p.name)).forEach(n => { const m = txt.search(new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i')); if (m >= 0 && m < at) { at = m; hit = p; } }); }); if (hit) cur.client.place = hit.name; }
    // only answers that pass the check can confirm anything; unusual ones are held back and shown to you with a follow-up
    const chk = E.checkAnswers ? E.checkAnswers(cur.answers || '') : (cur.answers || '').split(/\n+/).filter(Boolean).map(line => ({ line, ok: true })); cur.answerIssues = chk.filter(x => !x.ok); const okAns = chk.filter(x => x.ok).map(x => x.line).join('\n');
    // every answer the client gave stays in the record (nothing dropped); a vague one is kept but cannot confirm anything (see below)
    const allAns = (cur.answers || '').split(/\n+/).map(x => x.trim()).filter(Boolean).join('\n');
    const text = cur.original + (allAns ? '\n\nClient answers:\n' + allAns : '');
    const before = res; res = E.analyze(text);
    /* your own suggested default is never read as the client's wording (no "you wrote 'best'") */
    { const spans = [...text.matchAll(/Agreed to the suggestion:\s*“[^”]*”/g)].map(m => [m.index, m.index + m[0].length]); if (spans.length) { const inS = i => spans.some(([a, b]) => i >= a && i < b); const drop = res.vague.filter(v => inS(v.start)); res.vague = res.vague.filter(v => !inS(v.start)); res.questions = res.questions.filter(q => !drop.some(v => q.cite === v.term || (q.q || '').includes('"' + v.term + '"'))); } } lastAI = null; if (opts && opts.version) cur.qmsg = '';
    if ((acct || GUEST) && cfg.llm && text.trim().length > 20 && !(opts && opts.noAI)) {
      try { const j = await api('analyze', { text }); if (j.proposals) { res = E.mergeProposals(res, j.proposals); lastAI = { provider: j.provider, accepted: res.items.filter(i => i.source === 'ai').length, blocked: res.firewall.length }; } }
      catch (e) { lastAI = { error: e.message }; }
    }
    // a decision you recorded is only added when the rules did not already confirm it from the same note (no duplicates)
    const man = (cur.manual || []).filter(m => !res.items.some(i => i.slot === m.slot && i.status === 'confirmed' && i.quote && m.quote.includes(i.quote.text)));
    if (man.length) { const fw = res.firewall || []; res = E.mergeProposals(res, man.map(m => ({ slot: m.slot, value: m.value, status: 'confirmed', quote: m.quote }))); res.firewall = fw.concat(res.firewall.slice(fw.length)); res.items.forEach(i => { if (i.source === 'ai' && cur.manual.some(m => m.quote === i.quote.text)) { i.source = 'you'; i.reason = 'Confirmed by the client — recorded by you from their reply.'; } }); }
    // an answer to a question is that decision, in the client's own full words (not re-read as one block, so nothing they listed is dropped)
    // "I don't know yet" is the client's answer for that decision: nothing from their other answers may fill it in
    // a vague answer to a question keeps the decision Unclear (with the client's words), a clear one confirms it
    const vagueOf = v => (cur.answerIssues || []).find(x => x.line.includes(v.slice(0, 60)));
    const ansS = Object.entries(cur.ansSlots || {}).filter(([sl, v]) => v && allAns.includes(v.slice(0, 60))), idk = Object.keys(cur.ansIdk || {}).filter(sl => !(cur.ansSlots || {})[sl]);
    const vagueSlots = (cur.answerIssues || []).filter(x => x.slot && !ansS.some(([sl]) => sl === x.slot)).map(x => x.slot);
    if (ansS.length || idk.length || vagueSlots.length) { const cut = cur.original.length, fw = res.firewall || [], own = sl => ansS.some(([s2]) => s2 === sl) || idk.includes(sl) || vagueSlots.includes(sl), inAns = i => i.quote && i.quote.start != null && i.quote.start >= cut, fromReq = sl => res.items.some(i => i.slot === sl && i.status !== 'missing' && !inAns(i)), side = sl => ['type', 'platform', 'tech', 'design', 'approver', 'audience', 'content'].includes(sl) && !own(sl) && fromReq(sl);   /* an answer to one question never silently changes another decision the request already settled ("लोगो हम खुद देंगे" is not a new project type) */
      const base = Object.assign({}, res, { items: res.items.filter(i => !((own(i.slot) || side(i.slot)) && inAns(i))) });
      /* an answer that also talks about another decision ("…support please. Budget can stretch to ₹35,000") keeps only its own part on this line; the rest is read for that other decision */
      const focus = (sl, v) => { const ss = v.split(/(?<=[.!?।])\s+/); if (ss.length < 2) return v; const other = x => (sl !== 'budget' && /₹|\brs\.?\s*\d|\binr\b|\bbudget\b|बजट|बजेट|\b\d+\s*k\b|\d{2,3},\d{3}/i.test(x)) || (sl !== 'deadline' && /\b(deadline|launch|go live)\b|\b\d{1,2}\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(x)); const k = ss.filter(x => !other(x)); return k.length ? k.join(' ') : v; };
      ansS.forEach(a => { a[1] = focus(a[0], a[1]); });
      res = E.mergeProposals(base, ansS.map(([sl, v]) => { const q = v.length > 230 ? v.slice(0, 230) : v, vg = /^Agreed to the suggestion/.test(v) ? null : vagueOf(v), cond = /\b(agar|if|warna|otherwise|nahi to|nahin to|only if|unless|depends)\b|अगर|वरना|नहीं तो|जर |नाहीतर/i.test(v); return { slot: sl, value: q.length > 160 ? q.slice(0, 157) + '…' : q, status: vg || cond ? 'unclear' : 'confirmed', quote: q }; }));   /* "18k agar listing bhi, warna 15k" from the client link stays To be confirmed, the same rule as everywhere else */
      res.firewall = fw.concat(res.firewall.slice(fw.length)); res.items.forEach(i => { if (i.source === 'ai' && ansS.some(([sl, v]) => sl === i.slot && v.startsWith(i.quote.text))) { i.source = 'client answer'; i.reason = 'The client answered this question directly.'; } }); }
    if (before && opts && opts.version) { const d = E.diff(before, res), pv = cur.versions[cur.versions.length - 1] || {}, pa = pv.ans || ''; cur.versions.push({ at: Date.now(), clarity: res.scores.clarity, changes: d.changes, label: opts.version, snap: snap(res), ans: okAns, said: (okAns.indexOf(pa) === 0 ? okAns.slice(pa.length) : okAns).trim().slice(0, 1500) }); if (d.changes.length) notify('Brief updated', d.changes.length + ' decision(s) changed — clarity ' + before.scores.clarity + ' → ' + res.scores.clarity); }
    if (res.lang && res.lang.code !== 'en' && I.font) I.font(res.lang.code);
    /* the client's language is the default for questions and the client link, whichever way you reach them */ const lq0 = res.lang && (res.lang.hinglish ? 'hl' : res.lang.code); if (!cur.qlang && lq0 && lq0 !== 'en' && res.questions.some(q => q.loc && q.loc[lq0])) cur.qlang = lq0;   // the client's script gets its own font, loaded only when needed
    if (!cur.versions.length) cur.versions.push({ at: Date.now(), clarity: res.scores.clarity, changes: [], label: 'first analysis', snap: snap(res) }); else if (!cur.versions[0].snap && cur.versions.length === 1) cur.versions[0].snap = snap(res);
    if (cur.title === 'Untitled brief' && res.items.find(i => i.slot === 'type' && i.status !== 'missing')) { const ty = String(res.items.find(i => i.slot === 'type').value), biz = String((cur.original.match(/\b(?:called|named|brand(?:ed)? as)\s+["“']?([A-Z][\w&'.-]+(?:\s+[A-Z][\w&'.-]+){0,3})/) || [])[1] || '').split(/[.!?,;]\s/)[0].replace(/[.,;:!?]+$/, ''); cur.title = (biz || cur.client.name || '').trim() ? (biz || cur.client.name) + ' · ' + ty : ty.charAt(0).toUpperCase() + ty.slice(1) + ' project'; };
    /* no project type found: name the brief after the client or the first words, so it can be found again */ if (cur.title === 'Untitled brief' && cur.original.trim() && !res.notRequest) { const who = clientName() || (cur.original.match(/(?:^|\n|[-—–]\s*)([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\s*$/) || [])[1] || ''; const first = cur.original.trim().split(/[.!?\n]/)[0].replace(/^(hi|hello|hey|namaste|namaskar|नमस्ते|नमस्कार)[,!\s]*/i, '').slice(0, 42).trim(); cur.title = who ? who + ' · request' : first ? first + (cur.original.trim().length > 42 ? '…' : '') : 'Untitled brief'; }
    pulse(4); SFX.tone(2, .2); persist(); render();
  }
  // the complete draft brief: original quoted, confirmed / unclear / missing, editable brief (with your edits), checklist, questions
  function fullDraft() {
    if (!res) return '';
    const r2 = Object.assign({}, resolved(), { checklist: resolved().checklist.map(c => Object.assign({}, c, { done: !!cur.checks[c.text] })) });
    let md = E.toMarkdown(r2, cur.title, { extraQs: cur.extraQs || [] });
    if (cur.qmsg) md += '\n\n## Message to send the client (edited)\n' + cur.qmsg;
    return md;
  }
  // a version keeps what each decision said at that moment, so any two versions can be compared line by line
  function snap(r) { const oL = (cur && cur.original || '').length, o = {}; E.SLOTS.forEach(sl => { const its = r.items.filter(i => i.slot === sl.id && i.status !== 'missing'); const said = its.map(i => i.quote && i.quote.text && (i.quote.start == null || i.quote.start > oL) ? i.quote.text : '').filter(Boolean).join(' · ').slice(0, 220); o[sl.id] = [r.slotStatus[sl.id], its.map(i => i.value).join('; ').slice(0, 160), said]; }); return o; }
  const vName = v => 'v' + (cur.versions.indexOf(v) + 1);
  let cmpSel = null;   // [older, newer] picked from the timeline
  function compareBox() {
    const vs = cur.versions.filter(v => v.snap); if (vs.length < 2) return el('p', { class: 'dim', style: 'margin:0', text: 'Compare appears once there are two versions — send the client\'s answers and press Re-analyse.' });
    const opt = v => el('option', { value: String(v.at), text: vName(v) + ' · ' + v.label + ' · ' + v.clarity + '/100' });
    const a = el('select', { class: 'lang', 'aria-label': 'Older version' }, vs.map(opt)), b = el('select', { class: 'lang', 'aria-label': 'Newer version' }, vs.map(opt));
    const pick = cmpSel && vs.includes(cmpSel[0]) && vs.includes(cmpSel[1]) ? cmpSel : [vs[vs.length - 2], vs[vs.length - 1]];
    a.value = String(pick[0].at); b.value = String(pick[1].at);
    const all = el('input', { type: 'checkbox', 'aria-label': 'Show unchanged decisions' });
    const out = el('div', { class: 'vcmp' }), ST = { confirmed: '✓ confirmed', unclear: '? unclear', missing: '— missing' }, RANK = { missing: 0, unclear: 1, confirmed: 2 };
    const cell = (x, other, side) => { const ch = x[1] !== other[1] || x[0] !== other[0]; return el('td', { class: 'st-' + x[0] }, el('span', { class: 'vst ' + x[0], text: ST[x[0]] }), x[1] ? el(ch ? (side === 'old' ? 'del' : 'mark') : 'span', { class: 'vval notranslate', text: x[1] }) : null,
      side === 'new' && ch && x[2] && x[2] !== other[2] ? el('small', { class: 'vsaid notranslate', text: 'Client wrote: “' + x[2] + '”' }) : null); };
    const draw = () => { let A = vs.find(v => String(v.at) === a.value), B = vs.find(v => String(v.at) === b.value); if (vs.indexOf(A) > vs.indexOf(B)) [A, B] = [B, A]; cmpSel = [A, B]; out.textContent = ''; let n = 0, up = 0, down = 0;
      const rows = E.SLOTS.map(sl => { const x = A.snap[sl.id] || ['missing', ''], y = B.snap[sl.id] || ['missing', '']; const ch = x[0] !== y[0] || x[1] !== y[1]; if (ch) { n++; if (RANK[y[0]] > RANK[x[0]]) up++; else if (RANK[y[0]] < RANK[x[0]]) down++; }
        if (!ch && !all.checked) return null;
        return el('tr', { class: ch ? 'chg' + (RANK[y[0]] > RANK[x[0]] ? ' up' : RANK[y[0]] < RANK[x[0]] ? ' down' : '') : 'same' }, el('th', { text: sl.label }), cell(x, y, 'old'), cell(y, x, 'new')); }).filter(Boolean);
      const d = B.clarity - A.clarity;
      out.append(el('div', { class: 'vsum' }, el('b', { class: 'vbig', text: vName(A) + ' → ' + vName(B) }), el('span', { class: 'vchip', text: n + ' of ' + E.SLOTS.length + ' decisions changed' }), up ? el('span', { class: 'vchip ok', text: up + ' now clearer' }) : null, down ? el('span', { class: 'vchip bad', text: down + ' got less clear' }) : null, el('span', { class: 'vchip ' + (d >= 0 ? 'ok' : 'bad'), text: 'clarity ' + A.clarity + ' → ' + B.clarity + ' (' + (d >= 0 ? '+' : '') + d + ')' })),
        rows.length ? el('table', { class: 'bt vtab' }, el('thead', null, el('tr', null, el('th', { text: 'Decision' }), el('th', { text: vName(A) + ' · ' + A.label }), el('th', { text: vName(B) + ' · ' + B.label }))), el('tbody', null, rows)) : el('p', { class: 'dim', text: 'No decision changed between these two versions.' }),
        B.said ? el('details', { class: 'vreply' }, el('summary', null, el('b', { text: 'What the client sent for ' + vName(B) })), el('blockquote', { class: 'notranslate', text: B.said })) : null); };
    a.addEventListener('change', draw); b.addEventListener('change', draw); all.addEventListener('change', draw); draw();
    return el('div', { class: 'stack' }, el('div', { class: 'row' }, a, el('span', { class: 'dim', text: 'vs' }), b, el('label', { class: 'mono dim vall' }, all, ' show unchanged')), out);
  }
  // the version timeline: v1 → v2 → v3 with the clarity score climbing; pick any step to compare it with the one before
  function versionTimeline(onPick) {
    const vs = cur.versions; if (!vs.length) return el('p', { class: 'dim', text: 'No versions yet.' });
    const max = Math.max(...vs.map(v => v.clarity), 1);
    const strip = el('ol', { class: 'vline', 'aria-label': 'Versions of this brief' }, vs.map((v, i) => { const d = i ? v.clarity - vs[i - 1].clarity : null;
      return el('li', null, el('button', { type: 'button', class: 'vnode' + (cmpSel && cmpSel[1] === v ? ' on' : ''), disabled: !i || !v.snap || !vs[i - 1].snap ? true : null, title: i ? 'Compare ' + vName(vs[i - 1]) + ' with ' + vName(v) : 'First version', onclick: () => { cmpSel = [vs[i - 1], v]; onPick && onPick(); } },
        el('b', { text: vName(v) }), el('span', { class: 'vbar' }, el('i', { style: 'height:' + Math.max(8, Math.round(v.clarity / max * 100)) + '%' })), el('strong', { text: String(v.clarity) }),
        d != null ? el('em', { class: d >= 0 ? 'ok' : 'bad', text: (d >= 0 ? '+' : '') + d }) : el('em', { text: 'start' }), el('small', { text: v.label }))); }));
    const list = el('ul', { class: 'diff' }, vs.slice().reverse().map(v => el('li', null, el('b', { text: vName(v) + ' · ' + v.label + ' · ' + new Date(v.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + ' · clarity ' + v.clarity }),
      v.changes.length ? el('ul', null, v.changes.map(c => el('li', { class: ['missing', 'unclear', 'confirmed'].indexOf(c.to) > ['missing', 'unclear', 'confirmed'].indexOf(c.from) ? 'up' : 'down', text: c.slot + ': ' + c.from + ' → ' + c.to }))) : null,
      v.said ? el('small', { class: 'dim notranslate vquote', text: '“' + v.said.replace(/\s+/g, ' ').slice(0, 140) + (v.said.length > 140 ? '…' : '') + '”' }) : null)));
    return el('div', { class: 'stack' }, strip, list);
  }
  // starter templates: the questions each kind of project always needs, added to the client questions
  const TPL = [
    ['Website', '🌐', ['Which pages do you need, and what goes on each one?', 'Will you edit text and photos yourself after launch (CMS), or should we?', 'Do you already own the domain name and hosting?', 'Which languages should the site be in?', 'Is basic SEO (titles, Google listing) part of the work?']],
    ['Online store', '🛒', ['How many products at launch, and who uploads them?', 'Which payment methods: UPI, cards, cash on delivery?', 'Where do you ship, and how is the delivery charge worked out?', 'Do you need GST invoices from the store?', 'What is your return and refund rule?']],
    ['Mobile app', '📱', ['Android, iPhone, or both?', 'Who owns the Play Store / App Store developer accounts?', 'Does it need to work without internet?', 'Do you need push notifications?', 'Is there an admin panel to manage users and content?']],
    ['Logo & branding', '✒', ['How many logo concepts should we show first?', 'Which files do you need (SVG, PNG, PDF), and in which colours?', 'Where will the logo be used most: signboard, app icon, packaging, social media?', 'Any colours, symbols or styles to avoid?', 'Do you also need a business card or a brand guide?']],
    ['Video / reel', '🎬', ['How long should it be, and for which platform (Reels, YouTube, ad)?', 'Which shape: vertical 9:16, square or wide 16:9?', 'Who provides the footage, and do we shoot anything?', 'Voice-over or captions — in which language?', 'Is licensed music needed, or royalty-free is fine?']],
    ['Social media', '📣', ['Which platforms, and how many posts per week?', 'For how many months?', 'Who writes the captions, and in which language?', 'Who approves each post before it goes live, and how fast?', 'Is paid advertising (and its budget) part of this?']]];
  // what the client sees as the project name: no old "Demo N ·" prefix or (notes in brackets)
  const clientTitle = () => String(cur.title || 'Your project').replace(/^(\w)/, c => c.toUpperCase()).replace(/^Demo \d+\s*·\s*/, '').replace(/\s*\([^)]*\)\s*$/, '').trim() || 'Your project';
  // AI second opinion: what the rules missed, each note quoting the request word for word; notes with an invented quote or number are blocked by the server
  const reviews = {};
  function secondOpinion(r) {
    const box = el('div', { class: 'card stack aiop', style: 'margin-top:14px' }), key = cur.id + ':' + cur.original.length + ':' + (cur.answers || '').length, out = el('div', { class: 'stack' });
    const can = (acct || GUEST) && cfg.llm;
    const draw = () => { out.textContent = ''; const v = reviews[key]; if (!v) return;
      if (v.loading) return out.appendChild(el('p', { class: 'dim', text: 'Reading the request a second time…' }));
      if (v.error) return out.appendChild(el('p', { class: 'note warn', text: 'Second opinion unavailable: ' + v.error }));
      const KIND = { missed: 'Missed', risk: 'Risk', ambiguous: 'Ambiguous' };
      out.appendChild(el('p', { class: 'mono dim', text: (v.notes.length ? v.notes.length + ' note(s)' : 'Nothing missed') + ' · via ' + v.provider + (v.blocked.length ? ' · ' + v.blocked.length + ' blocked by the firewall' : '') }));
      if (v.notes.length) out.appendChild(el('ul', { class: 'aion' }, v.notes.map(n => { const have = (cur.extraQs || []).includes(n.ask);
        return el('li', { class: 'k-' + n.kind }, el('span', { class: 'aik', text: KIND[n.kind] }), el('b', { text: n.point }), el('q', { class: 'notranslate', text: n.quote }),
          n.ask ? el('div', { class: 'row' }, el('span', { class: 'dim', text: 'Ask: ' + n.ask }), el('button', { class: 'chip', type: 'button', disabled: have ? true : null, text: have ? '✓ In client questions' : '+ Add to client questions', onclick: e => { cur.extraQs = (cur.extraQs || []).concat(n.ask); persist(); e.currentTarget.disabled = true; e.currentTarget.textContent = '✓ In client questions'; toast('Added to Client questions', 'ok'); } })) : null); })));
      if (v.blocked.length) out.appendChild(el('details', { class: 'morechecks' }, el('summary', { text: 'Blocked by the firewall · ' + v.blocked.length }), el('ul', { class: 'diff' }, v.blocked.map(x => el('li', { class: 'down', text: x.point + ' — blocked: ' + x.why })))));
    };
    const run = async () => { reviews[key] = { loading: true }; draw(); const found = E.SLOTS.map(sl => sl.label + ': ' + r.slotStatus[sl.id] + (r.items.filter(i => i.slot === sl.id && i.status !== 'missing').map(i => ' — ' + i.value).join('') || '')).join('\n');
      try { const j = await api('review', { text: cur.original + (cur.answers ? '\n\nClient answers:\n' + cur.answers : ''), found }); reviews[key] = { notes: j.notes || [], blocked: j.blocked || [], provider: j.provider }; } catch (e) { reviews[key] = { error: e.message }; } draw(); };
    box.append(el('div', { class: 'row', style: 'justify-content:space-between;align-items:center' }, el('div', null, el('p', { class: 'kicker', text: 'AI second opinion' }), el('p', { class: 'dim', style: 'margin:0', text: can ? 'A second reader (' + cfg.llm + ') looks for what the rules missed. A note is shown only if its quote is word for word in the request and every number in the finding was written by the client. Phone numbers and email addresses are hidden before the text is sent.' : (cfg.llm ? 'Sign in or continue as a guest to use the AI second opinion.' : 'The AI second opinion needs the server online with an AI key; the rules engine result above is complete without it.') })),
      can ? el('button', { class: 'btn sm', type: 'button', text: reviews[key] && !reviews[key].loading ? '↻ Ask again' : '✦ Get a second opinion', onclick: run }) : null), out);
    draw(); return box;
  }
  function applyTemplate(name) { const t = TPL.find(x => x[0] === name); if (!t || !cur) return; cur.template = name; const have = new Set(cur.extraQs || []); cur.extraQs = (cur.extraQs || []).concat(t[2].filter(q => !have.has(q)));
    if (cur.title === 'Untitled brief') cur.title = name + ' · new'; persist(); render(); renderList(); toast(t[2].length + ' ' + name.toLowerCase() + ' questions added to Client questions', 'ok'); }
  function loadSample(k) { if (!cur) return; cur.original = E.SAMPLES[k]; cur.answers = ''; cur.versions = []; cur.title = 'Sample · ' + k; tab = 0; analyze(); }

  // ---------------- tabs ----------------
  const TABS = [['cc_analyze', 'Analyze'], ['cc_brief', 'Brief'], ['cc_questions', 'Questions'], [null, 'Timeline & effort'], [null, 'Proposal & invoice'], ['cc_map', 'Map'], ['cc_ledger', 'Change log'], [null, 'Sign-off'], ['cc_lab', 'Test lab'], [null, 'Client']];
  let clientBadge = 0;
  let moreOpen = store.get('moreTools', false);
  function renderTabs() { const n = $('tabs'); n.textContent = ''; const showAll = moreOpen || (tab > 2 && tab !== 9);
    [0, 1, 2, 9, 3, 4, 5, 6, 7, 8].forEach(i => { const [k, d] = TABS[i]; if (i > 2 && i !== 9 && !showAll) return; if (i === 9) { n.appendChild(el('button', { role: 'tab', type: 'button', class: 'ctab', 'aria-selected': String(tab === 9), onclick: () => go(9) }, el('i', { text: '◎' }), 'Client', clientBadge ? el('b', { class: 'tbadge', 'aria-label': clientBadge + ' new', text: String(clientBadge) }) : null)); } else n.appendChild(el('button', { role: 'tab', type: 'button', class: i > 2 ? 'xtra' : '', 'aria-selected': String(i === tab), onclick: () => go(i) }, el('i', { text: i + 1 }), k ? t(k) : d)); if (i === 9) n.appendChild(el('button', { type: 'button', class: 'moretabs', 'aria-expanded': String(showAll), onclick: () => { moreOpen = !showAll; store.set('moreTools', moreOpen); if (!moreOpen && tab > 2 && tab !== 9) tab = 0; render(); } }, showAll ? 'Fewer tools ▴' : 'More tools ▾ (' + (TABS.length - 4) + ')')); }); }
  function go(i) { tab = i; setTimeout(() => jlDraw && jlDraw(), 350); store.set('tab', i); try { sessionStorage.setItem('br_tab_' + sess.email, i); } catch (e) {} selIdx = -1; render(); SFX.tone(i, .12); }
  const WHAT = { 9: 'Everything your client does on their link, in one place: answers, line-by-line review, change requests, files and voice notes, their signature, payments and messages.', 3: 'Checks if the deadline is realistic (working days, weekends, public holidays) and lets you choose how many hours to quote.', 4: 'Turns the brief into a priced proposal with GST, payment milestones and a scan-to-pay UPI code.', 5: 'Shows where your client is and the best times for a call when you are both working.', 6: 'After the client signs, paste any new request here. It tells you if it is extra work and keeps a tamper-proof log of hours.', 7: 'Approve the agreed brief. The approval gets a fingerprint, so anyone can later check that nothing changed.', 8: 'Proof the engine works: ' + E.CORPUS.length + ' test requests in English, Hinglish, Hindi, Marathi, Tamil, Bengali and Gujarati run live. Try typing a detail the client never said and watch it get blocked.' };
  // one current value per decision for every tool (timeline, proposal, CLARA, exports): your edit wins, then the client's answer, then the request
  function currentValues() { if (!res || !cur) return; const f = sl => (res.brief || []).find(x => x.slot === sl), val = sl => cur.edits && cur.edits[sl] != null ? String(cur.edits[sl]) : (f(sl) && f(sl).confirmed ? String(f(sl).value || '') : '');
    const dv = val('deadline'); if (dv) { let d = null; try { d = E.parseDate(dv, new Date()); } catch (e) {} if (d && !isNaN(d) && (!res.timing || res.timing.date !== E.ymd(d))) { const now = new Date(), wd = E.workingDays(now, d); res.timing = { date: E.ymd(d), workingDays: wd, capacityHours: wd * 6, fits: wd * 6 >= res.effort.p50, weekend: [0, 6].includes(d.getDay()), past: d < now, from: 'current' }; } }
    const bv = val('budget'); if (bv && /\d/.test(bv) && !/(^|[\s(:₹])-\s*(₹|rs\.?\s*)?\d/i.test(bv)) { let m = null; try { const one = bv.match(/(?:₹|rs\.?\s*|inr\s*|\$|€|£)?\s*\d[\d,]*(?:\.\d+)?\s*(?:k\b|thousand|lakhs?|lacs?|l\b|crores?|cr\b)?/i); m = one ? E.parseMoney(one[0]) : null; } catch (e) {}   /* the first amount only: '40k (55k after call)' is not 40,55,000 */ if (m && m.value) { let it = res.items.find(i => i.slot === 'budget' && i.status === 'confirmed' && !i.amount) || null; if (cur.edits && cur.edits.budget != null) { res.items.forEach(i => { if (i.slot === 'budget') delete i.amount; }); it = res.items.find(i => i.slot === 'budget') || null; if (!it) { it = { slot: 'budget', status: 'confirmed', value: bv, quote: { text: bv }, source: 'you' }; res.items.push(it); } } if (it && !it.amount) it.amount = { value: m.value, currency: m.currency || 'INR' }; } } }
  /* the resolved brief: every tool reads this, so an edit, a client answer or an accepted change shows the same everywhere */
  function moneyAll(v) { const out = []; String(v || '').replace(/(?:₹|rs\.?\s*|inr\s*|\$|€|£)?\s*\d[\d,]*(?:\.\d+)?\s*(?:k\b|thousand|lakhs?|lacs?|l\b|crores?|cr\b)?/gi, a => { try { const m = E.parseMoney(a); if (m && m.value >= 100) out.push(m); } catch (e) {} return a; }); return out; }
  function budgetOf(r) { const it = (r || resolved() || { items: [] }).items.find(i => i.slot === 'budget' && (i.amount || moneyAll(i.value).length)); if (!it) return null; const all = moneyAll(it.value); const a = it.amount || all[0]; const same = all.filter(x => !a || x.currency === a.currency); const cap = same.length ? same.reduce((m, x) => x.value > m.value ? x : m) : a; return Object.assign({}, it, { amount: a, cap: cap || a, range: same.length > 1 }); }
  /* who the client is: the name typed in, else the decision maker the client named */
  function clientName() { if (cur && cur.client && cur.client.name) return cur.client.name; const a = res && res.items.find(i => i.slot === 'approver' && i.status === 'confirmed'); const n = a && (String((cur.edits || {}).approver || a.value).match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/) || [])[1]; return n && !/^(The|I|We|My|Our|Agreed|Me)$/.test(n) ? n : ''; }
  /* an accepted change ("add a blog") takes that item off the "Not included" list */
  function excludedNow() { if (!res || !res.excluded) return []; const ch = (cur && cur.agreedChanges || []).map(c => c.text).join(' \n '); return res.excluded.filter(e => !e.name.split(/[ \/]+/).filter(w => w.length > 3 && !/^(online|user|accounts)$/i.test(w)).concat(e.name.split(/[ \/]+/)[0]).some(w => new RegExp('\\b' + w.replace(/[^\w]/g, ''), 'i').test(ch))); }
  /* deliverables come from the resolved brief: an edit, an answer or an accepted change updates the list; a removed or conditional line drops off */
  function checklistOf(items, r) { const out = []; items.filter(i => i.status === 'confirmed' && !i.na && ['type', 'scope', 'features', 'platform', 'content', 'design', 'tech'].includes(i.slot) || i.agreed).forEach(it => { const t = String(it.value).replace(/ \(edited by you\)$/, ''); if (!out.some(c => c.text === t)) out.push({ text: t, cite: it.quote ? it.quote.text || null : null, done: false }); });
    ((r.items.find(i => i.pages) || {}).pages || []).forEach(p => { if (!out.some(c => c.text.toLowerCase().includes(p))) out.push({ text: p.replace(/^\w/, c => c.toUpperCase()) + ' page', cite: p, done: false }); });
    E.SLOTS.filter(s => s.pri === 1).forEach(s => { if (!items.some(i => i.slot === s.id && i.status === 'confirmed')) out.push({ text: s.label + ' — To be confirmed', cite: null, tbc: true, done: false }); }); return out; }
  function resolved() { if (!res || !cur) return res; const ed = cur.edits || {};
    const label = sl => { const f = res.brief.find(b => b.slot === sl); return f ? f.label : sl; };
    const ch = (cur.agreedChanges || []).map((c, i) => ({ slot: 'chg' + (i + 1), label: 'Agreed change ' + (i + 1), value: c.text + (c.hrs ? ' (about ' + c.hrs + ' h, agreed with the client)' : ' (agreed with the client)'), status: 'confirmed', confirmed: true, agreed: true, cites: [c.text], reason: 'Change accepted after sign-off.' }));
    const brief = res.brief.map(f => ed[f.slot] != null ? Object.assign({}, f, { value: String(ed[f.slot]) + ' (edited by you)', confirmed: true, edited: true }) : f).concat(ch);
    const seen = {}, items = [];
    res.items.forEach(i => { if (ed[i.slot] == null) return items.push(i); if (seen[i.slot]) return; seen[i.slot] = 1; const v = String(ed[i.slot]); const am = i.slot === 'budget' && !/(^|[\s(:₹])-\s*(₹|rs\.?\s*)?\d/i.test(v) ? (moneyAll(v)[0] || null) : null; items.push(Object.assign({}, i, { label: label(i.slot), value: v + ' (edited by you)', status: 'confirmed', quote: null, edited: true, reason: 'Edited by you.' }, i.slot === 'budget' ? { amount: am } : {})); });
    Object.keys(ed).forEach(sl => { if (!seen[sl] && ed[sl] != null && String(ed[sl]).trim()) items.push({ slot: sl, label: label(sl), value: String(ed[sl]) + ' (edited by you)', status: 'confirmed', quote: null, edited: true, amount: sl === 'budget' ? moneyAll(ed[sl])[0] || null : undefined }); });
    ch.forEach(c => items.push(c));
    const planned = cur.quote || res.effort.p50; let timing = res.timing;
    if (timing && timing.date) { const now = new Date(), dl = new Date(timing.date + 'T00:00:00'), cc = placeOf(cur.client.place).cc; const hol = [...new Set([now.getFullYear(), dl.getFullYear()])].reduce((a, y) => { const h = live.hol[cc + y]; if (!h) { holidays(cc, y).catch(() => {}); if (cc === 'IN' && window.SS_IN_HOLIDAYS) return a.concat(Object.keys(window.SS_IN_HOLIDAYS).filter(d => d.startsWith(y))); } return a.concat(Object.keys((h || {}).map || {})); }, []);   /* the same public holidays the Timeline tab uses */ const wd = E.workingDays(now, dl, hol); timing = Object.assign({}, timing, { workingDays: wd, capacityHours: wd * 6, fits: wd * 6 >= planned, past: dl < now }); }
    const counts = { confirmed: items.filter(i => i.status === 'confirmed').length, unclear: items.filter(i => i.status === 'unclear').length, missing: items.filter(i => i.status === 'missing').length };
    return Object.assign({}, res, { brief, items, timing, counts: Object.assign({}, res.counts, counts), effort: Object.assign({}, res.effort, { planned }), signed: cur.signed ? { by: cur.signed.by || cur.signed.name || 'you', stale: signedStale() } : null, clientSign: cur.clientSign || null, agreed: ch.map(c => c.value), payments: cur.payView || null, excluded: excludedNow(), checklist: checklistOf(items, res), scores: (() => { let got = 0, tot = 0; E.SLOTS.forEach(sl => { const its = items.filter(i => i.slot === sl.id); const st = its.some(i => i.status === 'confirmed') ? 1 : its.some(i => i.status === 'unclear') ? 0.4 : 0; tot += sl.w; got += sl.w * st; }); const vg = (res.vague || []).filter(v => ed[v.slot] == null).length; return Object.assign({}, res.scores, { clarity: Math.max(0, Math.round(got / tot * 100 - Math.min(20, vg * 2))) }); })(), vague: (res.vague || []).filter(v => ed[v.slot] == null), questions: (res.questions || []).filter(q => !q.slot || !items.some(i => i.slot === q.slot && i.status === 'confirmed' && (i.edited || i.source === 'client' || i.source === 'client answer' || i.source === 'you'))) }); }
  function render() { currentValues(); clearTimeout(render.jl); render.jl = setTimeout(() => jlDraw && jlDraw(), 450); renderTabs(); const p = $('pane'); p.textContent = ''; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; if (!cur) return p.appendChild(el('div', { class: 'card startcard' }, el('h2', { text: 'No brief open' }), el('p', { class: 'dim', text: 'Create a brief to begin.' }), el('button', { class: 'btn pri', type: 'button', text: '+ New brief', onclick: () => $('newBrief').click() })));
    if (WHAT[tab]) p.appendChild(el('p', { class: 'whatis', text: WHAT[tab] })); [paneAnalyze, paneBrief, paneQuestions, paneTimeline, paneProposal, paneMap, paneLedger, paneSign, paneLab, paneClient][tab](p); I.apply(p); renderSide(); }

  const pill = s => el('span', { class: 'pill ' + s, text: t('st_' + s) });
  function gauge(label, val, inv, suffix, shown, tip) { const good = inv ? 100 - val : val; const col = good > 70 ? 'var(--ok)' : good > 40 ? 'var(--warn)' : 'var(--bad)'; const g = el('div', { class: 'g', title: tip || null }, el('b', { text: shown != null ? shown : val + (suffix || '') }), el('span', { text: label }), tip ? el('small', { class: 'gtip', text: tip }) : null, el('div', { class: 'bar2' }, el('i', { style: 'width:0;background:' + col }))); requestAnimationFrame(() => { g.querySelector('i').style.width = val + '%'; }); return g; }
  function highlighted(r, onPick) {
    const box = el('div', { class: 'orig notranslate', translate: 'no' }); const marks = []; r.vague.forEach(v => marks.push([v.start, v.end, 'v', null, v]));
    r.items.filter(i => i.quote && i.quote.start != null).forEach(i => marks.push([i.quote.start, i.quote.end, i.status === 'confirmed' ? 'c' : 'u', i]));
    marks.sort((a, b) => a[0] - b[0] || (b[1] - b[0]) - (a[1] - a[0])); let pos = 0; const s = r.original;
    for (const m of marks) { if (m[0] < pos) continue; if (m[0] > pos) box.appendChild(document.createTextNode(s.slice(pos, m[0]))); const mk = el('mark', { class: m[2], tabindex: 0, title: m[3] ? m[3].label + ' — ' + m[3].status : 'Vague: ' + m[4].why, text: s.slice(m[0], m[1]) }); mk.addEventListener('click', () => onPick(m[3] || { vague: m[4] })); box.appendChild(mk); pos = m[1]; }
    box.appendChild(document.createTextNode(s.slice(pos))); return box;
  }

  function paneAnalyze(p) {
    const ta = el('textarea', { id: 'reqIn', 'data-i18n-ph': 'cc_paste', 'aria-label': 'Client request' }); ta.value = cur.original;
    // editing the request after an analysis: say plainly that the results below are from the earlier text, and offer a re-run
    const stale = el('div', { class: 'stalebar', role: 'status', hidden: true }, el('span', { text: 'You changed the request — the results below are from the earlier version.' }), el('button', { class: 'btn pri', type: 'button', text: 'Re-analyse', onclick: () => { analyze({ version: 'edited request' }); } }));
    const markStale = () => { stale.hidden = !(res && res.original !== undefined && ta.value.trim() && ta.value !== res.original.split('\n\nClient answers:\n')[0]); };
    ta.addEventListener('input', () => { cur.original = ta.value; persist(); markStale(); });
    ta.addEventListener('paste', () => setTimeout(() => { cur.original = ta.value; if (cur.original.trim().length > 10) { analyze({ version: 'pasted request' }); toast('Analyzed automatically — results below', 'ok'); } }, 60));
    const mic = el('button', { class: 'ibtn', type: 'button', 'aria-label': 'Dictate the request', title: 'Dictate (any language)' }, '🎙'); mic.addEventListener('click', () => dictate(mic, txt => { ta.value += (ta.value ? ' ' : '') + txt; cur.original = ta.value; persist(); }));
    const cname = el('input', { class: 'inp', placeholder: 'Client name', 'aria-label': 'Client name', value: cur.client.name || '' }); cname.addEventListener('input', () => { cur.client.name = cname.value; persist(); });
    const place = placeSelect(cur.client.place, v => { cur.client.place = v; cur.placeSet = true; persist(); });
    const samples = el('div', { class: 'row' }, el('span', { class: 'mono dim', text: 'samples:' }), Object.keys(E.SAMPLES).map(k => el('button', { class: 'chip', type: 'button', text: k, onclick: () => loadSample(k) })));
    // the three improvements promised in Round 2, one click each (they open in the Sharma Sweets demo)
    if (sess.demo && !res && !cur.original.trim() && briefs.some(b => b.demo && /Sharma/.test(b.title))) p.appendChild(el('div', { class: 'card newcard' },
      el('p', { class: 'kicker', text: 'New since Round 2 · the three improvements' }),
      el('div', { class: 'newopts' }, [['i1', '1', 'Contradictions caught', 'The client gives two budgets: both quotes shown, nothing picked silently'], ['i2', '2', 'The client’s own workspace', 'Answer, review each line, sign and pay on one link'], ['i3', '3', 'Indian-language requests', 'Hindi and 8 more languages, quotes kept in the client’s script']].map(([k, n, t, d]) =>
        el('button', { class: 'nopt', type: 'button', onclick: () => window.__jlShow && window.__jlShow(k) }, el('span', { class: 'nnum', text: n }), el('span', null, el('b', { text: t }), el('small', { text: d })), el('span', { class: 'ngo', text: 'Show me →' }))))));
    if (!res && !cur.original.trim()) p.appendChild(el('div', { class: 'card startcard' },
      el('div', null, el('p', { class: 'kicker', text: 'New brief · start here' }), el('h2', { text: 'Paste what the client sent. Get a brief you can sign.' }),
        el('p', { class: 'dim', text: 'WhatsApp, email or a voice note, in English, Hinglish and 9 Indian languages (Hindi, Marathi, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati, Punjabi). Nothing gets invented: every line quotes the client.' })),
      el('div', { class: 'startopts' },
        el('button', { class: 'sopt', type: 'button', onclick: () => { const t2 = $('reqIn'); if (t2) { t2.focus(); t2.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } }, el('b', { text: '✎ Paste a request' }), el('small', { text: 'Analysed the moment you paste' })),
        el('button', { class: 'sopt', type: 'button', onclick: pickFile }, el('b', { text: '⇪ Import a chat or email' }), el('small', { text: 'PDF, Word (.docx), WhatsApp export, .eml or .txt' })),
        el('button', { class: 'sopt', type: 'button', onclick: () => loadSample(Object.keys(E.SAMPLES)[0]) }, el('b', { text: '▶ Try a sample' }), el('small', { text: 'See a full result in one click' })),
        el('button', { class: 'sopt', type: 'button', onclick: () => $('guideBtn').click() }, el('b', { text: '◎ 2-minute tour' }), el('small', { text: 'Every step, guided' }))),
      el('div', { class: 'tplrow' }, el('p', { class: 'kicker', text: 'Or start from a template — adds the questions this kind of project always needs' }), el('div', { class: 'row' }, TPL.map(([n, ic]) => el('button', { type: 'button', class: 'chip tpl' + (cur.template === n ? ' on' : ''), 'aria-pressed': String(cur.template === n), onclick: () => applyTemplate(n) }, ic + ' ' + n))))));
    if (!res) p.appendChild(el('ol', { class: 'flow' }, [['Paste a client request', 'or pick a sample'], ['Press Analyze', 'rules engine, in seconds'], ['Review the labels', 'Confirmed · Unclear · Missing'], ['Edit the brief', 'tab 2 · click any value'], ['Copy the questions', 'tab 3 · send to the client']].map(([a, b], i) => el('li', { class: (i === 0 && !cur.original.trim()) || (i === 1 && cur.original.trim() && !res) || (i === 2 && res) ? 'on' : res && i < 2 ? 'done' : '' }, el('b', { text: a }), el('small', { text: b })))));
    p.appendChild(el('div', { class: 'card stack' }, el('div', { class: 'row' }, el('span', { class: 'kicker', 'data-i18n': 'original' }), samples), ta, stale,
      el('div', { class: 'row' }, cname, place, mic, el('button', { class: 'btn ghost', type: 'button', text: 'Import file', title: 'PDF, Word (.docx), WhatsApp chat export, email (.eml) or text — or drop a file anywhere', onclick: pickFile }), el('button', { class: 'btn pri mag', type: 'button', 'data-i18n': 'cc_analyze', onclick: () => analyze({ version: 'edited request' }) })),
      el('p', { class: 'mono dim', text: (acct || GUEST) && cfg.llm ? 'AI proposals ON (' + cfg.llm + ') — every proposal must quote the request word for word, or the Assumption Firewall blocks it.' : 'Rules engine in your browser · instant · every label quotes the request, nothing is invented.' })));
    if (!res) return;
    const r = res; const g = el('div', { class: 'gauges' }, gauge(t('cc_clarity'), resolved().scores.clarity, false, '', null, 'How much of the project is actually decided (0–100)'), gauge('Scope risk', r.scores.scopeRisk, true, '', null, 'Chance the work grows beyond what was agreed'), gauge('Timeline risk', r.scores.timeRisk, true, '', null, 'Chance the deadline is unclear or too tight'), gauge('Money risk', r.scores.moneyRisk, true, '', null, 'Chance of a budget or payment disagreement'));
    if (r.notRequest) p.appendChild(el('div', { class: 'note warn', role: 'status', style: 'margin-top:14px' }, el('b', { text: 'This does not look like a project request. ' }), 'Nothing about a project was found — no type, pages, features, dates or money. Paste the client’s actual message, or press a sample above to see how it works. The checklist below is only the list of things every project needs.'));
    if (!r.notRequest) p.appendChild(el('div', { class: 'card nextbar', style: 'margin-top:14px' }, el('span', null, el('b', { text: 'Draft brief ready. ' }), ['confirmed', 'unclear', 'missing'].map(st => r.items.filter(i => i.status === st).length + ' ' + st).join(' · ') + ' · ' + r.questions.length + ' questions'),
      el('div', { class: 'row' }, el('button', { class: 'btn pri', type: 'button', text: 'Edit the brief →', onclick: () => go(1) }), el('button', { class: 'btn', type: 'button', text: 'Client questions →', onclick: () => go(2) }), el('button', { class: 'btn ghost', type: 'button', text: 'Copy full draft brief', onclick: () => copy(fullDraft()) }))));
    if (!r.notRequest) p.appendChild(el('div', { style: 'margin-top:14px' }, g));
    if (r.lang && r.lang.code !== 'en') p.appendChild(langNote(r.lang));
    if ((r.conflicts || []).length) p.appendChild(conflictBox(r));
    if ((r.updates || []).length) p.appendChild(updatesBox(r));
    if ((cur.answerIssues || []).length) p.appendChild(el('p', { class: 'note warn', style: 'margin-top:12px' }, '⚠ ' + cur.answerIssues.length + ' client answer(s) were too vague or unusual to confirm. ', el('button', { class: 'link chip', type: 'button', text: 'See them in Questions →', onclick: () => go(2) })));
    if (lastAI && !lastAI.error) p.appendChild(el('p', { class: 'note ok', text: 'AI via ' + lastAI.provider + ': ' + lastAI.accepted + ' proposal(s) verified against the request, ' + lastAI.blocked + ' blocked by the Assumption Firewall (see Lab).' }));
    if (lastAI && lastAI.error) p.appendChild(el('p', { class: 'note warn', text: 'AI proposals unavailable (' + lastAI.error + ') — rules engine result shown.' }));
    p.appendChild(secondOpinion(r));
    p.appendChild(el('div', { class: 'card', style: 'margin-top:14px' }, el('p', { class: 'kicker', text: 'Original wording · click a highlight for its evidence' }), highlighted(r, openDrawer),
      el('p', { class: 'kicker', style: 'margin-top:12px', 'data-i18n': 'vague_terms' }), r.vague.length ? el('div', { class: 'vlist' }, r.vague.map(v => el('button', { class: 'vchip', type: 'button', title: v.why, text: v.term, onclick: () => openDrawer({ vague: v }) }))) : el('p', { class: 'dim', text: 'No vague terms found.' })));
    const cols = el('div', { class: 'grid3', style: 'margin-top:14px' }); let n = 0;
    ['confirmed', 'unclear', 'missing'].forEach(s => { const its = r.items.filter(i => i.status === s); cols.appendChild(el('div', { class: 'col ' + s }, el('h4', null, t('st_' + s), el('b', { text: its.length })), its.map(i => { const b = el('button', { class: 'it ' + s, type: 'button', dataset: { k: n++ }, style: 'animation-delay:' + (n * 25) + 'ms', onclick: () => openDrawer(i) }, el('b', { text: i.label + ': ' }), s === 'missing' ? t('tbc') : i.value, i.source !== 'rules' && SRC[i.source] ? el('span', { class: 'ai', text: ' · ' + SRC[i.source] }) : null, i.conflict ? el('span', { class: 'ai bad', text: ' · contradiction' }) : null, i.quote ? el('q', { class: 'notranslate', text: i.quote.text }) : el('small', { text: i.reason }));
        if (s === 'confirmed') return b;
        const w = el('div', { class: 'itw' }, b); const hint = i.slot === 'deadline' ? 'e.g. 15 March 2027' : i.slot === 'budget' ? 'e.g. Rs 40,000' : i.slot === 'scope' ? 'e.g. 5 pages: Home, About, Menu, Order, Contact' : 'the client\'s exact answer';
        w.appendChild(el('button', { class: 'chip resolve', type: 'button', text: '✓ Client confirmed…', title: 'Record what the client told you — it becomes Confirmed, quoted from your note', onclick: e => ask(e.currentTarget, TX.str('What did the client confirm for') + ' ' + i.label + '?', hint, v => confirmFromTick(i.label, v, 'confirmed from review: ' + i.label, i.slot)) }));
        return w; }))); });
    p.appendChild(cols);
    const flags = E.redFlags(r.original), hidden = E.hiddenReqs(r, placeOf(cur.client.place).cc);
    const more = el('details', { class: 'morechecks', open: flags.length ? true : null }, el('summary', null, el('b', { text: 'More checks' }), el('span', { class: 'mono dim', text: ' · ' + flags.length + ' red flag' + (flags.length === 1 ? '' : 's') + ' for you · ' + hidden.length + ' things clients usually forget' })));
    p.appendChild(more);
    more.appendChild(el('div', { class: 'grid2', style: 'margin-top:12px' },
      el('div', { class: 'card' }, el('p', { class: 'kicker', text: 'Red flags for you · ' + flags.length }), flags.length ? el('ul', { class: 'chk' }, flags.map(f => el('li', { class: (cur.handled || {})[f.title] ? 'handled' : '' }, tick(f.title, 'addressed'), el('span', null, el('b', { class: 'bad', text: '⚠ ' + f.title }), el('q', { class: 'notranslate', text: ' “' + f.quote + '”' }), el('small', { class: 'dim', style: 'display:block', text: f.advice }))))) : el('p', { class: 'dim', text: 'No risky terms found in this request.' })),
      el('div', { class: 'card' }, el('p', { class: 'kicker', text: 'Usually needed — not in the request (suggestions, never Confirmed)' }), el('ul', { class: 'chk' }, hidden.map(h => el('li', { class: (cur.handled || {})[h.title] ? 'handled' : '' }, tick(h.title, 'handled'), el('span', null, el('b', { text: h.title }), el('small', { class: 'dim', style: 'display:block', text: h.why }), el('button', { class: 'chip', type: 'button', text: '+ add question', onclick: () => { cur.extraQs = (cur.extraQs || []).filter(x => x !== h.q).concat([h.q]); persist(); toast('Added to client questions', 'ok'); } }))))))));
  }
  // ---------------- Evidence Engine: the language note, contradictions and updates ----------------
  function langNote(lg) {
    if (lg.understood) return el('div', { class: 'card langnote', style: 'margin-top:12px' }, el('b', { text: 'अ · Request written in ' + lg.name + (lg.mixed ? ' (mixed with English)' : '') + ' — understood. ' }),
      el('span', { text: 'Every quote stays in the client\'s own words and script. The questions for the client are written in ' + lg.name + ' (switch on the Questions tab).' }));
    return el('div', { class: 'note warn', style: 'margin-top:12px' }, el('b', { text: 'Request written in ' + lg.name + ' script. ' }), 'BriefReady reads the numbers, amounts (₹) and dates in it, but full understanding of ' + lg.name + ' is not ready yet — English, Hindi, Marathi, Tamil, Bengali and Gujarati are. Ask the client to add the key details in one of those.');
  }
  function conflictBox(r) {
    return el('div', { class: 'card conflicts', style: 'margin-top:12px' }, el('p', { class: 'kicker bad', text: '⚠ The client said two different things · ' + r.conflicts.length }),
      el('p', { class: 'dim', text: 'BriefReady never picks one silently. Both are kept as Unclear and the question goes first in the client message. If you already know which one is final, pick it.' }),
      r.conflicts.map(c => el('div', { class: 'cf' }, el('b', { text: c.label }), el('div', { class: 'cfrow' }, c.mentions.map(m => el('div', { class: 'cfq' },
        el('q', { class: 'notranslate', text: m.quote.text }), el('small', { class: 'dim', text: (m.fromAnswers ? 'in the client\'s answers' : 'in the request') + ' · “…' + r.original.slice(Math.max(0, m.quote.start - 30), m.quote.start).replace(/\s+/g, ' ') }, el('mark', { class: 'c', text: m.quote.text }), r.original.slice(m.quote.end, m.quote.end + 30).replace(/\s+/g, ' ') + '…”'),
        el('button', { class: 'chip', type: 'button', text: '✓ This one is final', onclick: () => confirmFromTick(c.label, m.quote.text, 'contradiction resolved: ' + c.label, c.slot) })))))));
  }
  function updatesBox(r) {
    return el('div', { class: 'card updbox', style: 'margin-top:12px' }, el('p', { class: 'kicker', text: '↻ Updated by the client\'s answers · ' + r.updates.length }),
      el('ul', { class: 'chk' }, r.updates.map(u => el('li', null, el('span', null, el('b', { text: u.label + ': ' }), el('s', { class: 'dim notranslate', text: u.from.map(f => f.quote.text).join(', ') }), ' → ', el('b', { class: 'ok notranslate', text: u.to.quote.text }), el('small', { class: 'dim', style: 'display:block', text: 'The newer answer wins; the old value stays here as history.' }))))));
  }
  const SRC = { rules: 'the request', client: 'client\'s answer', ai: 'AI, verified', you: 'client confirmed' };
  function tick(key, word) { const cb = el('input', { type: 'checkbox', 'aria-label': word + ': ' + key, title: word }); cb.checked = !!(cur.handled || {})[key]; cb.addEventListener('change', () => { cur.handled = Object.assign(cur.handled || {}, { [key]: cb.checked ? E.ymd(new Date()) : '' }); if (!cb.checked) delete cur.handled[key]; persist(); SFX.tone(cb.checked ? 4 : 1, .1); cb.closest('li').classList.toggle('handled', cb.checked); renderSide(); }); return cb; }
  // ---------------- import a request from a file (chat export, email, text) ----------------
  function importText(name, text) {
    let body = text;
    if (/\.eml$/i.test(name) || /^(from|subject|to):/im.test(text.slice(0, 400))) { const i = text.search(/\r?\n\r?\n/); body = (text.match(/^subject:(.*)$/im) || [, ''])[1].trim() + '\n' + text.slice(i + 1).replace(/<[^>]+>/g, ' ').replace(/=\r?\n/g, '').trim(); }
    else if (/\[?\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4},? \d{1,2}:\d{2}/.test(text)) { // WhatsApp export: keep the client's messages, drop timestamps
      const lines = text.split(/\r?\n/).map(l => l.replace(/^\[?\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4},? \d{1,2}:\d{2}(?::\d{2})?\s?(?:[ap]m)?\]?\s?-?\s?/i, '')).filter(l => l.trim());
      const who = {}; lines.forEach(l => { const m = l.match(/^([^:]{1,40}):/); if (m) who[m[1]] = (who[m[1]] || 0) + 1; }); const names = Object.keys(who);
      const me = (sess.name || '').split(' ')[0].toLowerCase(); const client = names.find(n => !n.toLowerCase().includes(me)) || names[0];
      body = lines.filter(l => !client || l.startsWith(client + ':')).map(l => l.replace(/^[^:]{1,40}:\s?/, '')).filter(l => !/<media omitted>|deleted this message/i.test(l)).join('\n'); if (client) cur.client.name = cur.client.name || client;
    }
    cur.original = body.slice(0, 8000); cur.answers = ''; cur.versions = []; cur.title = 'Imported · ' + name.replace(/\.[^.]+$/, ''); tab = 0; analyze(); notify('Request imported', name + ' · ' + body.length + ' characters');
  }
  async function importFile(file) {
    if (!file) return; if (!window.OFFICE) return importText(file.name, await file.text());
    const big = /\.(pdf|docx)$/i.test(file.name); if (big) toast('Reading ' + file.name + '…', 'ok');
    try { const r = await OFFICE.readFile(file); importText(file.name, r.text); if (r.kind !== 'Text') toast(r.kind + ' read — check the imported text once, then edit anything that came out wrong', 'ok'); }
    catch (e) { toast(e instanceof OFFICE.ReadError ? e.message : 'Could not read this file — paste the text instead', 'warn'); }
  }
  function pickFile() { const f = el('input', { type: 'file', accept: '.pdf,.docx,.txt,.eml,.md,.json,.csv,text/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document' }); f.addEventListener('change', () => importFile(f.files[0])); f.click(); }
  document.addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('dropping'); });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
  document.addEventListener('drop', async e => { e.preventDefault(); document.body.classList.remove('dropping'); const file = e.dataTransfer.files[0]; if (file && cur) importFile(file); });

  // evidence drawer
  function openDrawer(i) {
    const d = $('drawer'); d.textContent = ''; d.classList.remove('hidden');
    const close = el('button', { class: 'ibtn', type: 'button', 'aria-label': 'Close', text: '×', onclick: () => d.classList.add('hidden') });
    if (i.vague) { const v = i.vague; const s = res.original; d.append(el('div', { class: 'row', style: 'justify-content:space-between' }, el('span', { class: 'kicker', text: 'Vague term' }), close), el('h3', { text: '"' + v.term + '"' }), el('p', { text: v.why }), ctxBox(s, v.start, v.end), el('p', { class: 'kicker', text: 'Question to ask' }), el('p', { text: v.q.replace('"simple"', '"' + v.term + '"') }), el('p', { class: 'mono dim', text: 'found by: the vague-word list · affects: ' + E.SLOTS.find(x => x.id === v.slot).label })); d.querySelector('button').focus(); return; }
    const slot = E.SLOTS.find(x => x.id === i.slot);
    d.append(el('div', { class: 'row', style: 'justify-content:space-between' }, el('span', { class: 'kicker', text: 'Evidence' }), close), el('h3', { text: i.label }), pill(i.status), el('p', { text: i.status === 'missing' ? t('tbc') : i.value }), el('p', { class: 'dim', text: i.reason }),
      i.quote ? ctxBox(res.original, i.quote.start, i.quote.end) : el('p', { class: 'note bad', text: 'No phrase in the request settles this decision. It stays "To be confirmed" until the client answers.' }),
      el('p', { class: 'kicker', text: 'Ask the client' }), el('p', { text: slot.q }),
      el('p', { class: 'kicker', text: 'Why this label' }), el('ul', { class: 'why' }, el('li', { text: 'Source: ' + (i.source === 'ai' ? 'AI suggestion — accepted only because its quote was found word for word' : i.source === 'you' ? 'your note of what the client confirmed' : i.source === 'client' ? 'the client\'s own answer' : i.status === 'missing' ? 'nothing in the request' : 'the client\'s request, read by the rules engine') }),
        el('li', { text: 'Rule: ' + i.reason }), i.quote ? el('li', { class: 'notranslate', text: 'Evidence: “' + i.quote.text + '”' }) : null, i.conflict && res.conflicts ? el('li', { class: 'bad', text: 'Contradiction: the client also wrote ' + ((res.conflicts.find(c => c.slot === i.slot) || { mentions: [] }).mentions.filter(m => !i.quote || m.quote.start !== i.quote.start).map(m => '“' + m.quote.text + '”').join(', ')) }) : null),
      el('p', { class: 'mono dim', text: ['', 'must ask first: work cannot start without it', 'important: ask soon', 'nice to know'][slot.pri] }));
    d.querySelector('button').focus(); SFX.tone(5, .1);
  }
  function ctxBox(s, a, b) { const st = Math.max(0, s.lastIndexOf('\n', a - 1), s.lastIndexOf('. ', a - 1) + 1), en = Math.min(s.length, (s.indexOf('.', b) + 1) || s.length); return el('div', { class: 'ctx notranslate' }, s.slice(st, a), el('mark', { class: 'flash c', text: s.slice(a, b) }), s.slice(b, en)); }

  function paneBrief(p) {
    if ((cur.agreedChanges || []).length) setTimeout(() => { const pn = $('pane'); if (pn && tab === 1 && !pn.querySelector('.agreedc')) pn.appendChild(el('div', { class: 'card stack agreedc' }, el('p', { class: 'kicker', text: 'Agreed changes · added after the client asked' }), el('ul', { class: 'chk' }, cur.agreedChanges.map((c, i) => el('li', null, el('span', null, el('b', { text: (i + 1) + '. ' }), c.text, el('small', { class: 'dim', text: c.hrs ? '  · about ' + c.hrs + ' h · ' + new Date(c.at).toLocaleDateString() : '' }))))), el('p', { class: 'dim', text: 'These are on the client\'s link as part of the brief; a signature from before them is marked outdated.' }))); }, 0);
    if (!res) return p.appendChild(el('p', { class: 'note', text: 'Analyze a request first.' }));
    const tb = el('table', { class: 'bt' }, el('thead', null, el('tr', null, el('th', { text: 'Field' }), el('th', { text: 'Value (click to edit)' }), el('th', { text: 'Status' }))));
    const body = el('tbody'); tb.appendChild(body);
    res.brief.forEach(f => {
      const ed = cur.edits[f.slot]; const v = ed != null ? ed : f.value; let stc = null;
      const td = el('td', { contenteditable: 'true', class: ed == null && !f.confirmed ? 'tbc' : '', 'aria-label': f.label + ' value' }, ed != null ? v : TX.str(v));
      /* clicking a "To be confirmed" value selects it, so typing replaces it instead of landing in the middle of the placeholder */
      const selAll = () => { const r = document.createRange(); r.selectNodeContents(td); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); };
      td.addEventListener('focus', () => { if (td.classList.contains('tbc')) { td._fresh = true; setTimeout(selAll, 0); } }); td.addEventListener('mouseup', () => { if (td._fresh) { td._fresh = false; selAll(); } }); td.addEventListener('input', () => { td._fresh = false; });
      td.addEventListener('blur', () => { const v = td.textContent.trim(); let bad = ''; if (f.slot === 'budget' && v && v !== 'To be confirmed') { const a = moneyAll(v); if (!a.length || /(^|[\s(:₹])-\s*(₹|rs\.?\s*)?\d/i.test(v)) bad = 'The budget needs a positive amount, e.g. "₹40,000" or "40k".'; } if (f.slot === 'deadline' && v && v !== 'To be confirmed') { const d = E.parseDate(v); const t0 = new Date(); t0.setHours(0, 0, 0, 0); if (/\b(yesterday|last (week|month)|kal tha)\b/i.test(v) || d && d < t0) bad = 'That date has already passed — write the new deadline, e.g. "15 March 2027".'; else if (!d && !/\b(week|weeks|month|months|diwali|holi|sankranti|eid|christmas|tbc)\b/i.test(v)) bad = 'Write the deadline as a real date, e.g. "15 March 2027".'; }
        if (f.slot === 'type' && !v) bad = 'The project type cannot be empty.'; if (bad) { if (f.slot === 'type' && !v) { delete cur.edits.type; td.textContent = f.value; persist(); } }
        td.classList.toggle('badval', false); if (bad) { if (td._prev === undefined) delete cur.edits[f.slot]; else cur.edits[f.slot] = td._prev; td.textContent = cur.edits[f.slot] != null ? cur.edits[f.slot] : f.value; persist(); toast(bad + ' The previous value is kept.', 'warn'); } });   /* an amount or date that cannot be used is refused, never saved */
      td.addEventListener('focus', () => { td._prev = cur.edits[f.slot]; });   /* no re-render here: a click on another tab right after editing must not be swallowed */   /* a value that cannot be used for the price or the plan is flagged, never silently used */
      td.addEventListener('input', () => { cur.edits[f.slot] = td.textContent; td.classList.remove('tbc'); persist(); if (stc && !stc.dataset.ed) { stc.dataset.ed = 1; stc.textContent = ''; stc.appendChild(el('span', { class: 'pill unclear', text: 'edited by you' })); } });
      const unc = !f.confirmed && f.unclear && f.unclear.length;
      stc = el('td', null, ed != null ? el('span', { class: 'pill unclear', text: 'edited by you' }) : f.confirmed ? pill('confirmed') : unc ? pill('unclear') : el('span', { class: 'pill missing', 'data-i18n': 'tbc', text: t('tbc') }), f.cites.length ? el('div', { class: 'cite notranslate', text: '“' + f.cites.join('” · “') + '”' }) : unc ? el('div', { class: 'cite notranslate', text: 'client wrote: “' + f.unclear.join('” · “') + '”' }) : null,
        ed != null ? el('button', { class: 'link chip', type: 'button', text: 'revert', onclick: () => { delete cur.edits[f.slot]; persist(); render(); } }) : null);
      body.appendChild(el('tr', null, el('th', { text: f.label }), td, stc));
    });
    (cur.agreedChanges || []).forEach((c, i) => body.appendChild(el('tr', { class: 'agreedrow' }, el('th', { text: 'Agreed change ' + (i + 1) }), el('td', { text: c.text + (c.hrs ? ' · about ' + c.hrs + ' h added to the quote' : '') }), el('td', null, el('span', { class: 'pill confirmed', text: 'agreed with the client' })))));
    if ((res.clientAsks || []).length) setTimeout(() => { const host = $('pane'); if (host && !host.querySelector('.asksc')) host.appendChild(el('div', { class: 'card asksc', style: 'margin-top:12px' }, el('p', { class: 'kicker', text: '? The client asked you · ' + res.clientAsks.length }), el('ul', { class: 'chk' }, res.clientAsks.map(q => el('li', null, el('span', { class: 'notranslate', text: '“' + q + '”' })))), el('p', { class: 'mono dim', text: 'Answer these in your reply — they are questions to you, not decisions in the brief.' }))); }, 0);
    if ((excludedNow() || []).length) body.appendChild(el('tr', { class: 'exclrow' }, el('th', { text: 'Not included' }), el('td', { text: excludedNow().map(e => e.name).join(', ') }), el('td', null, el('span', { class: 'pill confirmed', text: 'the client said no' }), el('div', { class: 'cite notranslate', text: '“' + excludedNow().map(e => e.quote).join('” · “') + '”' }))));
    const pg = progress(); const pbar = el('div', { class: 'progress' }, el('div', { class: 'pbar' }, el('i', { style: 'width:' + pg.pct + '%' })), el('span', { class: 'mono', text: pg.done + ' / ' + pg.total + ' ' + TX.str('delivered') + ' · ' + pg.pct + '%' }));
    const chk = el('ul', { class: 'chk' }, resolved().checklist.map((c, k) => { const id = 'ck' + k;
      if (c.tbc) { const label = c.text.replace(/ — To be confirmed$/, ''); const li = el('li', { class: 'tbc' }, el('span', { class: 'tbcdot', 'aria-hidden': 'true', text: '?' }), el('span', { text: c.text }), el('button', { class: 'chip', type: 'button', text: '✓ Client confirmed…', onclick: e => ask(li, TX.str('What did the client confirm for') + ' ' + label + '?', label === 'Deadline' ? 'e.g. 15 March 2027' : label === 'Budget' ? 'e.g. Rs 40,000' : '', v => confirmFromTick(label, v, 'confirmed via checklist: ' + label)) })); return li; }
      const cb = el('input', { type: 'checkbox', id }); cb.checked = !!cur.checks[c.text];
      cb.addEventListener('change', () => { cur.checks[c.text] = cb.checked; if (cb.checked) cur.checksAt = Object.assign(cur.checksAt || {}, { [c.text]: Date.now() }); persist(); SFX.tone(cb.checked ? 4 : 1, .1); pulse(cb.checked ? 3 : 1); celebrate(); const p2 = progress(); pbar.firstChild.firstChild.style.width = p2.pct + '%'; pbar.lastChild.textContent = p2.done + ' / ' + p2.total + ' ' + TX.str('delivered') + ' · ' + p2.pct + '%'; renderSide(); renderList(); });
      return el('li', null, cb, el('label', { for: id }, el('span', { text: c.text }), c.cite ? el('small', { class: 'dim notranslate', text: '  “' + c.cite + '”' }) : null)); }));
    const md = () => { let m = E.toMarkdown(Object.assign({}, resolved(), { checklist: resolved().checklist.map(c => Object.assign({}, c, { done: !!cur.checks[c.text] })) }), cur.title); return m; };
    p.append(el('div', { class: 'grid2' }, el('div', { class: 'card' }, el('p', { class: 'kicker', text: 'Editable brief · click any value to edit · only confirmed details are pre-filled' }), tb),
      el('div', { class: 'card' }, el('p', { class: 'kicker', 'data-i18n': 'cc_checklist' }), pbar, chk, el('p', { class: 'mono dim', text: 'Tick a deliverable when it is built. Red lines are decisions the client still owes — confirm them to turn them into deliverables.' }))),
      el('div', { class: 'row', style: 'margin-top:14px' },
        docButtons('brief'),
        el('button', { class: 'btn pri', type: 'button', text: 'Copy full draft brief', onclick: () => copy(fullDraft()) }),
        el('button', { class: 'btn ghost', type: 'button', text: 'Copy as plain text', onclick: () => copy(fullDraft().replace(/[#*_>`]/g, '')) }),
        el('button', { class: 'btn ghost', type: 'button', text: 'Download .md', onclick: () => download(cur.title + '.md', fullDraft(), 'text/markdown') }),
        el('button', { class: 'btn ghost', type: 'button', text: 'Download .json', onclick: () => download(cur.title + '.json', JSON.stringify({ brief: cur, analysis: Object.assign({}, res, { _ctx: undefined }) }, null, 2), 'application/json') }),
));
  }

  function paneQuestions(p) {
    if (!res) return p.appendChild(el('p', { class: 'note', text: 'Analyze a request first.' }));
    const LQ = { en: 'English', hl: 'Hinglish', hi: 'हिन्दी', mr: 'मराठी', ta: 'தமிழ்', bn: 'বাংলা', gu: 'ગુજરાતી', te: 'తెలుగు', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', pa: 'ਪੰਜਾਬੀ' }; const local = res.lang && res.lang.understood && res.lang.code !== 'en' ? (res.lang.hinglish ? 'hl' : res.lang.code) : null, qopts = ['en'].concat(local ? [local] : [], local === 'hl' ? ['hi'] : []); if (cur.qlang == null) cur.qlang = local || 'en'; if (!qopts.includes(cur.qlang)) cur.qlang = local || 'en';
    const allQ = res.questions.concat((cur.extraQs || []).map(q => ({ q, pri: 2, why: 'Suggested: usually needed, not in the request' }))); const qres = Object.assign({}, res, { questions: allQ }); const pick = store.get('qpick_' + cur.id, null) || allQ.map((q, i) => i < 8);
    const list = el('ol', { class: 'qs' }, allQ.map((q, i) => { const cb = el('input', { type: 'checkbox', 'aria-label': 'Include question ' + (i + 1) }); cb.checked = pick[i] !== false; cb.addEventListener('change', () => { pick[i] = cb.checked; store.set('qpick_' + cur.id, pick); upd(); }); const done = (cur.answered || {})[q.q]; const li = el('li', { class: done ? 'answered' : '' }, cb, el('b', { class: 'p' + q.pri, title: ['', 'Must ask first — work cannot start without it', 'Important — ask soon', 'Nice to know'][q.pri], text: done ? '✓' : ['', 'Must ask', 'Important', 'Nice to know'][q.pri] }), el('div', null, q.q, local && q.loc && q.loc[local] ? el('span', { class: 'qloc notranslate', text: q.loc[local] }) : null, el('small', { text: done ? TX.str('Answered') + ': ' + done : q.why }), !done && cur.qdef && E.suggestDefault(q, 'en') ? el('small', { class: 'qdef', text: E.suggestDefault(q, 'en') }) : null, done ? null : el('button', { class: 'chip', type: 'button', text: '✓ Mark answered…', onclick: () => ask(li, TX.str('What did the client answer?'), '', v => { cur.answered = Object.assign(cur.answered || {}, { [q.q]: v }); pick[i] = false; store.set('qpick_' + cur.id, pick); confirmFromTick((E.SLOTS.find(x => x.id === q.slot) || { label: 'Answer' }).label, v, 'question answered', q.slot); }) }))); return li; }));
    const out = el('textarea', { class: 'msgp', 'aria-label': 'Message to send the client (editable)', spellcheck: 'true' }); const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Tone' });
    [['friendly', 'Friendly'], ['formal', 'Formal'], ['short', 'WhatsApp short']].forEach(([k, l]) => seg.appendChild(el('button', { type: 'button', 'aria-pressed': String(cur.tone === k), text: l, onclick: () => { cur.tone = k; cur.qmsg = ''; persist(); render(); } })));
    const lseg = local ? el('div', { class: 'seg', role: 'group', 'aria-label': 'Language of the message' }, qopts.map(k => el('button', { type: 'button', 'aria-pressed': String(cur.qlang === k), text: LQ[k], onclick: () => { cur.qlang = k; cur.qmsg = ''; persist(); render(); } }))) : null;
    function msg() { const r2 = Object.assign({}, qres, { questions: selectedQs() }); return E.questionsMessage(r2, cur.tone, cur.client.name, cur.qlang, { defaults: !!cur.qdef }); }
    function upd() { cur.qmsg = ''; out.value = msg(); persist(); }
    const shown = () => out.value;
    out.value = cur.qmsg || msg(); out.addEventListener('input', () => { cur.qmsg = out.value; persist(); });
    const ans = el('textarea', { placeholder: "Paste the client's answers here — BriefReady re-runs the review and shows what changed.", 'aria-label': 'Client answers' }); ans.value = cur.answers;
    const cmpHost = el('div'), vers = el('div'); const redraw = () => { vers.textContent = ''; vers.appendChild(versionTimeline(redraw)); cmpHost.textContent = ''; cmpHost.appendChild(compareBox()); const dd = cmpHost.closest('details'); if (dd) dd.open = true; }; redraw();
    p.append(el('div', { class: 'grid2' },
      el('div', { class: 'card' }, el('p', { class: 'kicker', text: 'Questions to ask · most important first · untick any you do not want to send' }), list),
      el('div', { class: 'card stack' }, el('div', { class: 'row', style: 'justify-content:space-between' }, el('span', { class: 'kicker', text: 'Message to send · edit freely' }), el('div', { class: 'row' }, lseg, seg)), el('label', { class: 'qdefsw' }, el('input', { type: 'checkbox', checked: !!cur.qdef, onchange: e => { cur.qdef = e.target.checked; cur.qmsg = ''; persist(); render(); } }), el('span', null, el('b', { text: 'Suggest a default with each question' }), el('small', { class: 'dim', text: ' — e.g. “If we don’t hear otherwise: we plan for 2 rounds of changes”. The client can just reply “ok”.' }))), out,
        el('div', { class: 'row' }, el('button', { class: 'btn pri', type: 'button', 'data-i18n': 'cc_copy', onclick: () => copy(shown()) }), el('button', { class: 'btn ghost', type: 'button', text: '🔊 Read aloud', onclick: () => speak(shown()) }),
          el('a', { class: 'btn ghost', href: 'https://wa.me/?text=' + encodeURIComponent(msg()), target: '_blank', rel: 'noopener', text: 'Open in WhatsApp', onclick: e => { e.currentTarget.href = 'https://wa.me/?text=' + encodeURIComponent(shown()); } }),
          el('a', { class: 'btn ghost', href: 'mailto:?subject=' + encodeURIComponent('A few questions before we start') + '&body=' + encodeURIComponent(msg()), text: 'Open in email' })))),
      el('div', { class: 'grid2', style: 'margin-top:14px' },
        el('div', { class: 'card stack' }, el('div', { class: 'note ok row', style: 'justify-content:space-between' }, el('span', { text: cur.portal ? '◎ The client has a workspace link — answers, reviews and payments arrive in the Client tab.' : '◎ Prefer a link? Give the client their own workspace — they answer there and the brief updates itself.' }), el('button', { class: 'btn sm', type: 'button', text: cur.portal ? 'Open the Client tab →' : 'Create the client link →', onclick: () => go(9) })), el('p', { class: 'kicker', text: 'Or paste the client\'s answers yourself' }), ans, el('button', { class: 'btn', type: 'button', text: 'Apply answers & re-check', onclick: () => { cur.answers = ans.value; analyze({ version: 'client reply (pasted)' }).then(() => { const n = (cur.answerIssues || []).length; if (n) toast(n + ' answer(s) need a clearer answer — not marked as confirmed', 'warn'); }); } }), answerIssuesBox()),
        el('div', { class: 'card' }, el('p', { class: 'kicker', 'data-i18n': 'cc_history' }), vers, el('details', { class: 'morechecks', open: cur.versions.filter(v => v.snap).length > 1 ? true : null }, el('summary', null, el('b', { text: 'Compare versions (v1 vs v2 …)' })), cmpHost))));
  }

  function selectedQs() { const allQ = res.questions.concat((cur.extraQs || []).map(q => ({ q, pri: 2 }))); const pick = store.get('qpick_' + cur.id, null) || allQ.map((q, i) => i < 8); const live = resolved().questions; return allQ.filter((q, i) => pick[i] !== false && (live.includes(q) || !res.questions.includes(q))); }   /* a decision you already settled is not asked again */
  function paneClient(p) {
    if (!res) return p.appendChild(el('p', { class: 'note', text: 'Analyze a request first — the client link shares the questions and the brief lines.' }));
    const qs = selectedQs();
    const steps = el('ol', { class: 'cflow' }, [['Create the link', 'one private link, no account for the client'], ['Client answers & reviews', 'typing, voice or files · every line'], ['You decide changes', 'accept or decline with hours'], ['Client signs', 'fingerprinted, goes stale if lines change'], ['Payments', 'UPI or bank transfer · you confirm']].map(([a, b], i) => el('li', { class: cur.portal ? (i === 0 ? 'done' : '') : i === 0 ? 'on' : '' }, el('b', { text: a }), el('small', { text: b }))));
    p.append(steps, el('div', { class: 'card stack' }, portalBox(qs)));
    cur.seenClient = clientCount.raw; persist(); clientBadge = 0; renderTabs();
  }
  const clientCount = { raw: 0 };
  async function pollClient() {
    if (!acct || !cur || !cur.portal || document.hidden) { if (clientBadge) { clientBadge = 0; renderTabs(); } return; }
    try { const j = await api('portal/' + cur.portal.token + '/status');
      const raw = (j.answers || []).length + j.thread.filter(m => m.from === 'client').length + j.files.length + j.changes.length + Object.values(j.payments || {}).filter(x => x.status === 'claimed').length + (j.signed ? 1 : 0) + Object.values(j.reviews || {}).length;
      /* the server is the record of accepted changes: one accepted in a tab that closed straight away still reaches the brief, the hours and the checklist */
      { const acc = (j.changes || []).filter(c => c.status === 'accepted' && !(cur.agreedChanges || []).some(a => a.text === c.text)); if (acc.length) { cur.agreedChanges = (cur.agreedChanges || []).concat(acc.map(c => ({ text: c.text, hrs: c.hrs, at: c.decidedAt || Date.now() }))); if (res) cur.quote = (cur.quote || res.effort.p50) + acc.reduce((a, c) => a + (c.hrs || 0), 0); persist(); acc.forEach(c => { try { post('Change request accepted: ' + c.text, c.hrs, 'Scope:Change requests', 'Client:Approved hours'); } catch (e) {} }); setTimeout(() => render(), 0); } }
      if (j.pay && j.pay.items) cur.payView = { items: j.pay.items.map(it => { const p2 = (j.payments || {})[it.label] || {}; return { label: it.label, paid: p2.status === 'confirmed', claimed: p2.status === 'claimed' }; }) };   /* CLARA can say what has been paid */
      clientCount.raw = raw; const urgent = j.changes.filter(c => c.status === 'pending').length + Object.values(j.payments || {}).filter(x => x.status === 'claimed').length;
      const nb = tab === 9 ? 0 : Math.max(urgent, raw - (cur.seenClient || 0)); if (tab === 9) { cur.seenClient = raw; }
      if (nb !== clientBadge) { clientBadge = nb; renderTabs(); }
    } catch (e) {}
  }
  setInterval(pollClient, 30000);
  function speak(text) { if (!window.speechSynthesis) return toast('Read-aloud is not supported in this browser', 'warn'); const u = new SpeechSynthesisUtterance(text); u.lang = I.voice(); speechSynthesis.cancel(); speechSynthesis.speak(u); }
  // ---------------- client portal: the client answers questions on a link ----------------
  // the brief lines the client reviews: only what is settled or half-settled, with the client's own words (private labels, risks and notes are never shared)
  function portalOpen() { if (!res) return []; return res.brief.filter(f => !(cur.edits[f.slot] != null || f.confirmed)).map(f => f.label); }
  /* once you share the price, it is a line the client agrees to and signs — never a surprise afterwards */
  function priceLine() { const pp = portalPay(); if (!pp || !pp.items.length) return []; const tot = pp.items.reduce((a, x) => a + x.amount, 0); return [{ slot: 'price', label: 'Price & payments', value: money(tot, pp.currency) + ' in total' + (cur.proposal && cur.proposal.gst && pp.currency === 'INR' ? ' (incl. 18% GST)' : '') + ' — ' + pp.items.map(x => x.label + ' ' + money(x.amount, pp.currency) + ' by ' + x.due).join(' · '), status: 'confirmed', quote: '', by: 'freelancer' }]; }
  function portalLines() { if (!res) return []; return briefLines().concat(priceLine()).concat((excludedNow() || []).length && !(cur.hide && cur.hide.excluded) ? [{ slot: 'excluded', label: 'Not included', value: excludedNow().map(e => e.name).join(', '), status: 'confirmed', quote: excludedNow().map(e => e.quote).join(' · ') }] : []).concat((cur.agreedChanges || []).map((c, i) => ({ slot: 'chg' + (i + 1), label: 'Agreed change ' + (i + 1), value: c.text + (c.hrs ? ' (about ' + c.hrs + ' h, agreed)' : ''), status: 'confirmed', quote: c.text }))); }   // accepted change requests become part of what the client signs
  function briefLines() { return res.brief.filter(f => cur.edits[f.slot] != null || f.confirmed || (f.unclear && f.unclear.length)).map(f => ({ slot: f.slot, label: f.label, value: cur.edits[f.slot] != null ? cur.edits[f.slot] : f.confirmed ? f.value : '“' + f.unclear[0] + '”', status: cur.edits[f.slot] != null || f.confirmed ? 'confirmed' : 'unclear', quote: cur.edits[f.slot] != null ? '' : (f.cites[0] || (f.unclear || [])[0] || ''), by: cur.edits[f.slot] != null ? 'freelancer' : undefined })); }   /* a line you changed is shown to the client as changed by you, never as their own words */
  function portalPay() { if (!res || !(cur.proposal && cur.proposal.shared)) return null; /* the client sees a price only after the freelancer chooses to share it */ try { const c = propCalc(); return { currency: c.pr.currency, upi: c.pr.currency === 'INR' ? c.pr.upi : '', bank: c.pr.bank || '', name: c.pr.name || sess.name || '', items: c.ms.map(m => ({ label: m[0], amount: msAmt(c.total, m), due: E.ymd(m[2]) })) }; } catch (e) { return null; } }
  const STAGE = { needs_answers: 'Needs the client\'s answers', in_review: 'In review', agreed: 'Agreed', in_progress: 'In progress', delivered: 'Delivered' };
  function portalBox(qs) {
    const box = el('div', { class: 'stack' }, el('p', { class: 'kicker', text: 'Client workspace · the client answers, reviews every line and asks for changes on one link' }));
    if (!acct) { box.appendChild(el('p', { class: 'note warn', text: GUEST ? 'Sign in (the demo account works) to give the client their own workspace link. For now, copy the message above.' : 'The client workspace needs the server so the client can open a link. Copy the message instead.' })); return box; }
    const info = el('div', { class: 'stack' });
    const make = async () => { if (make.busy || cur.portal) return; make.busy = true; setTimeout(() => { make.busy = false; }, 3000); try { const j = await api('portal', { briefId: cur.id, title: clientTitle(), client: clientName(), questions: qs.map(sentQ), qloc: qs.map(qlocOf), lang: cur.qlang && cur.qlang !== 'en' ? cur.qlang : I.lang, lines: portalLines(), open: portalOpen(), pay: portalPay() }); cur.portal = { token: j.token, at: Date.now() }; persist(); render(); toast('Client workspace link ready', 'ok'); } catch (e) { toast('Could not create the link: ' + e.message, 'bad'); } };
    const share = async () => { try { await api('portal/' + cur.portal.token + '/lines', { lines: portalLines(), open: portalOpen(), pay: portalPay(), questions: qs.map(sentQ), qloc: qs.map(qlocOf) }); toast('The client now sees the latest brief and questions', 'ok'); portalStatus(stat); } catch (e) { toast(e.message, 'bad'); } };
    const stat = el('div', { class: 'pstat' });
    /* share or keep private, per section: the brief lines are always shared; price and "not included" are your choice; private notes and risk labels never leave this page */
    const tog = (label, on, set, dis, tip) => el('label', { class: 'ckl', title: tip || '' }, el('input', { type: 'checkbox', checked: on, disabled: dis, onchange: async e => { set(e.target.checked); persist(); if (cur.portal) await share(); render(); } }), ' ' + label);
    info.appendChild(el('div', { class: 'note psee' }, el('b', { text: 'What the client sees: ' }), el('span', { class: 'dim', text: '✓ brief lines and questions (always) · ' }),
      tog('Price & payments', !!(cur.proposal && cur.proposal.shared), v => { cur.proposal.shared = v; }, !cur.proposal, cur.proposal ? '' : 'Set a price in the Proposal tab first'),
      tog('“Not included” list', !(cur.hide && cur.hide.excluded), v => { cur.hide = Object.assign({}, cur.hide, { excluded: !v }); }, !(excludedNow() || []).length, (excludedNow() || []).length ? '' : 'Nothing is excluded in this brief'),
      el('small', { class: 'dim', style: 'display:block', text: 'Kept private, always: your notes, risk scores, red flags and effort estimates.' })));
    if (cur.portal) { const url = location.origin + location.pathname.replace(/console\.html$/, '') + 'client.html?t=' + cur.portal.token;
      info.append(el('div', { class: 'row' }, el('code', { class: 'notranslate fp', text: url })), el('div', { class: 'row' }, el('button', { class: 'btn sm', type: 'button', text: 'Copy link', onclick: () => copy(url) }), el('a', { class: 'btn ghost sm', href: 'https://wa.me/?text=' + encodeURIComponent('Your project workspace — answer a few questions and check the brief: ' + url), target: '_blank', rel: 'noopener', text: 'Send on WhatsApp' }), el('a', { class: 'btn ghost sm', href: url, target: '_blank', rel: 'noopener', text: 'Open as the client ↗' }), el('button', { class: 'btn ghost sm', type: 'button', text: 'Share latest brief', title: 'Send the current brief lines and questions to the same link', onclick: share }), el('button', { class: 'btn ghost sm', type: 'button', text: 'Check answers', onclick: () => { pullPortal(); portalStatus(stat); } })), stat);
      portalStatus(stat); }
    else info.appendChild(el('button', { class: 'btn', type: 'button', text: 'Create client workspace link', onclick: make }));
    box.appendChild(info); return box;
  }
  /* a reminder listing only what is still waiting on the client: posted on their page, and ready for WhatsApp */
  function remindBox(j) { const pend = [], qn = (j.questions || []).length, an = (j.answers || []).length, rv = j.lines.filter(l => !j.reviews[l.slot]).length;
    if (qn && !an) pend.push(qn + ' question' + (qn > 1 ? 's' : '') + ' to answer'); if (j.lines.length && rv) pend.push(rv + ' brief line' + (rv > 1 ? 's' : '') + ' to review');
    if (j.ready && !(j.signed && !j.signed.stale)) pend.push('the brief to sign'); const due = !(j.signed && !j.signed.stale) ? [] : ((j.pay && j.pay.items) || []).filter(x => !((j.payments || {})[x.label] || {}).status && x.due && x.due <= E.ymd(new Date(Date.now() + 3 * 864e5)));
    for (const x of due) pend.push(x.label + ' (due ' + x.due + ')'); if (!pend.length) return null;
    const url = location.origin + location.pathname.replace(/console\.html$/, '') + 'client.html?t=' + cur.portal.token, text = 'Hi' + (j.client ? ' ' + j.client : '') + ', a quick reminder about "' + j.title + '" — still waiting on: ' + pend.join(', ') + '. Everything is on your page: ' + url;
    const st = el('small', { class: 'dim' });
    return el('div', { class: 'note' }, el('b', { text: '⏰ Waiting on the client: ' }), pend.join(' · '), el('div', { class: 'row', style: 'margin-top:6px' }, el('button', { class: 'btn ghost sm', type: 'button', text: 'Post a reminder on their page', onclick: async e => { e.target.disabled = true; try { await api('portal/' + cur.portal.token + '/reply', { text }); st.textContent = ' ✓ Posted ' + new Date().toLocaleTimeString(); } catch (x) { st.textContent = ' Could not post: ' + x.message; e.target.disabled = false; } } }), el('a', { class: 'btn ghost sm', href: 'https://wa.me/?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener', text: 'Remind on WhatsApp' }), st)); }
  // live view of the client's side: opened, answered, line-by-line review, change requests waiting for a decision, shared status
  async function portalStatus(box) {
    if (!cur || !cur.portal) return; let j; try { j = await api('portal/' + cur.portal.token + '/status'); } catch (e) { box.textContent = ''; box.appendChild(el('p', { class: 'dim', text: /expired|404/.test(e.message) ? 'This link has expired — create a new one.' : 'Client status unavailable right now.' })); return; }
    { const cs = j.signed ? { name: j.signed.name, at: j.signed.at, stale: !!j.signed.stale } : null; if (JSON.stringify(cs) !== JSON.stringify(cur.clientSign || null)) { cur.clientSign = cs; persist(); } }   // the Sign-off tab shows the client's signature too
    const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
    const rv = j.lines.map(l => ({ l, r: j.reviews[l.slot] })), cnt = v => rv.filter(x => x.r && x.r.v === v).length; const pending = j.changes.filter(c => c.status === 'pending');
    box.textContent = '';
    box.append(...[el('div', { class: 'row pstages' }, ['needs_answers', 'in_review', 'agreed', 'in_progress', 'delivered'].map(k => el('span', { class: 'pill ' + (k === j.stage ? 'confirmed' : 'missing'), text: STAGE[k] }))),
      remindBox(j),
      el('ul', { class: 'chk' }, el('li', null, el('span', { text: j.opened ? '👁 Opened ' + j.opened + ' time' + (j.opened > 1 ? 's' : '') + ' · last ' + ago(j.lastOpen) : '👁 Not opened yet' })),
        el('li', null, el('span', { text: (j.round > 1 ? '✎ Round ' + j.round + ' · ' : '✎ ') + (j.answers && j.answers.length ? 'Answered ' + j.answers.length + ' question(s) · ' + ago(j.at) : 'No answers yet') })), roundBox(j, box),
        el('li', null, el('span', { text: j.lines.length ? '☑ Brief review: ' + cnt('agree') + ' agreed · ' + cnt('question') + ' question(s) · ' + cnt('change') + ' change(s) · ' + (j.lines.length - cnt('agree') - cnt('question') - cnt('change')) + ' not reviewed' : '☑ No brief lines shared yet — press "Share latest brief"' }))),
      rv.filter(x => x.r && x.r.v !== 'agree').length ? el('div', { class: 'note warn' }, el('b', { text: 'The client asked about these lines' }), el('ul', null, rv.filter(x => x.r && x.r.v !== 'agree').map(x => el('li', null, el('b', { text: (x.r.v === 'question' ? '? ' : '✎ ') + x.l.label + ': ' }), el('span', { class: 'notranslate', text: '“' + x.r.note + '”' }), lineAct(x))))) : null,
      (j.reviewLog || []).length ? el('details', { class: 'note' }, el('summary', { text: 'Earlier questions and change notes from the client · ' + j.reviewLog.length + ' (the line has changed since)' }), el('ul', null, j.reviewLog.slice().reverse().map(x => el('li', null, el('b', { text: (x.v === 'question' ? '? ' : '✎ ') + ((res && (res.brief.find(f => f.slot === x.slot) || {}).label) || x.slot) + ': ' }), el('span', { class: 'notranslate', text: '“' + x.note + '”' }), el('small', { class: 'dim', text: '  · on “' + String(x.value || '').slice(0, 60) + '” · ' + new Date(x.at).toLocaleDateString() }))))) : null,
      j.changes.length ? el('div', { class: 'stack' }, el('p', { class: 'kicker', text: 'Change requests · ' + pending.length + ' waiting for you' }), el('ul', { class: 'chk' }, j.changes.slice().reverse().map(c => el('li', { class: c.status === 'pending' ? '' : 'handled' }, el('span', null, el('b', { class: 'notranslate', text: '“' + c.text + '”' }), el('small', { class: 'dim', style: 'display:block', text: (c.status === 'pending' ? 'waiting · ' : c.status + ' · ') + 'about ' + c.hrs + ' h extra · ' + ago(c.at) }),
        c.status === 'pending' ? el('span', { class: 'row' }, el('button', { class: 'chip', type: 'button', text: '✓ Accept (est. +' + c.hrs + ' h)', onclick: () => decide(c, 'accepted', box) }), el('button', { class: 'chip', type: 'button', text: '✕ Decline', onclick: () => decide(c, 'declined', box) })) : null))))) : null,
      j.signed ? el('p', { class: 'note ' + (j.signed.stale ? 'warn' : 'ok') }, el('b', { text: (j.signed.stale ? '⚠ Signed before the latest change — ask the client to sign again. ' : '✍ Signed by the client: ') }), j.signed.name + ' · ' + new Date(j.signed.at).toLocaleString() + (j.signed.to ? ' · one-time code to ' + j.signed.to + (j.signed.via === 'demo' ? ' (demo code)' : ' by ' + j.signed.via) : '') + ' · agreed in ' + j.round + ' round' + (j.round > 1 ? 's' : '') + ' of questions · fingerprint ', el('code', { class: 'notranslate', text: j.signed.fp.slice(0, 16) + '…' })) : j.ready ? el('p', { class: 'note', text: '✍ Every line is agreed — the client can now sign on their page.' }) : null,
      j.files.length ? el('div', { class: 'stack' }, el('p', { class: 'kicker', text: 'Files and voice notes from the client · ' + j.files.length }), el('ul', { class: 'chk' }, j.files.slice().reverse().map(f => { const url = 'api/portal/' + cur.portal.token + '/file/' + f.id; return el('li', null, el('span', null, f.voice ? el('span', null, '🎙 Voice note ', el('audio', { controls: true, src: url, preload: 'none', style: 'height:30px;vertical-align:middle;max-width:220px' })) : el('a', { href: url, target: '_blank', rel: 'noopener', text: '📎 ' + f.name }), el('small', { class: 'dim', style: 'display:block', text: (f.q ? 'for: “' + f.q.slice(0, 70) + '” · ' : '') + Math.round(f.size / 1024) + ' KB · ' + ago(f.at) }), f.voice && f.text ? el('q', { class: 'vsaid notranslate', style: 'display:block;font-style:italic', text: 'Transcript: ' + f.text }) : null)); }))) : null,
      j.pay && j.pay.items.length ? el('div', { class: 'stack' }, el('p', { class: 'kicker', text: 'Payments the client sees · confirm when the money reaches your account' }), el('ul', { class: 'chk' }, j.pay.items.map(it => { const p2 = j.payments[it.label] || {}; return el('li', { class: p2.status === 'confirmed' ? 'handled' : '' }, el('span', null, el('b', { text: it.label + ' · ' + money(it.amount, j.pay.currency) }), el('small', { class: 'dim', style: 'display:block', text: 'due ' + it.due + ' · ' + ({ claimed: 'client says paid · ref ' + p2.ref, confirmed: 'confirmed' + (p2.ref ? ' · ref ' + p2.ref : ''), not_received: 'you marked: not received yet' }[p2.status] || 'not paid yet') }),
        p2.status === 'claimed' ? el('span', { class: 'row' }, el('button', { class: 'chip', type: 'button', text: '✓ Received', onclick: () => payConfirm(it, true, box) }), el('button', { class: 'chip', type: 'button', text: '✕ Not received yet', onclick: () => payConfirm(it, false, box) })) : null)); }))) : null,
      threadBox(j, box),
      el('div', { class: 'row' }, el('span', { class: 'mono dim', text: 'Project status the client sees:' }), el('button', { class: 'chip', type: 'button', 'aria-pressed': String(j.stage === 'in_progress'), text: 'Mark In progress', onclick: () => setStage('in_progress', box) }), el('button', { class: 'chip', type: 'button', 'aria-pressed': String(j.stage === 'delivered'), text: 'Mark Delivered', onclick: () => setStage('delivered', box) }), el('button', { class: 'chip', type: 'button', text: 'Automatic', title: 'Status follows the client\'s answers and review', onclick: () => setStage('', box) }))].filter(Boolean));
    I.apply(box);
  }
  // serverless hosting may not keep a live connection open: while the client panel is on screen, check every 30 s
  setInterval(() => { const sb = document.querySelector('.pstat'); if (sb && !document.hidden && cur && cur.portal) { portalStatus(sb); pullPortal(true); } }, 30000);
  /* a client's ✎ change or ? question on one line gets an answer from you: use their wording (the line updates for them to agree again), or keep yours with a reply */
  function lineAct(x) { if (!cur.portal || !res || /^(chg|price|excluded)/.test(x.l.slot)) return null; const f = res.brief.find(b => b.slot === x.l.slot); if (!f) return null; const busy = { v: false };
    const reply = async text => { try { await api('portal/' + cur.portal.token + '/reply', { text }); } catch (e) {} };
    return el('span', { class: 'row', style: 'margin-top:6px;gap:6px' },
      x.r.v === 'change' ? el('button', { class: 'chip', type: 'button', text: '✓ Make their change', onclick: async () => { if (busy.v) return; const curV = cur.edits[f.slot] != null ? cur.edits[f.slot] : f.confirmed ? f.value : ''; const nv = prompt('The client asked: "' + x.r.note + '"\n\nNew value for ' + f.label + ' (edit it so it reads as the decision):', curV); if (!nv || !nv.trim()) return; busy.v = true; cur.edits[f.slot] = nv.trim().slice(0, 200); persist(); await reply('I updated "' + f.label + '" as you asked: "' + cur.edits[f.slot] + '". Please check that line again.'); try { await api('portal/' + cur.portal.token + '/lines', { lines: portalLines(), open: portalOpen(), pay: portalPay() }); } catch (e) {} toast('Line updated — the client is asked to agree to it again', 'ok'); render(); } }) : null,
      el('button', { class: 'chip', type: 'button', text: x.r.v === 'change' ? '✕ Keep mine and reply' : '↩ Reply', onclick: async () => { const t = prompt('Your reply to the client about "' + f.label + '":', ''); if (!t) return; await reply(f.label + ': ' + t); toast('Reply sent to the client', 'ok'); } })); }
  async function decide(c, decision, box) {
    if (decide.busy) return; decide.busy = true; setTimeout(() => { decide.busy = false; }, 1500);   // a double click sends one decision
    const note = decision === 'declined' ? (prompt('Reason to show the client (optional):', '') || '') : ''; if (note === null) return;
    try { await api('portal/' + cur.portal.token + '/decide', { id: c.id, decision, note }); if (decision === 'accepted') { cur.agreedChanges = (cur.agreedChanges || []).concat({ text: c.text, hrs: c.hrs, at: Date.now() }); if (res && c.hrs) cur.quote = (cur.quote || res.effort.p50) + c.hrs; persist(); /* agreed extra work is added to the hours quoted */ try { cur.ledger = cur.ledger || []; await post('Change request accepted: ' + c.text, c.hrs, 'Scope:Change requests', 'Client:Approved hours'); } catch (e) {} }
      toast(decision === 'accepted' ? 'Accepted — ' + c.hrs + ' h added to the change log' : 'Declined — the client sees your reason', 'ok'); portalStatus(box); } catch (e) { toast(e.message, 'bad'); }
  }
  function threadBox(j, box) {
    const ta = el('textarea', { placeholder: 'Reply to the client…', 'aria-label': 'Reply to the client', style: 'min-height:60px' });
    return el('div', { class: 'stack' }, el('p', { class: 'kicker', text: 'Messages with the client · ' + j.thread.length }),
      el('ul', { class: 'pthread' }, j.thread.length ? j.thread.slice(-30).map(m => el('li', { class: m.from }, el('small', { class: 'dim', text: (m.from === 'client' ? (j.client || 'Client') : 'You') + ' · ' + new Date(m.at).toLocaleString() }), el('span', { class: 'notranslate', text: m.text }))) : el('li', { class: 'dim', text: 'No messages yet. The client can write to you from their page.' })),
      ta, el('button', { class: 'btn sm', type: 'button', text: 'Send reply', onclick: async () => { const text = ta.value.trim(); if (!text) return; try { await api('portal/' + cur.portal.token + '/reply', { text }); toast('Sent — the client sees it on their page', 'ok'); portalStatus(box); } catch (e) { toast(e.message, 'bad'); } } }));
  }
  async function payConfirm(it, ok, box) { try { await api('portal/' + cur.portal.token + '/payconfirm', { label: it.label, ok }); if (ok) { cur.paid = Object.assign(cur.paid || {}, { [it.label]: E.ymd(new Date()) }); persist(); notify('Payment received', cur.title + ' · ' + it.label); renderSide(); } toast(ok ? 'Confirmed — marked as paid on the Proposal tab too' : 'The client is asked to check the payment', 'ok'); portalStatus(box); } catch (e) { toast(e.message, 'bad'); } }
  // after the client answers, the questions that are still open can go out as the next round on the same link
  function roundBox(j, box) {
    if (!res || !(j.answers && j.answers.length)) return null;
    const asked = new Set(j.questions.concat(...(j.past || []).map(r => r.answers.map(a => a.q))));
    const next = resolved().questions.map(q => (cur.qlang && cur.qlang !== 'en' && q.loc && q.loc[cur.qlang]) || q.q).filter(q => !asked.has(q)).slice(0, 8);
    if (!next.length) return el('li', null, el('span', { class: 'dim', text: '✓ Nothing left to ask — every open question has been answered or asked' }));
    return el('li', null, el('span', { text: next.length + ' question(s) still open after round ' + j.round }), el('button', { class: 'chip', type: 'button', text: '➤ Send as round ' + (j.round + 1), onclick: async () => { try { await api('portal/' + cur.portal.token + '/round', { questions: next }); toast('Round ' + (j.round + 1) + ' sent — the client sees the new questions on the same link', 'ok'); portalStatus(box); } catch (e) { toast(e.message, 'bad'); } } }));
  }
  async function setStage(stage, box) { try { await api('portal/' + cur.portal.token + '/stage', { stage }); cur.stage = stage; if (stage === 'delivered') cur.deliveredAt = Date.now(); persist(); toast('The client now sees: ' + (STAGE[stage] || 'automatic status'), 'ok'); portalStatus(box); } catch (e) { toast(e.message, 'bad'); } }
  // which brief decision a question is about (questions may have been sent translated)
  /* every question in every language the engine wrote it in, so the client's language switch also switches the questions */
  function qlocOf(q) { const o = { en: q.q }; Object.keys(q.loc || {}).forEach(l => { if (q.loc[l]) o[l] = q.loc[l]; }); if (cur.qdef) Object.keys(o).forEach(l => { const d = E.suggestDefault(q, l); if (d) o[l] += ' (' + d + ')'; }); return o; }
  function sentQ(q) { const base = (cur.qlang && cur.qlang !== 'en' && q.loc && q.loc[cur.qlang]) || q.q, dflt = cur.qdef ? E.suggestDefault(q, cur.qlang || 'en') : '', t = dflt ? base + ' (' + dflt + ')' : base; if (q.slot) { cur.qslots = cur.qslots || {}; cur.qslots[t] = q.slot; } return t; }   // remembers which decision each sent question is about
  // "ok" to a question that carried a suggested default means the client agreed to that default
  /* an answer that is markup or keyboard-mash ("<b>x</b>", "asdfgh") is not a decision: it stays open instead of becoming a brief line */
  function junkAns(v) { const t = String(v || '').replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/gi, ' ').trim(); if (!/[\p{L}\p{M}\p{N}]{2,}/u.test(t)) return true; const lat = t.match(/[a-z]+/gi) || []; return !/[\u0900-\u0DFF]/.test(t) && !/\d/.test(t) && lat.length > 0 && lat.length <= 3 && lat.every(w => w.length >= 4 && (!/[aeiouy]/i.test(w) || /(.)\1\1/i.test(w) || /^(asdf|qwer|zxcv|hjkl|xxxx|blah)/i.test(w) || /^(test|testing|abcd)$/i.test(w))); }
  function ansText(a) { if (junkAns(a.a)) return 'Not sure yet'; const v = String(a.a || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), dm = String(a.q || '').match(/\((?:If we don’t hear otherwise: |अगर आप कुछ और न कहें तो: |तुम्ही वेगळं काही सांगितलं नाही तर: )(.+)\)\s*$/);
    return dm && /^\s*(ok|okay|ok ?ok|yes|yep|sure|fine|agreed|sounds good|haan|ha|ji|ji haan|theek hai|thik hai|chalega|ठीक|ठीक है|हाँ|हां|जी|चलेगा|हो|होय|चालेल)\s*[.!]*\s*$/i.test(v) ? 'Agreed to the suggestion: “' + dm[1] + '”' : v; }
  function qSlot(q) { q = String(q || '').trim(); if (cur.qslots && cur.qslots[q]) return cur.qslots[q]; const hit = (res && res.questions || []).find(x => x.q === q || Object.values(x.loc || {}).includes(q)); return hit && hit.slot && E.SLOTS.some(s => s.id === hit.slot) ? hit.slot : null; }
  async function pullPortal(quiet) {
    if (!acct || !cur || !cur.portal) return; try { const j = await api('portal/' + cur.portal.token + '/answers'); if (j.answers && j.answers.length && j.at !== cur.portal.seen) { cur.portal.seen = j.at; cur.answers = (cur.answers ? cur.answers + '\n' : '') + j.answers.map(a => { const sl = qSlot(a.q), lab = sl && (E.SLOTS.find(x => x.id === sl) || {}).label, t = ansText(a); return (lab ? lab + ': ' : '') + t + (/[.!?।॥]$/.test(t.trim()) ? '' : '.'); }).join('\n'); /* each answer carries the topic of its question, so it is checked as an answer to that question */ cur.portalLog = (cur.portalLog || []).concat(j.answers.map(a => ({ q: a.q, a: a.a, at: j.at }))); cur.ansSlots = Object.assign({}, cur.ansSlots || {}); cur.ansIdk = Object.assign({}, cur.ansIdk || {}); j.answers.forEach(a => { const sl = qSlot(a.q), v = ansText(a); if (!sl || v.trim().length < 2) return; if (/^(?:abhi |still |honestly |sorry,? )?(i don.?t know|i do not know|dont know|not sure|unsure|no idea|not decided|undecided|tbd|to be decided|will tell later|will let you know|pata nahi|pata nhi|nahi pata|mujhe nahi pata|maloom nahi|पता नहीं|मुझे नहीं पता|मुझे पता नहीं|नहीं पता|अभी पता नहीं|अभी तय नहीं|तय नहीं|मालूम नहीं|माहीत नाही|मला माहीत नाही|अजून माहीत नाही|अजून ठरलं नाही|ठरलेलं नाही|தெரியாது|எனக்குத் தெரியாது|இன்னும் தெரியவில்லை|জানি না|এখনও জানি না|ખબર નથી|હજુ ખબર નથી)/i.test(v.trim()) || /^.{0,12}(पता नहीं|नहीं पता|don.?t know|not sure|no idea|माहीत नाही)[\s.!।]*$/i.test(v.trim())) { cur.ansIdk[sl] = true; delete cur.ansSlots[sl]; } else { cur.ansSlots[sl] = v; delete cur.ansIdk[sl]; } }); analyze({ version: 'client reply · round ' + (j.round || 1) + ' (portal)' }); } else if (!quiet) toast('No new answers yet', 'warn'); } catch (e) { if (!quiet) toast(e.message, 'warn'); }
  }

  // ---------------- places, live data ----------------
  function allPlaces() { return window.SS_CITIES.map(c => ({ name: c[0], cc: c[1], cont: c[2], lat: c[3], lon: c[4], tz: c[5] })).concat(live.places.map(p => Object.assign({ added: true }, p))); }
  function placeSelect(val, on) { const s = el('select', { class: 'lang', 'aria-label': 'Client location' }); const ps = allPlaces(); ps.forEach(p => s.appendChild(el('option', { value: p.name, text: p.name + ' · ' + p.cc + (p.added ? ' ★' : '') }))); s.value = val; s.addEventListener('change', () => on(s.value)); return s; }
  const placeOf = name => allPlaces().find(p => p.name === name) || allPlaces()[0];
  function offsetMin(tz, d) { try { const s = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(d).find(x => x.type === 'timeZoneName').value; const m = s.match(/GMT([+-])(\d{2}):?(\d{2})?/); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0)) : 0; } catch (e) { return 0; } }
  function localParts(tz, d) { const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d); const o = {}; f.forEach(x => o[x.type] = x.value); return o; }
  const myTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  async function holidays(cc, year) {
    const k = cc + year; if (live.hol[k]) return live.hol[k];
    if (online) { try { const j = await api('live/holidays?cc=' + cc + '&year=' + year); live.hol[k] = { src: j.source, map: j.holidays }; return live.hol[k]; } catch (e) {} }
    if (cc === 'IN') { const m = {}; for (const d in window.SS_IN_HOLIDAYS) if (d.startsWith(year)) m[d] = window.SS_IN_HOLIDAYS[d]; live.hol[k] = { src: 'bundled list (offline)', map: m }; return live.hol[k]; }
    live.hol[k] = { src: 'unavailable offline', map: {} }; return live.hol[k];
  }
  async function fx() { if (live.fx || live.fxState === 'fail') return live.fx; if (!online) { live.fxState = 'fail'; return null; } try { live.fx = await api('live/fx'); live.fxState = 'ok'; } catch (e) { live.fxState = 'fail'; } return live.fx; }

  function paneTimeline(p) {
    if (!res) return p.appendChild(el('p', { class: 'note', text: 'Analyze a request first.' }));
    const pl = placeOf(cur.client.place); const r = res; const ef = r.effort;
    const left = el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Deadline reality check · client in ' + pl.name }));
    if (!r.timing) left.appendChild(el('p', { class: 'note warn', text: 'No exact delivery date in the request — the deadline is ' + (r.slotStatus.deadline === 'unclear' ? 'unclear' : 'missing') + '. Ask: "' + E.SLOTS.find(s => s.id === 'deadline').q + '"' }));
    else {
      const holBox = el('div', { class: 'stack' }, el('p', { class: 'dim', text: 'Loading public holidays…' })); left.appendChild(holBox);
      const now = new Date(), dl = new Date(r.timing.date + 'T00:00:00');
      Promise.all([holidays(pl.cc, now.getFullYear()), dl.getFullYear() !== now.getFullYear() ? holidays(pl.cc, dl.getFullYear()) : null]).then(hs => {
        const map = Object.assign({}, hs[0].map, hs[1] ? hs[1].map : {}); const inRange = Object.keys(map).filter(d => d > E.ymd(now) && d <= r.timing.date).sort();
        const wd = E.workingDays(now, dl, Object.keys(map)); const cap = wd * 6; const fits = cap >= (cur.quote || ef.p50);
        holBox.textContent = '';
        holBox.append(...[el('div', { class: 'gauges' }, gauge('working days left', Math.min(100, wd), false, '', wd), gauge('hours you can work (6 h/day)', Math.min(100, Math.round(cap / Math.max(1, ef.p90) * 100)), false, '', cap + ' h')),
          el('p', { class: 'note ' + (fits ? 'ok' : 'bad'), text: (r.timing.past ? 'The date ' + r.timing.date + ' is already in the past. ' : '') + wd + ' working days to ' + r.timing.date + ' ≈ ' + cap + ' h, against ' + (cur.quote || ef.p50) + ' h planned — ' + (fits ? 'fits.' : 'does NOT fit: ask to move the date or cut scope.') }),
          r.timing.weekend ? el('p', { class: 'note warn', text: 'The deadline falls on a weekend in the request\'s calendar.' }) : null,
          map[r.timing.date] ? el('p', { class: 'note bad', text: 'The deadline is a public holiday in ' + pl.cc + ': ' + map[r.timing.date] }) : null,
          el('p', { class: 'kicker', text: 'Public holidays before the deadline (' + pl.cc + ') · source: ' + hs[0].src }),
          inRange.length ? el('ul', { class: 'chk' }, inRange.map(d => el('li', null, el('span', { text: d + ' — ' + map[d] })))) : el('p', { class: 'dim', text: 'None found in this window.' })].filter(Boolean));
        if (!fits) notifyOnce('fit_' + cur.id + r.timing.date, 'Deadline risk', cur.title + ': ' + r.timing.date + ' leaves ' + cap + ' h for ' + (cur.quote || ef.p50) + ' h of work');
      });
    }
    // effort chooser — quote more or less than the plan
    const q = cur.quote || ef.p50; const lo = Math.max(1, Math.round(ef.p10 * .5)), hi = Math.round(ef.p90 * 1.5);
    const band = el('div', { class: 'band', 'aria-hidden': 'true' }); const pos = v => ((v - lo) / (hi - lo) * 100) + '%';
    band.append(el('div', { class: 'rng', style: 'left:' + pos(ef.p10) + ';width:calc(' + pos(ef.p90) + ' - ' + pos(ef.p10) + ')' }), el('div', { class: 'mk', style: 'left:' + pos(ef.p50) }, el('span', { text: 'plan ' + ef.p50 })), el('div', { class: 'ch', id: 'qMark', style: 'left:' + pos(q) }));
    const num = el('input', { type: 'number', min: lo, max: hi, value: q, 'aria-label': 'Hours to quote' }); const rng = el('input', { type: 'range', min: lo, max: hi, value: q, 'aria-label': 'Hours to quote slider' });
    const noteEl = el('p', { class: 'note' });
    const rule = Math.round(ef.p50 * (1 + .05 * r.counts.missing));
    function setQ(v) { v = Math.max(lo, Math.min(hi, Math.round(+v || ef.p50))); cur.quote = v; num.value = v; rng.value = v; $('qMark') && ($('qMark').style.left = pos(v));
      const k = v < ef.p10 ? ['bad', 'Below the best case (' + ef.p10 + ' h): you would very likely end up working unpaid hours.'] : v > ef.p90 ? ['warn', 'Above the safe estimate (' + ef.p90 + ' h): safe for you, but the price may put the client off.'] : ['ok', 'Inside the likely range ' + ef.p10 + '–' + ef.p90 + ' h. ' + (v >= ef.p50 ? 'Covers the plan.' : 'Leaner than the plan — keep scope tight.')];
      noteEl.className = 'note ' + k[0]; noteEl.textContent = k[1] + ' You are quoting ' + v + ' h — the Proposal, Sign-off and CLARA use this figure (the engine\'s own estimate was ' + ef.p50 + ' h).'; persist(); }
    num.addEventListener('input', () => setQ(num.value)); rng.addEventListener('input', () => setQ(rng.value));
    const right = el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'How many hours to quote · use − / + or the slider' }),
      el('p', { class: 'dim', text: 'An estimate, not a promise. It starts from the project type, pages and features, and every unclear or missing decision makes the range wider. Lean = best case, Plan = most likely, Safe = with a buffer.' }), band,
      el('div', { class: 'qty', 'data-repeat': '' }, el('button', { class: 'ibtn', type: 'button', 'aria-label': 'Less', text: '−', onclick: () => setQ(cur.quote - 1) }), num, el('button', { class: 'ibtn', type: 'button', 'aria-label': 'More', text: '+', onclick: () => setQ(cur.quote + 1) }), el('span', { class: 'mono dim', text: 'hours' })), rng,
      el('div', { class: 'chiprow' }, [['Lean (best case)', ef.p10], ['Plan (most likely)', ef.p50], ['Safe (with buffer)', ef.p90], ['+5% per open decision', rule]].map(([l, v]) => el('button', { class: 'chip', type: 'button', text: l + ' · ' + v + 'h', title: l === "Today's rule" ? 'plan + 5% per missing decision (' + r.counts.missing + ')' : '', onclick: () => setQ(v) }))), noteEl);
    setQ(q);
    // budget with live FX
    const bItem = budgetOf();
    const fxBox = el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Budget · live exchange rates' }));
    if (!bItem) fxBox.appendChild(el('p', { class: 'note warn', text: 'No amount is stated, so there is nothing to convert. Budget stays To be confirmed.' }));
    else { fxBox.appendChild(el('p', { text: (bItem.edited ? 'Current (your edit): ' : 'Stated: ') + bItem.value + (bItem.quote && bItem.quote.text ? ' (“' + bItem.quote.text + '”)' : '') })); const fb = el('div', { class: 'dim', text: 'Fetching rates…' }); fxBox.appendChild(fb);
      fx().then(rates => { fb.textContent = ''; const a = bItem.amount; if (!rates) { fb.append(el('p', { class: 'note warn', text: 'Live rates unavailable ' + (online ? '(feed unreachable)' : '(offline mode)') + '. Implied rate in ' + a.currency + ': ' + Math.round(a.value / (cur.quote || ef.p50)) + '/h.' })); return; }
        const usd = a.value / (rates.rates[a.currency] || 1); fb.append(el('table', { class: 'bt' }, el('tbody', null, ['INR', 'USD', 'EUR', 'GBP', 'AED'].map(c => el('tr', null, el('th', { text: c }), el('td', { text: Math.round(usd * rates.rates[c]).toLocaleString() }), el('td', { class: 'cite', text: Math.round(usd * rates.rates[c] / (cur.quote || ef.p50)).toLocaleString() + ' /h at ' + (cur.quote || ef.p50) + ' h' }))))), el('p', { class: 'mono dim', text: 'source: ' + rates.source + ' · ' + rates.date })); }); }
    p.append(el('div', { class: 'grid2' }, left, right), el('div', { style: 'margin-top:14px' }, fxBox));
  }
  const fired = new Set(); function notifyOnce(k, a, b) { if (fired.has(k)) return; fired.add(k); notify(a, b, 'warn'); if (acct) api('alert', { title: a, body: b }).catch(() => {}); }

  // ---------------- progress + documents (shared by ticks, sidebar, PDFs) ----------------
  function progress(r) { r = r || (res && cur ? resolved() : res); if (!r || !cur) return { done: 0, total: 0, pct: 0 }; const items = r.checklist.filter(c => !c.tbc); const done = items.filter(c => cur.checks[c.text]).length; return { done, total: items.length, pct: items.length ? Math.round(done / items.length * 100) : 0 }; }
  function propCalc() {
    const bc = (res.items.find(i => i.slot === 'budget' && i.amount) || { amount: { currency: 'INR' } }).amount.currency; const pr = Object.assign({ rate: bc === 'INR' ? 800 : 40, currency: bc, gst: bc === 'INR', discount: 0, upi: '', bank: '', name: sess.name || '' }, cur.proposal || {});
    const hours = cur.quote || res.effort.p50, sub = hours * Math.max(0, +pr.rate || 0) * (1 - Math.min(100, Math.max(0, +pr.discount || 0)) / 100), tax = pr.gst && pr.currency === 'INR' ? sub * .18 : 0, total = sub + tax;
    const ms = milestones(); const paid = cur.paid || {}; const received = ms.reduce((a, m) => a + (paid[m[0]] ? msAmt(total, m) : 0), 0);
    return { pr, hours, sub, tax, total, ms, paid, received };
  }
  async function docData() {
    const c = propCalc(); const allQ = res.questions.concat((cur.extraQs || []).map(q => ({ q, pri: 2 })));
    let fpQR = '', upiQR = '';
    try { const qrcode = await loadQR(); if (cur.signed) { const q = qrcode(0, 'M'); q.addData('BriefReady sign-off · ' + cur.title + ' · sha256:' + cur.signed.fp); q.make(); fpQR = q.createSvgTag({ cellSize: 3, margin: 1, scalable: true }); }
      if (c.pr.upi && c.pr.currency === 'INR') { const q2 = qrcode(0, 'M'); q2.addData(upiURL(c.pr, c.total * c.ms[0][1])); q2.make(); upiQR = q2.createSvgTag({ cellSize: 3, margin: 1, scalable: true }); } } catch (e) {}
    let chain = 'no entries'; if (cur.ledger.length) { const v = await verifyChain(); chain = v.ok ? 'intact (' + cur.ledger.length + ' entries)' : 'BROKEN at entry ' + v.at; }
    const pl = placeOf(cur.client.place);
    return { title: cur.title, client: clientName(), place: pl.name + ', ' + pl.cc, by: sess.name || sess.email, lang: I.lang, res: resolved(), edits: cur.edits, checks: cur.checks, progress: progress(), questions: allQ, answered: cur.answered || {},
      prop: { from: c.pr.name || sess.name, hours: c.hours, rate: money(c.pr.rate, c.pr.currency) + '/h', sub: money(c.sub, c.pr.currency), tax: c.tax ? money(c.tax, c.pr.currency) : '', total: money(c.total, c.pr.currency), discount: c.pr.discount, upi: c.pr.currency === 'INR' ? c.pr.upi : '', qr: upiQR,
        milestones: c.ms.map(m => ({ name: m[0], pct: Math.round(m[1] * 100), amount: money(msAmt(c.total, m), c.pr.currency), due: E.ymd(m[2]), paid: c.paid[m[0]] || '' })) },
      ledger: cur.ledger, chain, signed: cur.signed, fpQR, flags: E.redFlags(res.original), hidden: E.hiddenReqs(res, pl.cc), handled: cur.handled || {}, versionsList: cur.versions, versions: cur.versions.length };
  }
  async function makeDoc(kind, how) {
    if (!res) return toast('Analyze a request first', 'warn'); const d = await docData(); if (kind === 'signoff' && !cur.signed) return toast('Sign the brief first (tab 8)', 'warn');
    const html = DOCS.DOC[kind](d); const name = cur.title + ' — ' + ({ brief: 'Brief', proposal: 'Proposal', ledger: 'Change log', signoff: 'Sign-off certificate' })[kind];
    if (how === 'html') { try { DOCS.saveHTML(name, html); toast('Saved ' + name + '.html', 'ok'); } catch (e) { toast('Download blocked here', 'warn'); } }
    else if (how === 'docx') { try { OFFICE.saveDocx(name, html, { by: d.by }); toast('Saved ' + name + '.docx — opens in Word, Google Docs and LibreOffice', 'ok'); } catch (e) { toast('Word download failed: ' + e.message, 'warn'); } }
    else if (how === 'view') { if (!DOCS.preview(html)) toast('Allow pop-ups to preview', 'warn'); }
    else { DOCS.printDoc(html); toast('Choose "Save as PDF" as the printer', 'ok'); }
  }
  const docButtons = kind => el('div', { class: 'row docrow' }, el('button', { class: 'btn pri', type: 'button', text: '⬇ PDF', onclick: () => makeDoc(kind, 'pdf') }), el('button', { class: 'btn', type: 'button', text: '⬇ Word (.docx)', onclick: () => makeDoc(kind, 'docx') }), el('button', { class: 'btn', type: 'button', text: '⬇ Designed HTML', onclick: () => makeDoc(kind, 'html') }), el('button', { class: 'btn ghost', type: 'button', text: 'Preview', onclick: () => makeDoc(kind, 'view') }));
  function upiURL(pr, amt) { return 'upi://pay?pa=' + encodeURIComponent(pr.upi) + '&pn=' + encodeURIComponent(pr.name || 'Freelancer') + '&am=' + Math.round(amt) + '&cu=INR&tn=' + encodeURIComponent(cur.title.slice(0, 40)); }
  // inline prompt (no browser dialogs)
  function ask(anchor, label, placeholder, onSave) {
    const box = el('div', { class: 'askbox' }); const inp = el('input', { class: 'inp', placeholder: placeholder || '', 'aria-label': label });
    const save = () => { const v = inp.value.trim(); if (!v) return; box.remove(); onSave(v); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') box.remove(); });
    box.append(el('span', { class: 'mono dim', text: label }), el('div', { class: 'row' }, inp, el('button', { class: 'btn sm', type: 'button', text: 'Save', onclick: save }), el('button', { class: 'btn ghost sm', type: 'button', text: 'Cancel', onclick: () => box.remove() })));
    anchor.after(box); inp.focus();
  }

  // answers that were held back: why, and a ready follow-up message for the client
  function answerIssuesBox() {
    const iss = cur.answerIssues || []; if (!iss.length) return null;
    const msg = E.followUp ? E.followUp(iss, cur.client.name, cur.tone) : '';
    return el('div', { class: 'note warn ansiss' }, el('b', { text: '⚠ ' + iss.length + ' answer' + (iss.length > 1 ? 's need' : ' needs') + ' a clearer answer — not marked as confirmed' }),
      el('ul', null, iss.map(i => el('li', null, el('b', { text: i.label + ': ' }), el('span', { class: 'notranslate', text: '“' + i.line.replace(/^\s*[^:]{2,40}:\s*/, '') + '” ' }), el('span', { class: 'dim', text: '— ' + i.why })))),
      el('div', { class: 'row' }, el('button', { class: 'btn pri sm', type: 'button', text: 'Copy follow-up for the client', onclick: () => copy(msg) }), el('button', { class: 'btn ghost sm', type: 'button', text: 'Preview message', onclick: e => { const pre = el('pre', { class: 'msgp', text: msg }); e.currentTarget.replaceWith(pre); } })));
  }
  function confirmFromTick(label, value, how, slot) {
    const c = E.checkAnswers ? E.checkAnswers(label + ': ' + value)[0] : null;
    if (c && !c.ok) { toast('Not saved — ' + c.why + ' Ask the client: ' + c.ask, 'warn'); return; }
    const line = label + ': ' + value.replace(/\s+$/, '') + (/[.!?]$/.test(value.trim()) ? '' : '.');
    cur.answers = (cur.answers ? cur.answers + '\n' : '') + line;
    const sl = slot || (E.SLOTS.find(x => x.label === label) || {}).id; if (sl) cur.manual = (cur.manual || []).concat([{ slot: sl, value: value.trim(), quote: line }]);
    analyze({ version: how });
  }
  function celebrate() { const pg = progress(); if (pg.total && pg.pct === 100 && !cur.allDone && !resolved().checklist.some(c => c.tbc)) { cur.allDone = Date.now(); const body = cur.title + ' — ' + pg.total + ' of ' + pg.total + ' delivered'; if (acct) api('alert', { title: 'All deliverables done', body }).catch(() => notify('All deliverables done', body)); else notify('All deliverables done', body); } if (pg.pct < 100) cur.allDone = 0; }

  // ---------------- proposal & invoice: rate, GST, milestones, UPI, calendar ----------------
  const CUR = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED ' };
  function money(v, c) { return (CUR[c] || c + ' ') + Math.round(v).toLocaleString(c === 'INR' ? 'en-IN' : 'en-US'); }
  function ics(events) { const z = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BriefReady//EN', ...events.flatMap(e => ['BEGIN:VEVENT', 'UID:' + uid() + '@briefready', 'DTSTAMP:' + z(new Date()), e.allDay ? 'DTSTART;VALUE=DATE:' + E.ymd(e.start).replace(/-/g, '') : 'DTSTART:' + z(e.start), e.allDay ? 'DTEND;VALUE=DATE:' + E.ymd(new Date(+e.start + 864e5)).replace(/-/g, '') : 'DTEND:' + z(e.end), 'SUMMARY:' + e.title.replace(/[,;]/g, ' '), 'DESCRIPTION:' + (e.desc || '').replace(/\n/g, '\\n').replace(/[,;]/g, ' '), 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n'); }
  function gcal(e) { const z = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) + '&dates=' + (e.allDay ? E.ymd(e.start).replace(/-/g, '') + '/' + E.ymd(new Date(+e.start + 864e5)).replace(/-/g, '') : z(e.start) + '/' + z(e.end)) + '&details=' + encodeURIComponent(e.desc || ''); }
  /* milestone amounts always add up to the total exactly: the last one takes the rounding */
  function msAmt(total, m) { const ms = milestones(); const k = ms.findIndex(x => x[0] === m[0]); const r = ms.map(x => Math.round(total * x[1])); r[r.length - 1] = Math.round(total) - r.slice(0, -1).reduce((a, b) => a + b, 0); return k < 0 ? Math.round(msAmt(total, m)) : r[k]; }
  function milestones() { const r = res, start = new Date(); const end = r.timing && !r.timing.past ? new Date(r.timing.date + 'T00:00:00') : new Date(+start + Math.ceil((cur.quote || r.effort.p50) / 6 * 7 / 5) * 864e5);
    const span = Math.max(3, (end - start) / 864e5); const at = f => new Date(+start + Math.round(span * f) * 864e5);
    return [['Advance — brief signed', .30, start], ['Design approved', .40, at(.45)], ['Launch & handover', .30, end]]; }
  function paneProposal(p) {
    if (!res) return p.appendChild(el('p', { class: 'note', text: 'Analyze a request first.' }));
    const bc = (res.items.find(i => i.slot === 'budget' && i.amount) || { amount: { currency: 'INR' } }).amount.currency; const pr = cur.proposal = Object.assign({ rate: bc === 'INR' ? 800 : 40, currency: bc, gst: bc === 'INR', discount: 0, upi: '', bank: '', name: sess.name || '' }, cur.proposal || {});
    pr.rate = Math.max(0, +pr.rate || 0); pr.discount = Math.min(50, Math.max(0, +pr.discount || 0)); const hours = cur.quote || res.effort.p50; const sub = hours * pr.rate * (1 - pr.discount / 100); const tax = pr.gst && pr.currency === 'INR' ? sub * .18 : 0; const total = sub + tax;
    const ms = milestones(); const bItem = budgetOf(); const R = resolved();
    const inp = (k, attrs, lab) => { const i = el('input', Object.assign({ class: 'inp', value: pr[k], 'aria-label': lab }, attrs)); i.addEventListener('change', () => { if (attrs.type === 'number') { let v = +i.value; const lo = attrs.min != null ? +attrs.min : 0, hi = attrs.max != null ? +attrs.max : 1e7; if (!isFinite(v) || v < lo || v > hi) { v = Math.min(hi, Math.max(lo, isFinite(v) ? v : lo)); toast(lab + ' must be between ' + lo + ' and ' + hi + ' — set to ' + v, 'warn'); } pr[k] = v; } else { if (k === 'upi' && i.value.trim() && !/^[\w.\-]{2,}@[a-z][a-z0-9]{1,}$/i.test(i.value.trim())) { toast('That does not look like a UPI ID — it should be like name@okbank.', 'warn'); i.value = pr.upi || ''; return; } pr[k] = i.value.trim(); } persist(); render(); });   /* no negative rates or 150% discounts reach a client */ return el('label', { class: 'stack', style: 'gap:4px' }, el('span', { class: 'mono dim', text: lab }), i); };
    const curSel = el('select', { class: 'lang', 'aria-label': 'Currency' }); Object.keys(CUR).forEach(c => curSel.appendChild(el('option', { value: c, text: c }))); curSel.value = pr.currency; curSel.addEventListener('change', () => { pr.currency = curSel.value; persist(); render(); });
    const gst = el('input', { type: 'checkbox', id: 'gstCk' }); gst.checked = pr.gst; gst.addEventListener('change', () => { pr.gst = gst.checked; persist(); render(); });
    const upiLink = amt => 'upi://pay?pa=' + encodeURIComponent(pr.upi) + '&pn=' + encodeURIComponent(pr.name || 'Freelancer') + '&am=' + Math.round(amt) + '&cu=INR&tn=' + encodeURIComponent(cur.title.slice(0, 40));
    const qrBox = el('div', { class: 'qr' });
    if (pr.upi && pr.currency === 'INR') loadQR().then(qrcode => { try { const q = qrcode(0, 'M'); q.addData(upiLink(total * ms[0][1])); q.make(); qrBox.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) {} }).catch(() => { qrBox.textContent = 'QR library unavailable offline — the UPI link still works.'; });
    const doc = () => ['PROPOSAL — ' + cur.title, 'For: ' + (clientName() || 'Client') + ' · From: ' + (pr.name || sess.name), '', 'Agreed scope (confirmed in the brief):', ...R.brief.filter(f => f.confirmed).map(f => '• ' + f.label + ': ' + String(f.value).replace(/ \(edited by you\)$/, '')), '', 'Not included until confirmed:', ...R.brief.filter(f => !f.confirmed).map(f => '• ' + f.label), ...((R.excluded || []).length ? ['', 'Not part of this project (the client said no):', ...R.excluded.map(e => '• ' + e.name + ' (“' + e.quote + '”)')] : []), '', 'Effort: ' + hours + ' h × ' + money(pr.rate, pr.currency) + '/h' + (pr.discount ? ' − ' + pr.discount + '%' : '') + ' = ' + money(sub, pr.currency), tax ? 'GST 18%: ' + money(tax, pr.currency) : '', 'TOTAL: ' + money(total, pr.currency), '', 'Payment milestones:', ...ms.map(m => '• ' + m[0] + ' — ' + Math.round(m[1] * 100) + '% = ' + money(msAmt(total, m), pr.currency) + ' · due ' + E.ymd(m[2])), pr.upi ? '\nPay by UPI: ' + pr.upi : ''].filter(x => x !== '').join('\n');
    const events = ms.map(m => ({ title: cur.title + ' — ' + m[0], start: m[2], allDay: true, desc: Math.round(m[1] * 100) + '% payment · ' + money(msAmt(total, m), pr.currency) }));
    p.append(el('div', { class: 'grid2' },
      el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Price it · from the effort band you chose' }),
        el('div', { class: 'grid3' }, inp('rate', { type: 'number', min: 1 }, 'Hourly rate'), el('label', { class: 'stack', style: 'gap:4px' }, el('span', { class: 'mono dim', text: 'Currency' }), curSel), inp('discount', { type: 'number', min: 0, max: 50 }, 'Discount %')),
        el('label', { for: 'gstCk', class: 'mono' }, gst, ' add GST 18% (India, registered businesses)'),
        el('div', { class: 'grid3' }, inp('name', { type: 'text' }, 'Your name / business'), inp('upi', { type: 'text', placeholder: 'name@okbank' }, 'Your UPI ID (optional)'), inp('bank', { type: 'text', placeholder: 'A/c name · number · IFSC · bank' }, 'Bank transfer details (optional)')),
        el('div', { class: 'gauges' }, gauge('hours quoted', Math.min(100, Math.round(hours / res.effort.p90 * 100)), false, '', hours + ' h'), el('div', { class: 'g money' }, el('b', { text: money(sub, pr.currency) }), el('span', { text: 'subtotal' })), el('div', { class: 'g money' }, el('b', { text: money(tax, pr.currency) }), el('span', { text: 'GST' })), el('div', { class: 'g money' }, el('b', { text: money(total, pr.currency) }), el('span', { text: 'total' }))),
        (() => { const ck = el('input', { type: 'checkbox', id: 'shareCk' }); ck.checked = !!pr.shared;
          ck.addEventListener('change', async () => { pr.shared = ck.checked; persist(); if (cur.portal) { try { await api('portal/' + cur.portal.token + '/lines', { lines: portalLines(), open: portalOpen(), pay: portalPay() }); } catch (e) {} } toast(ck.checked ? (cur.portal ? 'The client now sees this price and payment plan.' : 'The price will show on the client link once you create it.') : 'Price hidden from the client.', 'ok'); render(); });
          return el('label', { class: 'sharebox' + (pr.shared ? ' on' : ''), for: 'shareCk' }, ck, el('span', null, el('b', { text: 'Show this price and payment plan to the client' }), el('small', { class: 'dim', text: pr.shared ? 'On: the client link shows these amounts and how to pay.' : 'Off: the client link shows no amounts until you are happy with the price.' }))); })(),
        bItem ? el('p', { class: 'note ' + (bItem.cap.currency === pr.currency && total > bItem.cap.value ? 'warn' : 'ok'), text: 'Client budget: ' + bItem.value + (bItem.cap.currency === pr.currency ? (total > bItem.cap.value ? ' — your total is ' + money(total - bItem.cap.value, pr.currency) + ' above ' + (bItem.range ? 'the top of that range' : 'it') + '. Trim scope or explain the gap.' : ' — your total fits inside it.') : ' (different currency — see Timeline for live rates).') }) : el('p', { class: 'note warn', text: 'The client has not stated a budget — send the proposal as a range or ask first.' })),
      el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Milestones & payments' }),
        el('table', { class: 'bt' }, el('tbody', null, ms.map(m => { const paid = (cur.paid || {})[m[0]]; const cb = el('input', { type: 'checkbox', 'aria-label': 'Paid: ' + m[0] }); cb.checked = !!paid;
          cb.addEventListener('change', () => { cur.paid = Object.assign(cur.paid || {}, { [m[0]]: cb.checked ? E.ymd(new Date()) : '' }); if (!cb.checked) delete cur.paid[m[0]]; persist(); if (cb.checked) { const body = cur.title + ' · ' + m[0] + ' · ' + money(msAmt(total, m), pr.currency); if (acct) api('alert', { title: 'Payment received', body }).catch(() => notify('Payment received', body)); else notify('Payment received', body); SFX.chord([0, 2, 4]); } render(); });
          return el('tr', { class: paid ? 'paidrow' : '' }, el('td', null, cb), el('th', { text: m[0] }), el('td', { text: Math.round(m[1] * 100) + '%' }), el('td', { text: money(msAmt(total, m), pr.currency) }), el('td', { text: paid ? TX.str('paid') + ' ' + paid : E.ymd(m[2]) }), el('td', null, el('a', { class: 'chip', href: gcal({ title: cur.title + ' — ' + m[0], start: m[2], allDay: true }), target: '_blank', rel: 'noopener', text: '+ Google Calendar' }))); }))),
        (() => { const c = propCalc(); return el('div', { class: 'progress' }, el('div', { class: 'pbar' }, el('i', { style: 'width:' + Math.round(c.received / Math.max(1, c.total) * 100) + '%' })), el('span', { class: 'mono', text: TX.str('received') + ' ' + money(c.received, pr.currency) + ' / ' + money(c.total, pr.currency) })); })(),
        pr.upi && pr.currency === 'INR' ? el('div', { class: 'row' }, qrBox, el('div', { class: 'stack' }, el('span', { class: 'mono dim', text: 'Scan to pay the advance by UPI' }), el('a', { class: 'btn sm', href: upiLink(total * ms[0][1]), text: 'Open UPI link' }))) : el('p', { class: 'dim', text: 'Add your UPI ID (and INR) to get a scan-to-pay QR for the advance.' }),
        docButtons('proposal'),
        el('div', { class: 'row' }, el('button', { class: 'btn ghost', type: 'button', text: 'Copy proposal', onclick: () => copy(doc()) }), el('button', { class: 'btn ghost', type: 'button', text: 'Download calendar (.ics)', onclick: () => download(cur.title + '-milestones.ics', ics(events), 'text/calendar') }), ),
        el('pre', { class: 'msgp', text: doc() }))));
  }
  let qrP = null; function loadQR() { if (window.qrcode) return Promise.resolve(window.qrcode); return qrP = qrP || new Promise((ok, no) => { const sc = el('script', { src: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js' }); sc.onload = () => window.qrcode ? ok(window.qrcode) : no(); sc.onerror = no; document.head.appendChild(sc); }); }

  // ---------------- real world map (Equal Earth projection, Natural Earth land polygons) ----------------
  let mapCont = 'All', land = null, landState = 'loading', zoom = { k: 1, x: 0, y: 0 };
  const EE = (lon, lat) => { const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2; const l = lon * Math.PI / 180, th = Math.asin(M * Math.sin(lat * Math.PI / 180)), t2 = th * th, t6 = t2 * t2 * t2;
    const x = 2 * Math.sqrt(3) * l * Math.cos(th) / (3 * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), y = th * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)); return [500 + x * 182, 250 - y * 182]; };
  function topoRings(topo) { // decode TopoJSON land (delta-encoded, quantized arcs) into lon/lat rings
    const T = topo.transform, arcs = topo.arcs.map(a => { let x = 0, y = 0; return a.map(p => { x += p[0]; y += p[1]; return T ? [x * T.scale[0] + T.translate[0], y * T.scale[1] + T.translate[1]] : p; }); });
    const arc = i => i >= 0 ? arcs[i] : arcs[~i].slice().reverse(); const ring = idx => { const out = []; idx.forEach((i, k) => { const a = arc(i); out.push(...(k ? a.slice(1) : a)); }); return out; };
    const g = topo.objects.land; const geoms = g.type === 'GeometryCollection' ? g.geometries : [g]; const rings = [];
    geoms.forEach(gm => (gm.type === 'Polygon' ? [gm.arcs] : gm.arcs).forEach(poly => poly.forEach(r => rings.push(ring(r))))); return rings;
  }
  async function loadLand() {
    if (land || landState === 'none') return;
    for (const url of ['assets/geo/land-110m.json', 'api/geo/land', 'https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json']) { try { const r = await fetch(url); if (!r.ok) continue; const j = await r.json(); land = topoRings(j); landState = 'ok'; if (tab === 5) render(); return; } catch (e) {} }
    landState = 'none'; if (tab === 5) render();
  }
  function scoreFor(pl, d) {
    const me = offsetMin(myTz, d), them = offsetMin(pl.tz, d); const A = [9 * 60 - me, 19 * 60 - me], B = [9 * 60 - them, 18 * 60 - them];
    let ov = 0; for (const sh of [-1440, 0, 1440]) ov = Math.max(ov, Math.min(A[1], B[1] + sh) - Math.max(A[0], B[0] + sh));
    const lp = localParts(pl.tz, d); const weekend = lp.weekday === 'Sat' || lp.weekday === 'Sun';
    const ymd = lp.year + '-' + lp.month + '-' + lp.day; const hol = (live.hol[pl.cc + lp.year] || { map: {} }).map[ymd];
    let s = Math.round(Math.max(0, ov) / 540 * 100); if (weekend || hol) s = Math.round(s * .25);
    const h = +lp.hour; return { s, ov: Math.max(0, ov) / 60, weekend, hol, open: !weekend && !hol && h >= 9 && h < 18, local: lp.hour + ':' + lp.minute + ' ' + lp.weekday };
  }
  function nightPath(d) {
    const N = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); const dec = 23.44 * Math.sin(2 * Math.PI * (284 + N) / 365) * Math.PI / 180;
    const lonS = -15 * (d.getUTCHours() + d.getUTCMinutes() / 60 - 12); const pts = [];
    for (let lon = -180; lon <= 180; lon += 3) pts.push([lon, Math.atan(-Math.cos((lon - lonS) * Math.PI / 180) / Math.tan(dec)) * 180 / Math.PI]);
    const pole = dec > 0 ? -90 : 90; const a0 = pts[pts.length - 1][1], b0 = pts[0][1];
    for (let k = 1; k <= 30; k++) pts.push([180, a0 + (pole - a0) * k / 30]);
    for (let lon = 174; lon >= -180; lon -= 6) pts.push([lon, pole]);
    for (let k = 1; k <= 30; k++) pts.push([-180, pole + (b0 - pole) * k / 30]);
    return 'M' + pts.map(p => EE(p[0], p[1]).map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
  }
  function meetingSlots(pl) { // next 3 one-hour slots inside both working days (you 9–19, them 9–18, weekdays)
    const out = []; const t0 = new Date(); t0.setMinutes(0, 0, 0);
    for (let h = 1; h < 24 * 8 && out.length < 3; h++) { const d = new Date(+t0 + h * 36e5); const me = localParts(myTz, d), th = localParts(pl.tz, d);
      const ok = (p, a, b) => !['Sat', 'Sun'].includes(p.weekday) && +p.hour >= a && +p.hour < b; if (ok(me, 9, 19) && ok(th, 9, 18)) out.push({ d, me: me.weekday + ' ' + me.hour + ':00', them: th.weekday + ' ' + th.hour + ':00' }); }
    return out;
  }
  function paneMap(p) {
    loadLand();
    const now = new Date(), yest = new Date(now - 864e5); const ps = allPlaces();
    ps.forEach(pl => { if (!live.hol[pl.cc + now.getFullYear()] && online) holidays(pl.cc, now.getFullYear()); });
    const rows = ps.map(pl => Object.assign({ pl }, scoreFor(pl, now), { y: scoreFor(pl, yest).s }));
    const NS = 'http://www.w3.org/2000/svg'; const sv = document.createElementNS(NS, 'svg'); const vb = () => sv.setAttribute('viewBox', (zoom.x) + ' ' + (zoom.y) + ' ' + (1000 / zoom.k) + ' ' + (500 / zoom.k)); vb();
    const add = (tag, a, parent) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); (parent || sv).appendChild(n); return n; };
    const outline = []; for (let lat = -90; lat <= 90; lat += 5) outline.push(EE(-180, lat)); for (let lat = 90; lat >= -90; lat -= 5) outline.push(EE(180, lat));
    add('path', { d: 'M' + outline.map(q => q.join(',')).join('L') + 'Z', fill: '#171511', stroke: '#2e2a24', 'stroke-width': 1 });
    for (let lon = -150; lon <= 150; lon += 30) { const g = []; for (let lat = -90; lat <= 90; lat += 5) g.push(EE(lon, lat)); add('path', { d: 'M' + g.map(q => q.join(',')).join('L'), fill: 'none', stroke: '#221f1a', 'stroke-width': .6 }); }
    for (let lat = -60; lat <= 60; lat += 30) { const g = []; for (let lon = -180; lon <= 180; lon += 5) g.push(EE(lon, lat)); add('path', { d: 'M' + g.map(q => q.join(',')).join('L'), fill: 'none', stroke: '#221f1a', 'stroke-width': .6 }); }
    if (land) add('path', { d: land.map(r => 'M' + r.map(q => EE(q[0], q[1]).map(v => v.toFixed(1)).join(',')).join('L') + 'Z').join(''), fill: '#463f32', stroke: '#c9a227', 'stroke-width': .5, 'fill-rule': 'evenodd' });
    add('path', { d: nightPath(now), fill: '#000', opacity: .38 });
    const mapBox = el('div', { class: 'map' }); const tip = el('div', { class: 'tip hidden' });
    const cp = placeOf(cur.client.place); const me = window.SS_CITIES.find(c => c[5] === myTz) || ['You', 'IN', 'Asia', 28.46, 77.03, myTz];
    const [ax, ay] = EE(me[4], me[3]), [bx, by] = EE(cp.lon, cp.lat); add('path', { d: 'M' + ax + ',' + ay + ' Q' + (ax + bx) / 2 + ',' + (Math.min(ay, by) - 60) + ' ' + bx + ',' + by, fill: 'none', stroke: '#ffe45c', 'stroke-width': 1.2, 'stroke-dasharray': '4 4', class: 'arcline' });
    rows.filter(r => mapCont === 'All' || r.pl.cont === mapCont).forEach(r => {
      const [x, y] = EE(r.pl.lon, r.pl.lat);
      const c = add('circle', { cx: x, cy: y, r: 2.5 + r.s / 25, fill: r.open ? '#3ddc97' : r.s > 30 ? '#ffe45c' : '#fff0a3', opacity: .9, tabindex: 0, stroke: '#0f0e0c', 'stroke-width': .6 });
      if (r.pl.added) add('circle', { cx: x, cy: y, r: 9, fill: 'none', stroke: '#ff9f43', 'stroke-dasharray': '2 2', 'stroke-width': 1 });
      if (r.pl.name === cur.client.place) { add('circle', { cx: x, cy: y, r: 12, fill: 'none', stroke: '#fffbe6', 'stroke-width': 1.2, class: 'pulse' }); }
      const show = () => { tip.classList.remove('hidden'); tip.textContent = r.pl.name + ' · ' + r.local + ' · ' + TX.str('overlap') + ' ' + r.ov.toFixed(1) + 'h · ' + TX.str('score') + ' ' + r.s + (r.weekend ? ' · ' + TX.str('weekend') : '') + (r.hol ? ' · ' + r.hol : ''); const b = mapBox.getBoundingClientRect(), cb = c.getBoundingClientRect(); tip.style.left = (cb.left - b.left + cb.width / 2) + 'px'; tip.style.top = (cb.top - b.top) + 'px'; };
      c.addEventListener('pointerenter', show); c.addEventListener('focus', show); c.addEventListener('pointerleave', () => tip.classList.add('hidden'));
      c.addEventListener('click', () => { cur.client.place = r.pl.name; cur.placeSet = true; persist(); toast(TX.str('Client location set to') + ' ' + r.pl.name, 'ok'); render(); });
    });
    // zoom + pan
    sv.addEventListener('wheel', e => { e.preventDefault(); const b = sv.getBoundingClientRect(); const fx = (e.clientX - b.left) / b.width, fy = (e.clientY - b.top) / b.height; const k2 = Math.max(1, Math.min(8, zoom.k * (e.deltaY < 0 ? 1.25 : .8))); const w1 = 1000 / zoom.k, w2 = 1000 / k2; zoom.x = Math.max(0, Math.min(1000 - w2, zoom.x + fx * (w1 - w2))); zoom.y = Math.max(0, Math.min(500 - w2 / 2, zoom.y + fy * (w1 - w2) / 2)); zoom.k = k2; vb(); }, { passive: false });
    let drag = null; sv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, zoom.x, zoom.y]; }); addEventListener('pointerup', () => drag = null);
    sv.addEventListener('pointermove', e => { if (!drag) return; const b = sv.getBoundingClientRect(); const w = 1000 / zoom.k; zoom.x = Math.max(0, Math.min(1000 - w, drag[2] - (e.clientX - drag[0]) / b.width * w)); zoom.y = Math.max(0, Math.min(500 - w / 2, drag[3] - (e.clientY - drag[1]) / b.height * w / 2)); vb(); });
    mapBox.append(sv, tip, el('div', { class: 'mapzoom', 'data-repeat': '' }, el('button', { class: 'ibtn', type: 'button', 'aria-label': 'Zoom in', text: '+', onclick: () => { zoom.k = Math.min(8, zoom.k * 1.5); vb(); } }), el('button', { class: 'ibtn', type: 'button', 'aria-label': 'Zoom out', text: '−', onclick: () => { zoom = { k: 1, x: 0, y: 0 }; vb(); } })));
    const conts = ['All', 'Asia', 'Europe', 'Africa', 'North America', 'South America', 'Oceania'];
    const chips = el('div', { class: 'chiprow' }, conts.map(c => el('button', { class: 'chip', type: 'button', 'aria-pressed': String(c === mapCont), text: c + (c === 'All' ? '' : ' · ' + ps.filter(x => x.cont === c).length), onclick: () => { mapCont = c; render(); } })));
    const movers = rows.slice().sort((a, b) => (b.s - b.y) - (a.s - a.y) || b.s - a.s).slice(0, 8);
    const best = rows.filter(r => r.open).sort((a, b) => b.s - a.s).slice(0, 6);
    const slots = meetingSlots(cp);
    const search = el('input', { class: 'inp', placeholder: 'Add any place (city name)…', 'aria-label': 'Add a place' });
    const sres = el('div', { class: 'chiprow' });
    search.addEventListener('keydown', async e => { if (e.key !== 'Enter') return; const q = search.value.trim(); if (!q) return; sres.textContent = '…';
      let found = []; if (online) { try { found = (await api('live/geocode?q=' + encodeURIComponent(q))).results; } catch (x) {} }
      if (!found.length) { const tzs = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : []).filter(z => z.toLowerCase().includes(q.toLowerCase().replace(/ /g, '_'))); found = tzs.slice(0, 5).map(z => ({ name: z.split('/').pop().replace(/_/g, ' '), cc: '—', lat: 0, lon: offsetMin(z, now) / 4, tz: z, cont: z.split('/')[0], approx: true })); }
      sres.textContent = ''; if (!found.length) sres.textContent = TX.str('No match.');
      found.forEach(f => sres.appendChild(el('button', { class: 'chip', type: 'button', text: f.name + ' · ' + f.cc + (f.approx ? ' (approx. position)' : ''), onclick: () => { live.places = live.places.filter(x => x.name !== f.name).concat([f]); store.set('places', live.places); if (acct) api('places', f).catch(() => {}); cur.client.place = f.name; persist(); notify('Place added', f.name + ' joined the map and every place picker'); render(); } }))); });
    const ev = s0 => ({ title: 'Clarification call — ' + cur.title, start: s0.d, end: new Date(+s0.d + 18e5), desc: 'Go through the open questions from BriefReady.' });
    p.append(el('div', { class: 'card stack' }, el('div', { class: 'row', style: 'justify-content:space-between' }, el('span', { class: 'kicker', text: 'Client time zones · ' + ps.length + ' places · re-scored ' + now.toDateString() }), chips), mapBox,
      el('p', { class: 'mono dim', text: (landState === 'ok' ? 'Natural Earth land (public domain), Equal Earth projection. ' : landState === 'none' ? 'Coastlines unavailable offline — run python the server once online to download them. ' : 'Loading coastlines… ') + 'Each dot is a city. Green = in working hours right now; the shaded area is night. The call score is how many working hours you share with that city today (lower on their weekends and holidays). Click a dot to set it as the client\'s city; scroll to zoom, drag to move.' }),
      el('div', { class: 'grid3' },
        el('div', null, el('p', { class: 'kicker', text: 'Best times to call ' + cp.name }), slots.length ? el('ul', { class: 'chk' }, slots.map(s0 => el('li', null, el('span', null, el('b', { text: s0.me }), ' ' + TX.str('you') + ' · ' + s0.them + ' ' + TX.str('them') + ' ', el('a', { class: 'chip', href: gcal(ev(s0)), target: '_blank', rel: 'noopener', text: '+ Calendar' }), el('button', { class: 'chip', type: 'button', text: '.ics', onclick: () => download('clarification-call.ics', ics([ev(s0)]), 'text/calendar') }))))) : el('p', { class: 'dim', text: 'No shared working hour in the next week.' })),
        el('div', null, el('p', { class: 'kicker', text: 'Clients you can call right now' }), el('div', { class: 'movers' }, best.length ? best.map(r => el('div', { class: 'card' }, el('b', { text: r.s }), el('div', { text: r.pl.name }), el('small', { class: 'dim', text: r.local + ' · ' + r.ov.toFixed(1) + 'h' }))) : el('p', { class: 'dim', text: 'Nobody is in working hours right now.' }))),
        el('div', null, el('p', { class: 'kicker', text: 'Change since yesterday (call score)' }), el('div', { class: 'movers' }, movers.map(r => el('div', { class: 'card' }, el('b', { text: (r.s - r.y >= 0 ? '+' : '') + (r.s - r.y) }), el('div', { text: r.pl.name }), el('small', { class: 'dim', text: r.s + ' / ' + r.y })))))),
      search, sres));
  }

  // ---------------- double-entry, hash-chained scope ledger ----------------
  async function post(memo, hours, debit, credit) {
    const prev = cur.ledger.length ? cur.ledger[cur.ledger.length - 1].hash : 'GENESIS'; const e = { seq: cur.ledger.length + 1, at: new Date().toISOString(), memo, hours: Math.round(hours * 100) / 100, debit, credit, prev };
    e.hash = await FX.sha256(JSON.stringify([e.seq, e.at, e.memo, e.hours, e.debit, e.credit, e.prev])); cur.ledger.push(e); persist();
  }
  async function verifyChain() { let prev = 'GENESIS'; for (const e of cur.ledger) { const h = await FX.sha256(JSON.stringify([e.seq, e.at, e.memo, e.hours, e.debit, e.credit, prev])); if (e.prev !== prev || h !== e.hash) return { ok: false, at: e.seq }; prev = e.hash; } return { ok: true }; }
  function paneLedger(p) {
    const bal = {}; cur.ledger.forEach(e => { bal[e.debit] = (bal[e.debit] || 0) + e.hours; bal[e.credit] = (bal[e.credit] || 0) - e.hours; });
    const dr = cur.ledger.reduce((a, e) => a + e.hours, 0);
    const tbl = el('table', { class: 'bt ledger' }, el('thead', null, el('tr', null, ['#', 'When', 'Memo', 'Debit', 'Credit', 'Hours', 'Hash'].map(h => el('th', { text: h })))), el('tbody', null, cur.ledger.map(e => el('tr', null, el('td', { text: e.seq }), el('td', { text: new Date(e.at).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) }), el('td', { text: e.memo }), el('td', { text: e.debit }), el('td', { text: e.credit }), el('td', { text: e.hours }), el('td', null, el('code', { text: e.hash.slice(0, 12) + '…' }))))));
    const memo = el('input', { class: 'inp', placeholder: 'Change request, e.g. "Add a blog section"', 'aria-label': 'Change request memo' }); const hrs = el('input', { class: 'inp', type: 'number', min: 0.5, step: 0.5, value: 4, style: 'max-width:110px', 'aria-label': 'Hours' });
    const appr = el('input', { type: 'checkbox', id: 'apprCk' });
    const csv = () => 'seq,at,memo,debit,credit,hours,prev,hash\n' + cur.ledger.map(e => [e.seq, e.at, '"' + e.memo.replace(/"/g, '""').replace(/^[=+\-@]/, "'$&") + '"', e.debit, e.credit, e.hours, e.prev, e.hash].join(',')).join('\n');
    const vres = el('span', { class: 'mono' });
    const creepIn = el('textarea', { placeholder: 'Paste a new message from the client after sign-off, e.g. "Can you also add a blog and login?"', 'aria-label': 'New client message', style: 'min-height:80px' });
    const creepOut = el('div', { class: 'stack' });
    const creepCard = el('div', { class: 'card stack', style: 'margin-bottom:14px' }, el('p', { class: 'kicker', text: 'Is this new request extra work? · paste the client\'s new message' }), creepIn,
      el('button', { class: 'btn', type: 'button', text: 'Check against the signed brief', onclick: () => { creepOut.textContent = ''; if (!creepIn.value.trim()) return; const added = E.scopeCreep(res, creepIn.value);
        if (!added.length) return creepOut.appendChild(el('p', { class: 'note ok', text: 'Nothing new — this message stays inside the agreed scope.' }));
        creepOut.appendChild(el('p', { class: 'note warn', text: added.length + ' item(s) are NOT in the agreed brief. Quote them as change requests:' }));
        added.forEach(a => creepOut.appendChild(el('div', { class: 'row' }, el('span', null, el('b', { text: a.value }), ' ', el('q', { class: 'notranslate', text: '“' + a.quote + '”' }), el('small', { class: 'dim', text: ' · ~' + a.hrs + ' h' })), el('button', { class: 'chip', type: 'button', text: '+ post change request', onclick: async () => { await post('[pending] ' + a.value + ' — from client message', a.hrs, 'Scope:Change requests', 'Client:Pending'); notify('Scope change logged', a.value + ' · ' + a.hrs + ' h'); render(); } })))); } }), creepOut);
    p.appendChild(creepCard);
    p.append(el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Hours log · every change is recorded and locked to the one before it (tamper-proof)' }),
      cur.ledger.length ? el('div', { class: 'tscroll' }, tbl) : el('p', { class: 'dim', text: 'Empty. Signing the brief posts the baseline; change requests post here afterwards.' }),
      el('div', { class: 'grid3' }, [['Scope:Baseline', 'agreed hours at sign-off'], ['Scope:Change requests', 'extra hours requested'], ['Client:Approved hours', 'hours the client approved']].map(([a, l]) => el('div', { class: 'g' }, el('b', { text: Math.abs(bal[a] || 0) + ' h' }), el('span', { text: l })))),
      el('p', { class: 'mono dim', text: 'Every hour is recorded twice (where it went and who approved it), so the totals always match: ' + dr + ' h = ' + dr + ' h ✓' }),
      el('div', { class: 'row' }, memo, hrs, el('label', { for: 'apprCk', class: 'mono' }, appr, ' client approved'), el('button', { class: 'btn', type: 'button', text: 'Post change request', onclick: async () => { if (!memo.value.trim()) return toast('Describe the change first', 'warn'); await post((appr.checked ? '' : '[pending] ') + memo.value.trim(), +hrs.value || 0, 'Scope:Change requests', appr.checked ? 'Client:Approved hours' : 'Client:Pending'); notify('Scope change logged', memo.value.trim() + ' · ' + hrs.value + ' h'); render(); } })),
      el('div', { class: 'row' }, el('button', { class: 'btn ghost', type: 'button', text: 'Check nothing was altered', onclick: async () => { const v = await verifyChain(); vres.textContent = v.ok ? '✓ untouched — all ' + cur.ledger.length + ' entries are original' : '✗ entry ' + v.at + ' was changed after it was recorded'; vres.style.color = v.ok ? 'var(--ok)' : 'var(--bad)'; } }), el('button', { class: 'btn ghost', type: 'button', text: 'Copy CSV', onclick: () => copy(csv()) }), el('button', { class: 'btn ghost', type: 'button', text: 'Download CSV', onclick: () => download(cur.title + '-ledger.csv', csv(), 'text/csv') }), vres), docButtons('ledger')));
  }

  // ---------------- sign-off ----------------
  function canonical() { return JSON.stringify({ title: cur.title, original: cur.original, answers: cur.answers, brief: res.brief.map(f => [f.slot, cur.edits[f.slot] != null ? cur.edits[f.slot] : f.value]), quote: cur.quote || res.effort.p50 }); }
  /* a quick sync check of the approval, so every screen shows "changed since you signed" without pressing Verify */
  function qh(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function signedStale() { if (!cur || !cur.signed || !res) return false; if (!cur.signed.k) { if (!cur.signed.kBusy) { cur.signed.kBusy = 1; const c = canonical(); FX.sha256(c).then(fp => { if (!cur.signed) return; cur.signed.k = fp === cur.signed.fp ? qh(c) : 'old'; delete cur.signed.kBusy; persist(); renderSide(); }).catch(() => {}); } return false; } return cur.signed.k !== qh(canonical()); }
  function paneSign(p) {
    if (!res) return p.appendChild(el('p', { class: 'note', text: 'Analyze a request first.' }));
    const open = resolved().questions.filter(q => q.pri === 1).length, tbc = res.brief.filter(f => !f.confirmed && cur.edits[f.slot] == null).length;
    const who = el('input', { class: 'inp', placeholder: 'Signed by (name)', value: sess.name || '', 'aria-label': 'Signer name' });
    const btn = el('button', { class: 'btn pri hold', type: 'button', text: 'Hold to approve (or press A)', 'aria-label': 'Hold to approve the brief' });
    const fpBox = el('div', { class: 'stack' });
    FX.holdToConfirm(btn, async () => {
      const cn = canonical(); const fp = await FX.sha256(cn); cur.signed = { at: new Date().toISOString(), by: who.value || sess.email, fp, k: qh(cn), clarity: resolved().scores.clarity, openP1: open };
      if (!cur.ledger.some(e => e.debit === 'Scope:Baseline')) { const already = cur.ledger.filter(e => e.debit === 'Scope:Change requests').reduce((a, e) => a + (+e.hours || 0), 0); await post('Baseline scope at sign-off', Math.max(0, (cur.quote || res.effort.p50) - already), 'Scope:Baseline', 'Client:Approved hours'); }   /* changes accepted before signing are already in the log: the baseline is the rest, so nothing is counted twice */
      persist(); SFX.chord([0, 2, 4, 5]); pulse(12); if (!online) notify('Brief signed', cur.title + ' · fingerprint ' + fp.slice(0, 12) + '…');
      if (acct) api('alert', { title: 'Brief signed', body: cur.title + ' signed by ' + cur.signed.by + ' · clarity ' + resolved().scores.clarity + ' · ' + fp.slice(0, 16) }).catch(() => {});
      render();
    }, 1200);
    if (cur.signed) { const s = cur.signed; if (signedStale()) fpBox.append(el('p', { class: 'note bad', role: 'status', text: '⚠ The brief changed after you approved it. Your approval covers the earlier version: hold the button again to approve this one.' })); fpBox.append(el('p', { class: 'note ' + (signedStale() ? 'warn' : 'ok'), text: (signedStale() ? 'Earlier approval: signed by ' : 'Signed by ') + s.by + ' on ' + new Date(s.at).toLocaleString() + ' at clarity ' + s.clarity + (s.openP1 ? ' with ' + s.openP1 + ' must-ask decisions still To be confirmed.' : '.') }), el('p', { class: 'fp', text: 'Fingerprint (SHA-256): ' + s.fp }));
      const vr = el('span', { class: 'mono' }); fpBox.append(el('div', { class: 'row' }, el('button', { class: 'btn ghost', type: 'button', text: 'Verify fingerprint', onclick: async () => { const now = await FX.sha256(canonical()); vr.textContent = now === s.fp ? '✓ unchanged since signing' : '✗ the brief changed after signing — re-sign to agree the new version'; vr.style.color = now === s.fp ? 'var(--ok)' : 'var(--bad)'; } }), el('button', { class: 'btn pri', type: 'button', text: '⬇ Sign-off certificate (PDF)', onclick: () => makeDoc('signoff', 'pdf') }), el('button', { class: 'btn', type: 'button', text: '⬇ Designed HTML', onclick: () => makeDoc('signoff', 'html') }), el('button', { class: 'btn ghost', type: 'button', text: 'Preview', onclick: () => makeDoc('signoff', 'view') }), el('button', { class: 'btn ghost', type: 'button', text: 'Copy sign-off text', onclick: () => copy('Brief "' + cur.title + '" agreed by ' + s.by + ' on ' + s.at + '.\nFingerprint (SHA-256): ' + s.fp + '\nAnything marked "To be confirmed" is not part of the agreed scope.') }), vr)); }
    p.append(el('div', { class: 'grid2' }, el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Sign-off' }),
      el('div', { class: 'gauges' }, gauge(t('cc_clarity'), resolved().scores.clarity), gauge('urgent questions still open', Math.min(100, open * 10), true, '', open), gauge('brief fields still To be confirmed', Math.min(100, tbc * 7), true, '', tbc), gauge('hours quoted', Math.min(100, Math.round((cur.quote || res.effort.p50) / res.effort.p90 * 100)), false, '', (cur.quote || res.effort.p50) + ' h')),
      open ? el('p', { class: 'note warn', text: open + ' priority-1 question(s) are still open. You can sign, but they stay "To be confirmed" in the signed brief and are excluded from agreed scope.' }) : el('p', { class: 'note ok', text: 'All priority-1 decisions are settled.' }),
      who, btn), el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Proof of agreement' }), cur.clientSign ? el('p', { class: 'note ' + (cur.clientSign.stale ? 'warn' : 'ok'), text: (cur.clientSign.stale ? '⚠ Your client signed an earlier version on their link (' : '✍ Your client signed on their link: ') + cur.clientSign.name + ' · ' + new Date(cur.clientSign.at).toLocaleString() + (cur.clientSign.stale ? ') — the brief changed since, so they are asked to sign again.' : '') }) : null, cur.signed ? fpBox : el('p', { class: 'dim', text: 'Your own approval: not given yet. The client signs on their link; you approve here by holding the button for 1.2 s (releasing early cancels, so nothing is approved by accident).' }))));
  }

  // ---------------- lab ----------------
  function paneLab(p) {
    const b = E.benchmark();
    const LN = { en: 'English', hinglish: 'Hinglish', hi: 'Hindi', mr: 'Marathi', ta: 'Tamil', bn: 'Bengali', gu: 'Gujarati', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi' };
    const tbl = el('table', { class: 'bt lab' }, el('thead', null, el('tr', null, ['Test brief', 'Language', 'Clarity', 'Vague found/expected', 'Missing hit/expected', 'Contradictions'].map(h => el('th', { text: h })))), el('tbody', null, b.rows.map(r => el('tr', null, el('td', { class: 'notranslate', text: r.text }), el('td', { text: LN[r.lang] || r.lang }), el('td', { text: r.clarity }), el('td', { text: r.vagueFound + ' / ' + r.vagueExpected }), el('td', { text: r.missingHit + ' / ' + r.missingExpected }), el('td', { text: r.conflictsExpected.length || r.conflictsFound.length ? r.conflictsFound.length + ' / ' + r.conflictsExpected.length : '—' })))));
    const ltbl = el('table', { class: 'bt' }, el('thead', null, el('tr', null, ['Language', 'Test messages', 'Vague words (F1)', 'Missing details caught'].map(h => el('th', { text: h })))), el('tbody', null, Object.entries(b.langs).map(([k, L]) => el('tr', null, el('td', { text: LN[k] || k }), el('td', { text: L.n }), el('td', { text: L.vagueF1 + '%' }), el('td', { text: L.missingRecall + '%' })))));
    const fw = res && res.firewall.length ? el('ul', { class: 'chk' }, res.firewall.map(f => el('li', null, el('span', { text: '[BLOCK] ' + f.slot + ' · "' + f.value + '" — ' + f.why })))) : el('p', { class: 'dim', text: 'No blocked proposals for this brief.' });
    const trap = el('input', { class: 'inp', value: 'Client wants 10 pages', 'aria-label': 'Assumption to inject' });
    p.append(el('div', { class: 'gauges' }, gauge('vague words flagged correctly', b.vaguePrecision, false, '%', null, 'Of the words it flagged as vague, how many really were (precision)'), gauge('vague words caught', b.vagueRecall, false, '%', null, 'Of all vague words in the tests, how many it found (recall)'), gauge('missing decisions caught', b.missingRecall, false, '%', null, 'Of the decisions the tests leave out, how many it flagged as Missing'), gauge('contradictions caught', b.conflictRecall, false, '%', null, b.conflictCases + ' tests check contradictions; false alarms: ' + b.conflictFalseAlarms), gauge('stated details found', b.statedFound, false, '%', null, 'Of the must-know details the client DID write, how many it found (not reported as Missing)'), gauge('milliseconds for all ' + b.n + ' tests', Math.min(100, b.ms), true, '', b.ms + ' ms')),
      el('div', { class: 'card', style: 'margin-top:14px' }, el('p', { class: 'kicker', text: 'Accuracy by language · the same tests, split by the language the client wrote in' }), ltbl, el('p', { class: 'mono dim', text: 'Contradictions: ' + b.conflictRecall + '% caught in ' + b.conflictCases + ' tests, ' + b.conflictFalseAlarms + ' false alarm(s). Round 2 baseline: 22 tests, English + Hinglish only, missing details 89%.' }),
        el('p', { class: 'note', text: 'Honest note: these ' + b.n + ' tests were also used to improve the rules, so the scores above are on familiar messages. The last ' + b.unseen.n + ' were labelled before the engine ever saw them — on that first, unseen run it scored: vague words ' + b.unseen.vagueF1 + '% · missing details ' + b.unseen.missingRecall + '% · stated details found ' + b.unseen.statedFound + '% · contradictions ' + b.unseen.conflicts + ' · false alarms ' + b.unseen.falseAlarms + '. The ' + b.unseen2.n + ' ' + b.unseen2.langs + ' tests were also labelled first; their unseen run: vague words ' + b.unseen2.vagueF1 + '% · missing details ' + b.unseen2.missingRecall + '% · stated details found ' + b.unseen2.statedFound + '% · contradictions ' + b.unseen2.conflicts + '.' })),
      el('div', { class: 'grid2', style: 'margin-top:14px' }, el('div', { class: 'card' }, el('p', { class: 'kicker', text: 'Test results · ' + b.n + ' sample requests with known answers, run live just now' }), tbl),
        el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Blocked guesses (Assumption Firewall)' }), fw, el('p', { class: 'kicker', text: 'Try it: type a detail the client never said' }), el('div', { class: 'row' }, trap, el('button', { class: 'btn', type: 'button', text: 'Inject', onclick: () => { if (!res) return; res = E.mergeProposals(res, [{ slot: 'scope', value: trap.value, status: 'confirmed', quote: trap.value }]); const blocked = res.firewall.length && res.firewall[res.firewall.length - 1].value === trap.value; toast(blocked ? 'Blocked: not in the request' : 'Accepted: quote exists verbatim', blocked ? 'bad' : 'ok'); render(); } })),
          el('p', { class: 'mono dim', text: 'Honest limits: understanding covers English, Hinglish and 9 Indian languages (Hindi, Marathi, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati, Punjabi); the last seven with a smaller vocabulary and fewer test messages (6–8 each). Odia and Urdu are detected and their numbers and ₹ amounts are read, but their words are not understood yet. Scores are transparent rules, not probabilities.' }))), aiVsRules());
  }
  /* Round 3 promise: AI vs rules accuracy, measured in the app on labelled tests (the AI's proposals still go through the firewall) */
  function aiVsRules() {
    const box = el('div', { class: 'card stack', style: 'margin-top:14px' }), out = el('div');
    const P1 = E.SLOTS.filter(x => x.pri === 1).map(x => x.id), fixed = new Date(2026, 11, 1);
    const pick = () => { const by = {}; for (const c of E.CORPUS) { const lg = E.detectLang(c.t).code; (by[lg] = by[lg] || []).push(c); } const out = []; let k = 0; while (out.length < (acct ? 12 : 8) && k < 40) { for (const L of Object.values(by)) { if (L[k] && out.length < (acct ? 12 : 8)) out.push(L[k]); } k++; } return out; };
    const run = async btn => { btn.disabled = true; out.textContent = ''; const st = el('p', { class: 'dim' }); out.appendChild(st); const cs = pick(); const T = { rules: [0, 0, 0, 0], ai: [0, 0, 0, 0], blocked: 0, n: 0, err: 0 };
      for (const [n, c] of cs.entries()) { st.textContent = 'Asking the AI about test ' + (n + 1) + ' of ' + cs.length + '…'; const r = E.analyze(c.t, { now: fixed }); const said = P1.filter(x => !c.missing.includes(x)), miss = c.missing.filter(x => P1.includes(x));
        const sc = found => [said.filter(x => found.has(x)).length, said.length, miss.filter(x => !found.has(x)).length, miss.length];
        const rf = new Set(Object.keys(r.slotStatus).filter(k => r.slotStatus[k] !== 'missing')); sc(rf).forEach((v, i) => { T.rules[i] += v; });
        try { const j = await api('analyze', { text: c.t }); const g = E.gate(c.t, (j.proposals || []).map(i => ({ slot: i.slot, label: i.slot, value: i.value, status: i.status, quote: { text: String(i.quote || '') } }))); const af = new Set(g.accepted.map(i => i.slot)); sc(af).forEach((v, i) => { T.ai[i] += v; }); T.blocked += g.rejected.length; T.n++; }
        catch (e) { T.err++; if (/429|Slow down/.test(e.message)) { await new Promise(z => setTimeout(z, 8000)); } } }
      const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '—'; out.textContent = '';
      if (!T.n) { out.appendChild(el('p', { class: 'note warn', text: 'The AI did not answer (' + T.err + ' error(s)) — try again in a minute.' })); btn.disabled = false; return; }
      out.appendChild(el('table', { class: 'bt' }, el('thead', null, el('tr', null, ['On ' + T.n + ' labelled tests', 'Must-know details the client wrote, found', 'Details the client never gave, left Missing (not invented)'].map(h => el('th', { text: h })))), el('tbody', null, el('tr', null, el('td', { text: 'Rules engine' }), el('td', { text: pc(T.rules[0], T.rules[1]) }), el('td', { text: pc(T.rules[2], T.rules[3]) })), el('tr', null, el('td', { text: 'AI alone (' + (cfg.llm || 'AI') + '), after the firewall' }), el('td', { text: pc(T.ai[0], T.ai[1]) }), el('td', { text: pc(T.ai[2], T.ai[3]) })))));
      out.appendChild(el('p', { class: 'mono dim', text: 'The firewall blocked ' + T.blocked + ' AI claim(s) whose quote was not word for word in the message' + (T.err ? ' · ' + T.err + ' test(s) skipped (AI busy)' : '') + '. This is why the rules decide and the AI only adds a second opinion.' })); btn.disabled = false; };
    box.append(el('p', { class: 'kicker', text: 'Rules vs AI · measured live on the same labelled tests' }), el('p', { class: 'dim', text: cfg.llm && (acct || GUEST) ? 'Sends ' + (acct ? 12 : 8) + ' test messages (a mix of languages) to the AI and scores its answers with the same labels as the rules.' : 'Needs the server online with an AI key (the live site has one).' }), el('div', { class: 'row' }, el('button', { class: 'btn', type: 'button', text: 'Run the comparison', disabled: !(cfg.llm && (acct || GUEST)), onclick: e => run(e.currentTarget) })), out); return box; }

  // ---------------- helpers ----------------
  let gCopied = 0;
  async function copy(s) { gCopied++; try { await navigator.clipboard.writeText(s); toast('Copied', 'ok'); SFX.tone(4, .12); } catch (e) { const ta = el('textarea', { style: 'position:fixed;opacity:0' }); ta.value = s; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copied', 'ok'); } catch (x) { toast('Copy blocked — select and copy manually', 'warn'); } ta.remove(); } }
  function download(name, text, type) { try { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name.replace(/[^\w .-]/g, '_') }); document.body.appendChild(a); a.click(); a.remove(); } catch (e) { toast('Download blocked here — use Copy', 'warn'); } }

  // ---------------- left panel: workspace insights ----------------
  const TEMPLATES = { 'Restaurant website': 'We run a restaurant and need a website with our menu, photo gallery, table booking and Google Maps. Should work on mobile.', 'Clinic booking site': 'Our clinic needs a website where patients can book appointments, see doctors and timings, and get SMS reminders.', 'Online store': 'We want an online store for handmade products with cart, Razorpay payments, order tracking and an admin panel to add products.', 'Portfolio': 'I need a portfolio website to show my design work, an about page and a contact form.', 'Mobile app': 'We need a mobile app for Android and iOS where members can log in, book classes and get notifications.' };
  let sideT = 0;
  function renderSide() { clearTimeout(sideT); sideT = setTimeout(() => { drawSide(); foldSide(); }, 60); }
  // a calm sidebar: "This brief" stays visible, the workspace-wide panels fold into one line until opened
  function foldSide() {
    const box = $('sideInsights'); if (!box) return; const cards = [...box.children].filter(c => c.classList.contains('sidecard') && !/^This brief/.test((c.querySelector('.kicker') || {}).textContent || ''));
    if (!cards.length) return; const openNow = store.get('sideOpen', false);
    const d = el('details', { class: 'sidemore', open: openNow ? true : null }, el('summary', null, el('span', { class: 'kicker', text: 'Workspace insights' }), el('span', { class: 'mono dim', text: cards.length + ' panels' })));
    d.addEventListener('toggle', () => store.set('sideOpen', d.open)); cards.forEach(c => d.appendChild(c)); box.appendChild(d);
  }
  function drawSide() {
    const box = $('sideInsights'); if (!box) return; box.textContent = '';
    const all = briefs.map(b => ({ b, r: b.original && b.original.trim() ? (b === cur && res ? res : E.analyze(b.original + (b.answers ? '\n' + b.answers : ''))) : null })).filter(x => x.r);
    const avg = all.length ? Math.round(all.reduce((a, x) => a + x.r.scores.clarity, 0) / all.length) : 0;
    const openP1 = all.reduce((a, x) => a + x.r.questions.filter(q => q.pri === 1).length, 0);
    box.appendChild(el('div', { class: 'sidecard' }, el('p', { class: 'kicker', text: 'Workspace' }), el('div', { class: 'sgrid' },
      [[briefs.length, 'briefs'], [avg, 'avg clarity'], [briefs.filter(b => b.signed).length, 'signed'], [openP1, 'urgent questions']].map(([n, l]) => el('div', null, el('b', { text: n }), el('span', { text: l }))))));
    // what clients usually forget
    const miss = {}; all.forEach(x => E.SLOTS.forEach(sl => { if (x.r.slotStatus[sl.id] === 'missing') miss[sl.label] = (miss[sl.label] || 0) + 1; }));
    const top = Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (top.length) box.appendChild(el('div', { class: 'sidecard' }, el('p', { class: 'kicker', text: 'Your clients usually forget' }), top.map(([k, v]) => el('div', { class: 'sbar' }, el('span', { text: k }), el('i', { style: 'width:' + Math.round(v / all.length * 100) + '%' }), el('em', { text: Math.round(v / all.length * 100) + '%' })))));
    // deadlines
    const dl = all.filter(x => x.r.timing).map(x => ({ t: x.b.title, d: x.r.timing.date, days: Math.ceil((new Date(x.r.timing.date) - new Date()) / 864e5), b: x.b })).sort((a, b) => a.days - b.days).slice(0, 4);
    box.appendChild(el('div', { class: 'sidecard' }, el('p', { class: 'kicker', text: 'Upcoming deadlines' }), dl.length ? dl.map(d => el('button', { class: 'srow', type: 'button', onclick: () => open(d.b) }, el('span', { text: d.t }), el('b', { class: d.days < 7 ? 'bad' : '', text: d.days < 0 ? TX.str('past') : d.days + 'd' }))) : el('small', { class: 'dim', text: 'No exact deadlines yet.' })));
    if (cur && res) { const pg = progress(), c = propCalc(), handledN = Object.keys(cur.handled || {}).length, ansN = Math.max(Object.keys(cur.answered || {}).length, new Set((cur.portalLog || []).filter(x => x.a && !/^(i don.?t know|not sure)/i.test(x.a)).map(x => x.q)).size);
      box.appendChild(el('div', { class: 'sidecard' }, el('p', { class: 'kicker', text: 'This brief' }),
        el('div', { class: 'srow' }, el('span', { text: TX.str('Delivered') }), el('b', { text: pg.done + '/' + pg.total })), el('div', { class: 'pbar' }, el('i', { style: 'width:' + pg.pct + '%' })),
        el('div', { class: 'srow' }, el('span', { text: TX.str('Paid') }), el('b', { text: money(c.received, c.pr.currency) })), el('div', { class: 'pbar' }, el('i', { style: 'width:' + Math.round(c.received / Math.max(1, c.total) * 100) + '%' })),
        el('div', { class: 'srow' }, el('span', { text: TX.str('Questions answered') }), el('b', { text: ansN })), el('div', { class: 'srow' }, el('span', { text: TX.str('Warnings dealt with') }), el('b', { text: handledN })),
        el('div', { class: 'srow' }, el('span', { text: 'You approved' }), el('b', { class: cur.signed ? (signedStale() ? 'warn' : 'ok') : 'dim', text: cur.signed ? (signedStale() ? '⚠ changed since' : '✓') : '—' })), el('div', { class: 'srow' }, el('span', { text: 'Client signed' }), el('b', { class: cur.clientSign ? (cur.clientSign.stale ? 'warn' : 'ok') : 'dim', text: cur.clientSign ? (cur.clientSign.stale ? '⚠ earlier version' : '✓ ' + (cur.clientSign.name || '')) : cur.portal ? 'not yet' : '—' })))); }
    // contact window for the current client
    if (cur) { const pl = placeOf(cur.client.place), sc = scoreFor(pl, new Date()); box.appendChild(el('div', { class: 'sidecard' }, el('p', { class: 'kicker', text: 'Client\'s local time' }), el('div', { class: 'srow' }, el('span', { text: pl.name + ' · ' + sc.local }), el('b', { class: sc.open ? 'ok' : 'dim', text: sc.open ? TX.str('working hours') : TX.str('outside working hours') })), el('small', { class: 'dim', text: sc.ov.toFixed(1) + ' h ' + TX.str('shared working hours today') }))); }
    // quick actions
    box.appendChild(el('div', { class: 'sidecard' }, el('p', { class: 'kicker', text: 'Quick actions' }),
      el('button', { class: 'srow', type: 'button', onclick: pickFile }, el('span', { text: '⇪ Import PDF / Word / chat / email' })),
      el('button', { class: 'srow', type: 'button', onclick: () => go(2) }, el('span', { text: '↗ Share questions with client' })),
      el('button', { class: 'srow', type: 'button', onclick: () => go(4) }, el('span', { text: '₹ Proposal & UPI invoice' })),
      el('details', null, el('summary', { class: 'srow' }, el('span', { text: '✦ Start from a template' })), Object.keys(TEMPLATES).map(k => el('button', { class: 'chip', type: 'button', text: k, onclick: () => { const b = newBrief(TEMPLATES[k]); b.title = k; briefs.unshift(b); open(b); } })))));
    // activity
    const act = notes.slice(0, 3).map(n => [n.at, n.title]).concat((cur && cur.versions || []).slice(-3).reverse().map(v => [new Date(v.at), v.label + ' · ' + v.clarity + '/100']));
    if (act.length) box.appendChild(el('div', { class: 'sidecard' }, el('p', { class: 'kicker', text: 'Activity' }), act.slice(0, 5).map(a => el('div', { class: 'srow' }, el('span', { text: a[1] }), el('small', { class: 'dim', text: a[0].toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) })))));
  }

  // ---------------- brief list ----------------
  let teamBriefs = [], teamRole = null;
  async function loadTeam() { if (!acct) return; try { const j = await api('team/briefs'); teamBriefs = j.briefs || []; teamRole = j.role; } catch (e) { teamBriefs = []; teamRole = null; } renderList(); }
  function renderList() { renderSide(); const ul = $('briefList'); ul.textContent = ''; const q = $('briefSearch').value.toLowerCase(); let sampleHdr = false; briefs.filter(b => !q || (b.title + b.original).toLowerCase().includes(q)).forEach(b => {
      const items = b === cur && res ? progress() : null;
      if (b.demo && !sampleHdr) { sampleHdr = true; ul.appendChild(el('li', { class: 'bteam mono samplehdr' }, el('span', { text: 'Sample projects · made up to show every feature' + (sess.demo ? '' : ', not your clients') }), sess.demo ? null : el('button', { class: 'link chip', type: 'button', text: 'Remove samples', onclick: () => { const m = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', onclick: e => { if (e.target === m) m.remove(); } }, el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Remove sample projects' }), el('p', { text: 'This deletes the ' + briefs.filter(x => x.demo).length + ' sample projects from your account. Your own briefs stay. You can bring the samples back from the feature checklist (↺ Reset demo projects).' }), el('div', { class: 'row' }, el('button', { class: 'btn ghost', type: 'button', text: 'Cancel', onclick: () => m.remove() }), el('button', { class: 'btn danger', type: 'button', text: 'Remove samples', onclick: async () => { m.remove(); const ds = briefs.filter(x => x.demo); for (const d of ds) { try { await DB.del(d.id); } catch (e) {} } briefs = briefs.filter(x => !x.demo); if (!briefs.length) briefs.push(newBrief('')); if (!cur || cur.demo) open(briefs[0]); else renderList(); toast('Sample projects removed', 'ok'); } })))); document.body.appendChild(m); m.querySelector('.btn.ghost').focus(); } }))); }
      ul.appendChild(el('li', { class: 'bitem' }, el('button', { type: 'button', class: cur && b.id === cur.id ? 'on' : '', onclick: () => { open(b); if (innerWidth <= 760) scrollTo({ top: 0, behavior: 'smooth' }); } }, el('b', { text: b.title }), el('span', { text: new Date(b.updated).toLocaleDateString() + (b.signed ? ' · ' + (cur && b.id === cur.id && signedStale() ? '⚠ changed since signing' : TX.str('signed')) : b.clientSign && !b.clientSign.stale ? ' · ' + TX.str('client signed') : '') + (b.versions && b.versions.length ? ' · ' + b.versions[b.versions.length - 1].clarity + '/100' : '') }, jlCount(b) ? el('span', { class: 'jlc', 'data-id': b.id, title: 'Features done in this brief', text: jlCount(b) }) : null), items && items.total ? el('i', { class: 'minibar', style: '--w:' + items.pct + '%' }) : null),
        el('button', { class: 'del', type: 'button', 'aria-label': 'Delete brief ' + b.title, title: 'Delete brief', text: '🗑', onclick: e => { e.stopPropagation(); delBrief(b); } }))); });
    if (teamBriefs.length) { const q2 = $('briefSearch').value.toLowerCase(); ul.appendChild(el('li', { class: 'bteam mono', text: 'Team briefs · ' + (teamRole || '') }));
      teamBriefs.filter(b => !q2 || (b.title + b.original).toLowerCase().includes(q2)).forEach(b => ul.appendChild(el('li', { class: 'bitem' }, el('button', { type: 'button', class: cur && b.id === cur.id && cur._owner ? 'on' : '', onclick: () => { open(b); if (innerWidth <= 760) scrollTo({ top: 0, behavior: 'smooth' }); } }, el('b', { text: b.title }), el('span', { text: b._ownerName + (b.lastEditBy ? ' · edited by ' + b.lastEditBy : '') + ' · ' + new Date(b.updated).toLocaleDateString() }))))); } }

  function delBrief(b) {
    const m = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', onclick: e => { if (e.target === m) m.remove(); } }, el('div', { class: 'card stack' }, el('p', { class: 'kicker', text: 'Delete brief' }), el('h3', { text: '“' + b.title + '”' }),
      el('p', { text: 'This removes the brief, its answers, change log and sign-off' + (online ? ' from your account' : ' from this browser') + '. It cannot be undone.' + (b.portal ? ' The client\'s link will stop working too.' : '') }),
      el('div', { class: 'row' }, el('button', { class: 'btn ghost', type: 'button', text: 'Cancel', onclick: () => m.remove() }), el('button', { class: 'btn danger', type: 'button', text: 'Delete permanently', onclick: async () => { m.remove(); await DB.del(b.id); briefs = briefs.filter(x => x.id !== b.id); if (!briefs.length) briefs.push(newBrief('')); if (!cur || cur.id === b.id) open(briefs[0]); else renderList(); toast(TX.str('Deleted') + ' “' + b.title + '”', 'ok'); } }))));
    m.addEventListener('keydown', e => { if (e.key === 'Escape') m.remove(); }); document.body.appendChild(m); m.querySelector('.btn.ghost').focus();
  }
  $('briefSearch').addEventListener('input', renderList);
  function open(b) { setTimeout(() => jlDraw && jlDraw(), 0); if (b.portal) setTimeout(() => { if (cur === b && res) persist(); }, 1500);   // brings the client link up to date with this brief
     if (dirty.size) flush(); try { sessionStorage.setItem('br_cur_' + sess.email, b.id); } catch (e) {} if (b._owner) toast('Team brief by ' + b._ownerName + (teamRole === 'viewer' ? ' · view only — your changes are not saved' : ' · changes save to their copy'), teamRole === 'viewer' ? 'warn' : 'ok'); cur = b; res = null; render(); if (cur.original.trim()) analyze({ noAI: true }); renderList(); clientBadge = 0; clientCount.raw = 0; if (cur.portal) { setTimeout(() => pullPortal(true), 800); setTimeout(pollClient, 1200); } }
  /* phone: the brief list opens from the top bar instead of sitting below the whole page */
  $('mBriefs') && $('mBriefs').addEventListener('click', () => { const m = el('div', { class: 'modal mdrawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Your briefs', onclick: e => { if (e.target === m) m.remove(); } }, el('div', { class: 'card stack' }, el('div', { class: 'row', style: 'justify-content:space-between' }, el('p', { class: 'kicker', text: 'Your briefs' }), el('button', { class: 'btn ghost sm', type: 'button', text: 'Close', onclick: () => m.remove() })),
      el('button', { class: 'btn pri', type: 'button', text: '+ New brief', onclick: () => { m.remove(); $('newBrief').click(); scrollTo(0, 0); } }),
      el('ul', { class: 'mlist' }, briefs.map(b => el('li', null, el('button', { class: 'btn ghost' + (b === cur ? ' on' : ''), type: 'button', onclick: () => { m.remove(); open(b); scrollTo(0, 0); } }, el('b', { text: b.title }), el('small', { class: 'dim', text: (b.demo ? 'sample · ' : '') + (b.signed ? 'signed' : b.portal ? 'client link' : b.original.trim() ? 'draft' : 'empty') })))))));
    m.addEventListener('keydown', e => { if (e.key === 'Escape') m.remove(); }); document.body.appendChild(m); m.querySelector('button').focus(); });
  $('newBrief').addEventListener('click', () => { const empty = briefs.find(x => !x.demo && !String(x.original || '').trim() && !x.portal && x.title === 'Untitled brief'); if (empty) { briefs = [empty].concat(briefs.filter(x => x !== empty)); open(empty); tab = 0; render(); toast('Your empty brief is ready — paste the request', 'ok'); setTimeout(() => $('reqIn') && $('reqIn').focus(), 50); return; }   /* one empty brief at a time, never a pile of Untitled ones */
    const b = newBrief(''); briefs.unshift(b); open(b); tab = 0; render(); setTimeout(() => $('reqIn') && $('reqIn').focus(), 50); });

  // ---------------- pipeline board: every brief by stage ----------------
  const COLS = [['draft', 'Draft', 'No request pasted yet'], ['ask', 'Questions to ask', 'Analysed — no client link yet'], ['needs_answers', 'Waiting on client', 'Link sent, answers pending'], ['in_review', 'In review', 'Client is checking the lines'], ['agreed', 'Agreed', 'Every line agreed / signed'], ['in_progress', 'In progress', 'You are building'], ['delivered', 'Delivered', 'Done and handed over']];
  /* portfolio view on the board: each project's deadline and what has been paid of the shared price */
  function portfolioLine(b, j) { const out = []; try { const ed = b.edits && b.edits.deadline; let dl = ed; if (!dl && String(b.original || '').trim()) { const r = E.analyze(b.original + (b.answers ? '\n\nClient answers:\n' + b.answers : '')); const it = r.items.find(i => i.slot === 'deadline' && i.status === 'confirmed'); dl = it && it.value; } if (dl) out.push('📅 ' + String(dl).slice(0, 24)); } catch (e) {}
    if (j && j.pay && j.pay.items && j.pay.items.length) { const tot = j.pay.items.reduce((a, x) => a + x.amount, 0), paid = j.pay.items.filter(x => ((j.payments || {})[x.label] || {}).status === 'confirmed').reduce((a, x) => a + x.amount, 0); out.push(money(paid, j.pay.currency) + ' of ' + money(tot, j.pay.currency) + ' paid'); }
    return out.join(' · '); }
  async function board() {
    if (document.querySelector('.boardm')) return;
    const grid = el('div', { class: 'bcols' }), sum = el('p', { class: 'mono dim bsum', text: 'Loading statuses…' });
    const m = el('div', { class: 'modal boardm', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'All briefs by stage', onclick: e => { if (e.target === m) close(); } },
      el('div', { class: 'card stack bwrap' }, el('div', { class: 'row', style: 'justify-content:space-between;align-items:center' }, el('div', null, el('p', { class: 'kicker', text: 'Pipeline · all briefs' }), el('h3', { text: 'Where every project stands' })), el('button', { class: 'btn ghost sm', type: 'button', text: 'Close', onclick: () => close() })), sum, grid));
    const close = () => { m.remove(); $('boardBtn').focus(); };
    m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); document.body.appendChild(m);
    const live = {}; if (acct) await Promise.all(briefs.filter(b => b.portal).map(async b => { try { live[b.id] = await api('portal/' + b.portal.token + '/status'); } catch (e) {} }));
    const stageOf = b => { const j = live[b.id]; if (j && j.stage) return j.stage; if (b.stage === 'delivered' || b.stage === 'in_progress') return b.stage; if (!String(b.original || '').trim()) return 'draft'; if (b.signed) return 'agreed'; return b.portal ? 'needs_answers' : 'ask'; };
    const on = briefs.filter(b => String(b.original || '').trim() || b.demo || b.portal);   // the empty paste-a-request page is not a project
    const by = {}; COLS.forEach(c => by[c[0]] = []); on.forEach(b => (by[stageOf(b)] || by.ask).push(b));
    const waiting = by.needs_answers.length, claims = Object.values(live).reduce((a, j) => a + Object.values(j.payments || {}).filter(x => x.status === 'claimed').length, 0), pend = Object.values(live).reduce((a, j) => a + (j.changes || []).filter(c => c.status === 'pending').length, 0);
    sum.textContent = on.length + ' brief' + (on.length === 1 ? '' : 's') + ' · ' + waiting + ' waiting on the client · ' + pend + ' change request' + (pend === 1 ? '' : 's') + ' to decide · ' + claims + ' payment' + (claims === 1 ? '' : 's') + ' to confirm';
    const move = async (b, stage) => { try { await api('portal/' + b.portal.token + '/stage', { stage }); toast('Moved “' + b.title + '” to ' + COLS.find(c => c[0] === stage)[1], 'ok'); m.remove(); board(); } catch (x) { toast('Could not move: ' + x.message, 'warn'); } };
    COLS.forEach(([k, name, help]) => {
      const list = el('ul', { class: 'bcards' }, by[k].map(b => { const j = live[b.id], v = b.versions && b.versions.length ? b.versions[b.versions.length - 1].clarity : null;
        const flags = j ? [(j.changes || []).some(c => c.status === 'pending') ? '✎ change asked' : '', Object.values(j.payments || {}).some(x => x.status === 'claimed') ? '₹ payment claimed' : '', j.signed && !j.signed.stale ? '✓ signed' : ''].filter(Boolean) : (b.signed ? ['✓ signed'] : []);
        const moves = b.portal && acct ? (k === 'agreed' ? [['in_progress', 'Start work →']] : k === 'in_progress' ? [['delivered', 'Mark delivered →'], ['', '← Back']] : k === 'delivered' ? [['in_progress', '← Reopen']] : []) : [];
        return el('li', { class: 'bcard' + (cur && b.id === cur.id ? ' on' : '') },
          el('button', { type: 'button', class: 'bopen', onclick: () => { m.remove(); open(b); } }, el('b', { text: b.title }), el('span', { class: 'dim', text: (b.client && b.client.name ? b.client.name + ' · ' : '') + new Date(b.updated).toLocaleDateString() }),
            v != null ? el('span', { class: 'bclar' }, el('i', { style: 'transform:scaleX(' + (v / 100).toFixed(2) + ')' }), el('small', { class: 'mono', text: 'clarity ' + v })) : null,
            portfolioLine(b, j) ? el('span', { class: 'bflags mono', text: portfolioLine(b, j) }) : null,
            flags.length ? el('span', { class: 'bflags mono', text: flags.join(' · ') }) : null),
          moves.length ? el('div', { class: 'bmoves' }, moves.map(([st, lab]) => el('button', { type: 'button', class: 'chip', text: lab, onclick: () => move(b, st) }))) : null); }));
      grid.appendChild(el('section', { class: 'bcol bc-' + k, 'aria-label': name + ', ' + by[k].length }, el('header', null, el('b', { text: name }), el('span', { class: 'bcount mono', text: String(by[k].length) })), el('small', { class: 'dim', text: help }), by[k].length ? list : el('p', { class: 'bempty dim', text: '—' })));
    });
    const f = m.querySelector('.bopen') || m.querySelector('button'); if (f) f.focus();
  }
  $('boardBtn').addEventListener('click', board);

  // ---------------- command palette ----------------
  function palette() {
    if (document.querySelector('.palette')) return;
    const acts = [...TABS.map((x, i) => ['Go to ' + (x[0] ? t(x[0]) : x[1]), String(i + 1), () => go(i)]), ...Object.keys(E.SAMPLES).map(k => ['Load sample: ' + k, '', () => loadSample(k)]),
      ['Copy client questions', '', () => copy(E.questionsMessage(Object.assign({}, res, { questions: selectedQs() }), cur.tone, cur.client.name))], ['New brief', '', () => $('newBrief').click()], ['Open the pipeline board', 'B', () => board()], ['My freelancer profile', '', () => profileModal()], ['Team members & roles', '', () => teamModal()], ['Open the marketplace', '', () => { location.href = 'market.html'; }], ...TPL.map(t => ['Template: ' + t[0] + ' questions', '', () => applyTemplate(t[0])]), ['Delete this brief', '', () => delBrief(cur)], ['Download brief PDF', '', () => makeDoc('brief', 'pdf')], ['Download proposal PDF', '', () => makeDoc('proposal', 'pdf')], ['Download sign-off certificate', '', () => makeDoc('signoff', 'pdf')], ['Open the user guide', '', () => userGuide()], ['Replay the tour', '', () => tour(true)], ['Toggle sound', '', () => sb.click()], ['Ask CLARA', '/', () => volt.toggle(true)],
      ...I.LANGS.map(l => ['Language: ' + l[1], '', () => I.set(l[0])]), ...briefs.map(b => ['Open brief: ' + b.title, '', () => open(b)])];
    const inp = el('input', { placeholder: 'Type a command, or paste a client request to analyse it', 'aria-label': 'Command palette' }); const ul = el('ul', { role: 'listbox' }); let on = 0, shown = [];
    const fz = (q, s) => { q = q.toLowerCase(); s = s.toLowerCase(); let i = 0, sc = 0; for (const c of s) { if (c === q[i]) { i++; sc++; } } return i === q.length ? sc - s.length * .01 : -1; };
    function draw() { const q = inp.value.trim(); ul.textContent = ''; shown = q.length > 40 ? [['Analyse this pasted request (' + q.length + ' chars)', 'enter', () => { const b = newBrief(q); briefs.unshift(b); open(b); }]] : acts.map(a => [a, q ? fz(q, a[0]) : 0]).filter(x => x[1] >= 0).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 12); on = Math.min(on, shown.length - 1); shown.forEach((a, i) => ul.appendChild(el('li', { class: i === on ? 'on' : '', role: 'option', onclick: () => run(i) }, a[0], el('span', { text: a[1] })))); }
    function run(i) { const a = shown[i]; m.remove(); if (a) a[2](); }
    inp.addEventListener('input', () => { on = 0; draw(); }); inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { on = Math.min(shown.length - 1, on + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { on = Math.max(0, on - 1); draw(); e.preventDefault(); } else if (e.key === 'Enter') run(on); else if (e.key === 'Escape') m.remove(); });
    const m = el('div', { class: 'palette', onclick: e => { if (e.target === m) m.remove(); } }, el('div', { class: 'card' }, inp, ul)); document.body.appendChild(m); draw(); inp.focus();
  }
  $('palBtn').addEventListener('click', palette);

  // ---------------- keyboard ----------------
  addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); return; }
    if (e.key === 'Escape') { $('drawer').classList.add('hidden'); document.querySelectorAll('.modal').forEach(m => m.remove()); return; }
    if (typing) return;
    if (/^[1-9]$/.test(e.key)) go(+e.key - 1);
    else if (e.key === '/') { e.preventDefault(); cIn.focus(); }
    else if (e.key === '?') shortcuts();
    else if (e.key === 'b' || e.key === 'B') { if (!document.querySelector('.modal')) board(); }
    else if ((e.key === 'j' || e.key === 'k') && tab === 0) { const its = [...document.querySelectorAll('.it')]; if (!its.length) return; selIdx = Math.max(0, Math.min(its.length - 1, selIdx + (e.key === 'j' ? 1 : -1))); its.forEach((x, i) => x.classList.toggle('sel', i === selIdx)); its[selIdx].focus(); }
    else if (e.key.toLowerCase() === 'a' && tab === 7) { const b = document.querySelector('.hold'); if (b) { b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); const up = () => { b.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' })); removeEventListener('keyup', up); }; addEventListener('keyup', up); } }
  });
  // ---------------- user guide: every tool, what it does and how it works (shared with guide.html and docs/USER-GUIDE.md) ----------------
  function userGuide(start) {
    if (!window.BRGuide) return toast('Guide unavailable', 'warn');
    const body = el('div', { class: 'ugw' }); const close = () => { m.remove(); document.removeEventListener('keydown', esc); }; const esc = e => { if (e.key === 'Escape') close(); };
    const m = el('div', { class: 'modal ug', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'User guide', onclick: e => { if (e.target === m) close(); } },
      el('div', { class: 'card' }, el('div', { class: 'row', style: 'justify-content:space-between' }, el('span', { class: 'kicker', text: '📖 User guide · every tool, how to use it and how it works' }), el('div', { class: 'row' }, el('a', { class: 'btn ghost sm', href: 'guide.html', target: '_blank', rel: 'noopener', text: 'Open as a page ↗' }), el('button', { class: 'ibtn', type: 'button', 'aria-label': 'Close', text: '×', onclick: close }))), body));
    document.body.appendChild(m); document.addEventListener('keydown', esc);
    BRGuide.render(body, { start: start || store.get('ugAt', 'start'), onShow: id => store.set('ugAt', id), onOpen: k => { close();
      if (typeof k === 'number') { if (!cur) return toast('Open or create a brief first', 'warn'); if (k > 2) { moreOpen = true; store.set('moreTools', true); } go(k); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      else if (k === 'clara') volt.toggle(true); else if (k === 'palette') palette(); else if (k === 'bell') $('bellBtn').click(); } });
  }
  function shortcuts() { const m = el('div', { class: 'modal', onclick: e => { if (e.target === m) m.remove(); } }, el('div', { class: 'card' }, el('p', { class: 'kicker', text: 'Keyboard' }), el('table', { class: 'bt' }, el('tbody', null, [['1–9', 'switch tabs'], ['Ctrl/⌘ K', 'command palette (paste a request to analyse it)'], ['/', 'ask CLARA'], ['j / k', 'move through findings'], ['Enter', 'open evidence'], ['A (hold)', 'approve on the Sign-off tab'], ['Esc', 'close'], ['?', 'this list']].map(r => el('tr', null, el('th', { text: r[0] }), el('td', { text: r[1] }))))))); document.body.appendChild(m); }

  // ---------------- first-run tour (new accounts only, once) ----------------
  function tour(force) {
    const key = 'tour_seen_' + sess.email; if (!force && (location.hash === '#guide' || store.get(key, false) || !(sess.isNew || location.hash === '#welcome'))) return;
    let i = 0; const steps = [['Welcome to the command centre', 'tour_1'], ['Three labels, one rule', 'tour_2'], ['Brief → questions → sign-off', 'tour_3'], ['Price it, share it, get paid', 'tour_5'], ['Ask CLARA anytime', 'tour_4']];
    const dots = el('div', { class: 'dots' }); const h = el('h2'); const pTxt = el('p'); const next = el('button', { class: 'btn pri', type: 'button', 'data-i18n': 'tour_next' }); const skip = el('button', { class: 'btn ghost', type: 'button', 'data-i18n': 'tour_skip' });
    const vbig = el('div', { class: 'vbig', 'aria-hidden': 'true' }); vbig.innerHTML = document.querySelector('.volt').innerHTML; const bd = vbig.querySelector('.badge'); if (bd) bd.remove();
    const m = el('div', { class: 'tour', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Getting started' }, el('div', { class: 'card' }, vbig, el('p', { class: 'kicker', text: 'CLARA · quick tour' }), h, pTxt, dots, el('div', { class: 'row' }, skip, next)));
    const end = () => { store.set(key, true); m.remove(); if (location.hash === '#welcome') history.replaceState(null, '', 'console.html'); if (!cur.original) loadSample('vague'); threadMsg(t('robot_hi'), 'bot', 'CLARA'); cIn.focus(); };
    function draw() { h.textContent = steps[i][0]; pTxt.textContent = t(steps[i][1]); dots.textContent = ''; steps.forEach((s, k) => dots.appendChild(el('i', { class: k <= i ? 'on' : '' }))); next.textContent = i === steps.length - 1 ? 'Start' : t('tour_next'); SFX.tone(i + 1, .2); }
    next.addEventListener('click', () => { if (++i >= steps.length) end(); else draw(); }); skip.addEventListener('click', end); m.addEventListener('keydown', e => { if (e.key === 'Escape') end(); });
    document.body.appendChild(m); I.apply(m); draw(); next.focus();
  }


  // ---------------- Guided tour for judges: the core workflow, one real action per step ----------------
  // A spotlight on the next thing to do; each step moves on by itself when you do it (or press "Do it for me").
  // ---------------- feature checklist: the same full list of features for every brief, each brief with its own score ----------------
  // a feature counts for a brief when it has happened in that brief (a contradiction caught, a link made, a signature...) or was opened there
  let jlDraw = null, jlCount = () => '';
  function judgeList() {
    if (!sess || document.querySelector('.jl')) return;
    const vis = e => e && e.offsetParent ? e : null;
    const inPane = (sel, re) => vis([...document.querySelectorAll(sel)].find(e => !re || re.test(e.textContent)));
    const card = re => () => vis([...document.querySelectorAll('#pane .kicker')].find(e => re.test(e.textContent.trim()))?.closest('.card'));
    const first = () => vis(document.querySelector('#pane .card'));
    const KEY = 'judge_list2_' + sess.email;
    let st = store.get(KEY, null) || { seen: {}, open: innerWidth > 760 && !!sess.demo, hidden: !sess.demo };   /* the feature tour is open for the demo account; a real account starts with it tucked into a small ✓ Feature tour button */ st.seen = st.seen || {}; if (innerWidth > 760) st.open = st.open !== false;
    const save = () => store.set(KEY, st);
    const seen = b => st.seen[b.id] || (st.seen[b.id] = {});
    // ex = the demo where this feature can be seen if this brief does not have it
    const SEC = [
      { name: 'The three improvements from Round 2', S: [
        { fixed: true, k: 'i1', tag: 'Improvement 1', t: 'A contradiction caught', d: 'Two different answers to the same thing are shown side by side; nothing is picked silently.', has: (b, r) => !!(r && (r.conflicts || []).length), tab: 0, at: () => inPane('#pane .card.conflicts'), ex: /Sharma/ },
        { k: 'i2', tag: 'Improvement 2', t: 'The client’s own workspace', d: 'A link where the client answers, reviews every line, signs and pays.', has: b => !!b.portal, tab: 9, at: () => inPane('#pane a[target=_blank]', /Open as the client/) || inPane('#pane button', /Create client workspace link/), ex: /Sharma/, how: 'Client tab → “Create client workspace link”.' },
        { fixed: true, k: 'i3', tag: 'Improvement 3', t: 'An Indian-language request understood', d: 'Hindi or 8 more languages; every quote stays in the client’s script.', has: (b, r) => !!(r && r.lang && r.lang.code !== 'en'), tab: 0, at: () => inPane('#pane .card.langnote'), ex: /Sharma/, how: 'Paste a request in Hindi or another Indian language.' }] },
      { name: 'Every feature, first to last', S: [
        { k: 'f1', tag: '1', t: 'Request pasted and analysed', d: 'Any language, any mess — the client’s message read into a brief.', has: (b, r) => !!(r && String(b.original || '').trim()), tab: 0, at: () => inPane('#pane .gauges') || inPane('#pane .samples, #reqIn'), how: 'Paste the client’s message (or press a sample) and press “Analyze request”.' },
        { fixed: true, k: 'f2', tag: '2', t: 'Red flags found', d: 'Terms that cost a freelancer money (“unlimited revisions”), each with a safer wording.', has: b => E.redFlags(b.original || '').length > 0, tab: 0, at: card(/^Red flags/), ex: /Sweet Crumbs/ },
        { fixed: true, k: 'f3', tag: '3', t: 'What the request never mentions', d: 'What this kind of project usually needs — suggestions to ask about, never Confirmed.', has: (b, r) => !!(r && E.hiddenReqs(r, placeOf(b.client.place).cc).length), tab: 0, at: card(/^Usually needed/), ex: /Mehta/ },
        { k: 'f4', tag: '4', t: 'Brief checked or edited line by line', d: 'Every line quotes the client; click one to see why it got its label.', has: b => Object.keys(b.edits || {}).length > 0, view: true, tab: 1, at: first },
        { k: 'f5', tag: '5', t: 'Questions for the client', d: 'Most important first, in the client’s language and your tone.', has: b => !!b.portal, view: true, tab: 2, at: first },
        { k: 'f6', tag: '6', t: 'Client replied: versions v1 → v2', d: 'Each reply is a new version; the clarity score is tracked.', has: b => (b.versions || []).length >= 2, tab: 2, at: () => vis([...document.querySelectorAll('#pane .kicker')].find(e => /^History/.test(e.textContent.trim()))?.parentElement), ex: /Sweet Crumbs/, how: 'Send the client link; their answers become version 2.' },
        { k: 'f7', tag: '7', t: 'AI second opinion', d: 'The AI may only point at the client’s own words; invented quotes or numbers are blocked.', has: b => Object.keys(reviews).some(x => x.startsWith(b.id + ':') && reviews[x] && !reviews[x].loading), tab: 0, at: card(/AI second opinion/), how: 'Analyze tab → “Get a second opinion”.' },
        { k: 'f8', tag: '8', t: 'Timeline and effort', d: 'Hours per part and a realistic date with holidays.', view: true, tab: 3, at: first },
        { k: 'f9', tag: '9', t: 'Proposal and price', d: 'Rate, GST, payment plan; shared with the client only when you choose.', has: b => !!(b.proposal && b.proposal.shared), view: true, tab: 4, at: () => inPane('#pane .sharebox') || first() },
        { k: 'f10', tag: '10', t: 'Client map, time zones and holidays', d: 'Where the client is, their local time and holidays that move a deadline.', view: true, tab: 5, at: first },
        { k: 'f11', tag: '11', t: 'Client signed the brief', d: 'Signed on their link, with the brief fingerprint (SHA-256) and a certificate.', has: b => !!(b.signed || b.clientSign && !b.clientSign.stale), tab: 7, at: () => inPane('#pane button', /Sign-off certificate/) || first(), ex: /Thread/, how: 'The client signs on their link once every line is agreed.' },
        { k: 'f12', tag: '12', t: 'Changes logged after sign-off', d: 'Every later change with who asked, the cost and the time it adds.', has: b => (b.ledger || []).length > 0 || (b.agreedChanges || []).length > 0, tab: 6, at: first, ex: /Thread/, how: 'The client asks for a change on their link, or you add one in the Change log tab.' },
        { k: 'f13', tag: '13', t: 'Payment received', d: 'Paid on the client link by UPI or Razorpay, or confirmed by you.', has: b => Object.values(b.paid || {}).some(Boolean), tab: 9, at: first, ex: /Chai Kona/, how: 'Share the price, then the client pays on their link.' },
        { k: 'f14', tag: '14', t: 'Deliverables ticked', d: 'What must be handed over, ticked one by one.', has: b => Object.values(b.checks || {}).some(Boolean), tab: 1, at: () => inPane('#pane .chk'), ex: /Chai Kona/, how: 'Brief tab → tick deliverables as you hand them over.' },
        { k: 'f15', tag: '15', t: 'Moved along the board', d: 'From Questions to ask to Delivered.', has: b => !!b.stage && !/^(ask|draft)$/.test(b.stage) || !!b.signed || !!b.portal, view: true, board: true, at: () => vis(document.querySelector('.boardm .bcols')), ex: /Chai Kona/ },
        { k: 'f16', tag: '16', t: 'Test lab: the accuracy benchmark', d: '148 messages with known answers; the scores are measured.', view: true, tab: 8, at: first },
        { k: 'f17', tag: '17', t: 'Asked CLARA about this brief', d: 'Type or speak a question (“what is still open?”) at the top of the right-hand column.', view: true, act: () => { const c = $('cIn'); if (c) { c.focus(); return c.closest('.composer') || c; } } },
        { k: 'f18', tag: '18', t: 'Marketplace', d: 'Clients post projects (checked before they go live); an accepted job lands here as a brief.', view: true, act: () => { window.open('market.html', '_blank', 'noopener'); return null; } }] } ];
    const ALL = SEC.flatMap(x => x.S);
    const briefFor = re => re ? briefs.find(b => b.demo && re.test(b.title)) : null;
    const rcache = new Map();
    const resOf = b => { if (b === cur) return res; if (!String(b.original || '').trim()) return null; const key = b.id + ':' + b.original.length + ':' + (b.answers || '').length; if (!rcache.has(key)) { try { rcache.set(key, E.analyze(b.original + (b.answers ? '\n\nClient answers:\n' + b.answers : ''))); } catch (e) { rcache.set(key, null); } } return rcache.get(key); };
    const doneIn = (b, x, r) => { const sn = st.seen[b.id] || {}; if (sn[x.k] === false) return false; if (sn[x.k]) return true; try { return !!(x.has && x.has(b, r)); } catch (e) { return false; } };
    const score = b => { const r = resOf(b); return ALL.filter(x => doneIn(b, x, r)).length; };
    jlCount = b => score(b) + '/' + ALL.length;
    const head = el('button', { class: 'jl-head', type: 'button', 'aria-expanded': 'true' }), body = el('div', { class: 'jl-body' });
    const next = el('button', { class: 'btn pri sm jl-next', type: 'button' });
    const reset = () => {
      if (sess.demo) { if (!confirm('Start again with a fresh demo? Your changes to this demo copy are left behind.')) return; store.set('demo_copy', null); store.set(KEY, null); try { sessionStorage.clear(); } catch (e) {} location.href = 'signin.html?demo=1'; return; }
      if (!confirm('Put the five demo projects back as they were at the start? Your own briefs are not touched.')) return;
      Promise.all(briefs.filter(b => b.demo).map(b => DB.del(b.id).catch(() => {}))).then(() => { ['demos_v3_', 'demos_v4_', 'demos_v5_'].forEach(k => store.set(k + sess.email, false)); store.set(KEY, null); try { sessionStorage.clear(); } catch (e) {} location.reload(); }); };
    const foot = el('div', { class: 'jl-foot' },
      el('button', { class: 'btn ghost sm', type: 'button', text: sess.demo ? '↺ Reset demo' : '↺ Reset demo projects', title: 'Start again with the five demo projects as they were at the start', onclick: reset }),
      el('a', { class: 'btn ghost sm', href: 'guide.html', target: '_blank', rel: 'noopener', text: 'User guide ↗' }),
      el('button', { class: 'btn ghost sm', type: 'button', text: 'Hide', title: 'Hide the checklist (a small button brings it back)', onclick: () => { st.hidden = true; save(); draw(); } }));
    const box = el('aside', { class: 'jl card', 'aria-label': 'Feature checklist' }, head, next, body, foot);
    const pill = el('button', { class: 'jlpill', type: 'button', hidden: true, 'aria-label': 'Show the feature checklist', onclick: () => { st.hidden = false; save(); draw(); } }, el('span', { text: '✓' }), ' Feature tour');
    const spot = t => { if (!t) return; t.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); t.classList.remove('jl-spot'); void t.offsetWidth; t.classList.add('jl-spot'); setTimeout(() => t.classList.remove('jl-spot'), 2600); };
    const mark = (b, k) => { const sn = seen(b); if (!sn[k]) { sn[k] = true; save(); return true; } return false; };
    // Show me: always in THIS brief — open the place where the feature lives and highlight it
    const show = x => {
      document.querySelector('.boardm')?.remove(); if (innerWidth <= 760) st.open = false; const b = cur;
      if (x.act) { const t = x.act(); if (t) spot(t); if (x.k === 'f18') mark(b, 'f18'); draw(); return; }
      if (x.board) { board(); if (x.view) mark(b, x.k); setTimeout(() => { const hd = document.querySelector('.boardm .bwrap .row'); if (hd && !hd.querySelector('.jl-cont')) hd.lastElementChild.before(el('button', { class: 'btn pri sm jl-cont', type: 'button', text: 'Back to the checklist →', onclick: () => { document.querySelector('.boardm')?.remove(); draw(); } })); }, 200); draw(); return; }
      if (x.tab != null && tab !== x.tab) go(x.tab);
      if (x.view && res) mark(b, x.k);
      let tries = 0;
      const keep = (t, n) => setTimeout(() => { if (t.isConnected && t.offsetParent) { if (n) keep(t, n - 1); return; } const t2 = x.at(); if (t2) { spot(t2); if (n) keep(t2, n - 1); } }, 450);
      const look = () => { let t = x.at(); if (!t && tries >= 8) t = first() || vis(document.querySelector('#pane p')); if (t) { spot(t); keep(t, 3); draw(); } else if (++tries < 24) setTimeout(look, 150); else draw(); };
      setTimeout(look, 120); };
    const row = (x, nx, b, r) => { const ok = doneIn(b, x, r), exB = !ok && x.ex && !(x.has && x.has(b, r)) ? briefFor(x.ex) : null;
      return el('li', { class: ok ? 'on' : x === nx ? 'jl-now' : '' },
        el('input', { type: 'checkbox', checked: ok, 'aria-label': 'Mark “' + x.t + '” as done in this brief', onchange: e => { seen(b)[x.k] = e.target.checked ? true : false; save(); draw(); } }),
        el('div', null, el('span', { class: 'mono jl-tag', text: x.tag }), el('b', { text: x.t }), el('p', { text: x.d }),
          !ok && x.how ? el('p', { class: 'mono jl-tip', text: 'How: ' + x.how }) : null,
          exB && exB !== b ? el('p', { class: 'jl-ex' }, el('span', { class: 'dim', text: 'Not in this brief yet · see it in ' }), el('button', { class: 'linkish', type: 'button', text: exB.title.replace(/\s*\(.*\)$/, '') + ' →', onclick: () => { open(exB); setTimeout(() => show(x), 400); } })) : null),
        el('button', { class: 'btn sm' + (ok ? ' ghost' : ' pri'), type: 'button', text: ok ? 'Show' : 'Show me', onclick: () => show(x) })); };
    function draw() {
      const b = cur; if (!b) return; const r = res; autoSeen();
      const n = ALL.filter(x => doneIn(b, x, r)).length, nx = ALL.find(x => !doneIn(b, x, r) && !(x.fixed && r));   // Next skips what this request cannot have (it offers the demo that has it instead)
      box.hidden = !!st.hidden; pill.hidden = !st.hidden; if (!pill.isConnected) document.body.appendChild(pill);
      head.textContent = ''; head.setAttribute('aria-expanded', String(st.open)); box.classList.toggle('shut', !st.open);
      const nm = (b.title || 'Untitled brief').replace(/\s*\(.*\)$/, '');
      head.append(el('span', { class: 'kicker', text: 'Features in this brief · ' + nm }), el('b', { text: n + ' / ' + ALL.length + ' features' + (n === ALL.length ? ' ✓' : '') }), el('i', { class: 'jl-bar', style: '--p:' + (n / ALL.length) }), el('span', { class: 'jl-chev', 'aria-hidden': 'true', text: st.open ? '▾' : '▴' }));
      next.hidden = !nx; if (nx) { next.textContent = 'Next in this brief: ' + nx.t + ' →'; next.onclick = () => show(nx); }
      body.textContent = '';
      SEC.forEach(sec => { const d = sec.S.filter(x => doneIn(b, x, r)).length; body.append(el('p', { class: 'mono jl-sec', text: sec.name + ' · ' + d + '/' + sec.S.length }), el('ol', { class: 'jl-list' }, sec.S.map(x => row(x, nx, b, r)))); });
      // every brief's own score, so they can be compared at a glance
      body.append(el('p', { class: 'mono jl-sec', text: 'Each brief’s score' }), el('ul', { class: 'jl-proj' }, briefs.map(o => el('li', { class: o === b ? 'on' : '' }, el('span', { class: 'jl-pn', text: (o.title || 'Untitled brief').replace(/\s*\(.*\)$/, '') }), el('span', { class: 'mono jl-pc', text: jlCount(o) }), o === b ? el('span', { class: 'mono jl-pc', text: 'open' }) : el('button', { class: 'btn ghost sm', type: 'button', text: 'Open', onclick: () => open(o) })))));
      const now = body.querySelector('.jl-now'); if (now && body.scrollHeight > body.clientHeight && !draw.kept) body.scrollTop = Math.max(0, now.offsetTop - body.offsetTop - 60);
      document.querySelectorAll('#briefList .jlc').forEach(e => { const o = briefs.find(z => z.id === e.dataset.id); if (o) e.textContent = jlCount(o); });
    }
    // opening a tab in a brief counts as having looked at that feature there; the board, CLARA and the marketplace count for the brief that was open
    function autoSeen() { const b = cur; if (!b || !res) return; let ch = false;
      ALL.forEach(x => { if (!x.view || (st.seen[b.id] || {})[x.k]) return;
        if (x.tab != null && x.tab === tab && !x.board) ch = mark(b, x.k) || ch;
        if (x.board && document.querySelector('.boardm .bcols')) ch = mark(b, x.k) || ch; });
      if (store.get('clara_ask_' + sess.email, '') === b.id) { ch = mark(b, 'f17') || ch; }
      const mk = store.get('seen_market_at', 0); if (mk && mk !== st.mk) { st.mk = mk; ch = mark(b, 'f18') || ch; }
      if (ch) save(); }
    head.addEventListener('click', () => { st.open = !st.open; save(); draw(); });
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[target=_blank]'); if (a && /Open as the client/.test(a.textContent) && cur) { mark(cur, 'i2'); setTimeout(draw, 50); } }, true);
    setInterval(() => { if (document.hidden || !cur) return; const before = JSON.stringify(st.seen[cur.id] || {}); autoSeen(); if (JSON.stringify(st.seen[cur.id] || {}) !== before) draw(); }, 1500);
    const th = document.querySelector('.thread'); let col = null;
    const place = () => { const wide = innerWidth > 760 && th; if (wide) { if (!col) { col = el('div', { class: 'rcol' }); th.before(col); col.append(th); } if (box.parentElement !== col) col.append(box); } else if (box.parentElement !== document.body) document.body.appendChild(box); };
    place(); addEventListener('resize', () => { clearTimeout(place.t); place.t = setTimeout(place, 150); });
    jlDraw = draw; window.__jlShow = k => { const x = ALL.find(y => y.k === k); if (!x) return; const exB = x.ex && !(x.has && x.has(cur, res)) ? briefFor(x.ex) : null; if (exB && exB !== cur) { open(exB); setTimeout(() => show(x), 400); } else show(x); }; draw();
    renderList();
  }
  function guide() {
    if (document.querySelector('.gd')) return;
    if (tab !== 0) go(0);
    const hole = el('div', { class: 'gd-hole' }), num = el('span', { class: 'mono gd-n' }), h = el('h3'), p = el('p'), bar = el('div', { class: 'gd-bar' });
    const doIt = el('button', { class: 'btn pri sm', type: 'button' }), skip = el('button', { class: 'btn ghost sm', type: 'button', text: 'Close tour' });
    const card = el('div', { class: 'gd-card', role: 'dialog', 'aria-live': 'polite', 'aria-label': 'Guided tour' }, num, h, p, bar, el('div', { class: 'row' }, doIt, skip));
    const ov = el('div', { class: 'gd' }, hole, card); document.body.appendChild(ov);
    let copied0 = 0, edits0 = 0, i = -1, scrolled = false;
    const q = s => document.querySelector(s), btnText = re => [...document.querySelectorAll('#pane button, main button')].find(b => re.test(b.textContent) && b.offsetParent);
    const S = [
      { t: 'Paste the client’s message', d: 'Paste any WhatsApp, email or call note into this box — exactly as the client wrote it. No form to fill in.', at: () => q('#reqIn'), done: () => (cur.original || '').trim().length > 10, act: 'Paste a sample for me', run: () => { cur.original = E.SAMPLES.vague; cur.title = 'Sample · vague'; cur.answers = ''; res = null; persist(); render(); } },
      { t: 'Press Analyze', d: 'The engine reads the message in about a second (a real paste is analysed automatically). It never invents anything: every label must quote the client’s own words.', at: () => q('#pane .btn.pri[data-i18n="cc_analyze"]'), done: () => !!res && !!q('#pane .grid3'), act: 'Analyze it for me', run: () => analyze() },
      { t: 'Review: three colours, one rule', d: 'Green = the client clearly said it. Amber = said, but vaguely (“ASAP”, “affordable”). Red = never said — you must ask. Click any item to see the exact words it came from.', at: () => q('#pane .grid3'), done: null, act: 'Next →' },
      { t: 'Edit the brief', d: 'This is the draft brief. Click any value and type to change it — unknowns stay “To be confirmed” until the client answers.', enter: () => go(1), at: () => q('#pane table.bt td[contenteditable]'), done: () => Object.keys(cur.edits || {}).length > edits0, act: 'Next →' },
      { t: 'Copy the brief', d: 'One click copies the whole draft — original quoted, confirmed, unclear, missing, checklist and questions — ready to paste into email, Docs or Notion.', at: () => btnText(/copy/i), done: () => gCopied > copied0, act: 'Copy it for me', run: () => { const b = btnText(/copy/i); if (b) b.click(); } },
      { t: 'Send the questions', d: 'The gaps become questions, most important first. Untick any, change the tone, edit the message, then copy it to WhatsApp or email.', enter: () => go(2), at: () => q('#pane .msgp'), done: () => gCopied > copied0, act: 'Copy the message for me', run: () => { const b = q('#pane .btn.pri[data-i18n="cc_copy"]'); if (b) b.click(); } },
      { t: 'That’s the whole workflow ✓', d: 'Paste → review → edit → copy. When the client replies, paste the answer under the questions and the brief updates itself. “More tools ▾” adds timeline, proposal with UPI, map, change log, e-sign and the test lab — try the three finished demo projects in the left list. For every feature explained step by step, open the User Guide (the book button, or guide.html).', at: () => null, done: null, act: 'Finish' }];
    S.forEach(() => bar.appendChild(el('i')));
    function step(k) {
      i = k; if (i >= S.length) return close(); const s = S[i]; scrolled = false; copied0 = gCopied; edits0 = Object.keys(cur.edits || {}).length;
      if (s.enter) s.enter();
      num.textContent = 'Guided tour · step ' + (i + 1) + ' of ' + S.length; h.textContent = s.t; p.textContent = s.d; doIt.textContent = s.act;
      [...bar.children].forEach((b, n) => b.className = n < i ? 'on' : n === i ? 'cur' : '');
      SFX.tone(i + 2, .12); place();
    }
    function place() {
      const s = S[i]; if (!s) return; const t = s.at && s.at();
      if (!t || !t.offsetParent) { hole.style.opacity = 0; card.classList.add('mid'); card.style.left = card.style.top = ''; return; }
      if (!scrolled) { scrolled = true; const r0 = t.getBoundingClientRect(); if (r0.top < 70 || r0.bottom > innerHeight - 40) t.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); }
      const r = t.getBoundingClientRect(), pad = 8; hole.style.opacity = 1;
      Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: Math.min(r.height, innerHeight * .7) + pad * 2 + 'px' });
      card.classList.remove('mid'); const cw = card.offsetWidth, ch = card.offsetHeight;
      let top = r.top + Math.min(r.height, innerHeight * .7) + pad + 14; if (top + ch > innerHeight - 10) top = Math.max(10, r.top - pad - ch - 14);
      card.style.left = Math.max(10, Math.min(innerWidth - cw - 10, r.left)) + 'px'; card.style.top = top + 'px';
    }
    const tick = setInterval(() => { const s = S[i]; if (!s) return; if (s.done && s.done()) { setTimeout(() => { if (S[i] === s) step(i + 1); }, 450); s.done = null; } place(); }, 250);
    addEventListener('resize', place); addEventListener('scroll', place, { passive: true, capture: true });
    doIt.addEventListener('click', () => { const s = S[i]; if (s.run) s.run(); else step(i + 1); });
    function close() { clearInterval(tick); removeEventListener('resize', place); removeEventListener('scroll', place, true); ov.remove(); store.set('guide_seen', true); if (location.hash === '#guide') history.replaceState(null, '', 'console.html'); }
    skip.addEventListener('click', close); ov.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    step(0);
  }
  // ---------------- demo briefs: three filled-in examples that exercise every tool (added once per browser/account) ----------------
  // demo projects: no numbers, listed by how far each one has got on the board (Delivered first); your own briefs stay above them
  const STEP = { delivered: 6, in_progress: 5, agreed: 4, in_review: 3, needs_answers: 2, ask: 1, draft: 0 };
  const stepOf = b => Math.max(b.seedStep || 0, STEP[b.stage] != null && b.stage !== 'ask' ? STEP[b.stage] : b.signed ? 4 : b.portal ? 2 : String(b.original || '').trim() ? 1 : 0);
  function orderDemos() {
    briefs.forEach(b => { if (b.demo && /^Demo \d+ · /.test(b.title)) b.title = b.title.replace(/^Demo \d+ · /, '');
      if (b.demo && b.proposal && b.proposal.shared === undefined) { b.proposal.shared = true; dirty.set(b.id, b); } });   // demo copies made before 'share the price' existed: the demo freelancer did set these prices
    const demos = briefs.filter(b => b.demo).sort((a, b) => stepOf(b) - stepOf(a) || (b.versions || []).length - (a.versions || []).length || String(a.id).localeCompare(String(b.id)));
    briefs = briefs.filter(b => !b.demo).concat(demos);
  }
  async function seedDemos(existing) {
    // five complete sample projects with FIXED ids: added once per account (or per browser for guests), never twice
    const have = new Set((existing || []).map(b => b.id)), key = 'demos_v3_' + sess.email, key4 = 'demos_v4_' + sess.email, key5 = 'demos_v5_' + sess.email;
    const had3 = store.get(key, false), had4 = store.get(key4, false), had5 = store.get(key5, false); if (had3 && had4 && had5) return []; store.set(key, true); store.set(key4, true); store.set(key5, true);   // once per account in this browser: a demo you delete stays deleted
    const keepCur = cur, keepRes = res, out = [], t0 = Date.now(), later = [];   // client links for Sharma Sweets and Chai Kona are staged after the console is already on screen
    // each round of client replies becomes a numbered version with what the client wrote, so v1 vs v2 vs v3 can be compared
    const demoVersions = (d, k) => { cur.answers = ''; res = E.analyze(cur.original); const day = 864e5, start = t0 - day * (6 - k);
      cur.versions = [{ at: start, clarity: res.scores.clarity, changes: [], label: 'first analysis', snap: snap(res), ans: '', said: '' }];
      (d.rounds || (d.answers ? [d.answers] : [])).forEach((r, j) => { const before = res; cur.answers = (cur.answers ? cur.answers + '\n' : '') + r; res = E.analyze(cur.original + '\n\nClient answers:\n' + cur.answers);
        cur.versions.push({ at: start + day * (j + 1) + 3600e3 * (2 + j), clarity: res.scores.clarity, changes: E.diff(before, res).changes, label: 'client reply · round ' + (j + 1), snap: snap(res), ans: cur.answers, said: r }); }); };
    const mk = async (d, k) => {
      const id = 'sample-' + (k + 1);
      if (have.has(id)) { if (!had5 && k < 4) { const old = (existing || []).find(b => b.id === id); if (old && old.demo && !(old.versions || []).some(v => v.snap)) { cur = old; demoVersions(d, k); await DB.save(cur); } } return; }   // older demos get the v1/v2/v3 history
      if (k < 3 ? had3 : k < 4 ? had4 : had5) return;
      cur = Object.assign(newBrief(d.original), { id, title: d.title, client: d.client, tone: d.tone || 'friendly' }); cur.demo = true; cur.seedStep = d.delivered ? 6 : d.sign ? 4 : d.client2 ? 2 : 1; SEEDED.add(cur);
      demoVersions(d, k);
      if (d.title.indexOf('Untitled') < 0 && res.items.find(i => i.slot === 'type' && i.status !== 'missing')) cur.title = d.title;
      cur.edits = d.edits || {}; cur.extraQs = d.extraQs || []; cur.quote = d.quote || res.effort.p50; cur.proposal = d.proposal || null;
      cur.handled = {}; E.redFlags(cur.original).slice(0, d.flagsHandled || 0).forEach(f => cur.handled[f.title] = E.ymd(new Date()));
      cur.checks = {}; res.checklist.filter(c => !c.tbc).slice(0, d.ticks || 0).forEach(c => { cur.checks[c.text] = true; });
      cur.answered = {}; (d.answered || []).forEach(([slot, v]) => { const q = res.questions.find(x => x.slot === slot); if (q) cur.answered[q.q] = v; });
      cur.paid = {}; (d.paid || []).forEach(n => cur.paid[n] = E.ymd(new Date()));
      if (d.sign) { const fp = await FX.sha256(canonical()); cur.signed = { at: new Date(t0 - 864e5).toISOString(), by: d.sign, fp, clarity: res.scores.clarity, openP1: res.questions.filter(q => q.pri === 1).length };
        await post('Baseline scope at sign-off', cur.quote, 'Scope:Baseline', 'Client:Approved hours');
        for (const [m, h, ok] of d.changes || []) await post((ok ? '' : '[pending] ') + m, h, 'Scope:Change requests', ok ? 'Client:Approved hours' : 'Client:Pending'); }
      if (d.qlang) cur.qlang = d.qlang;
      if (d.delivered) { res.checklist.filter(c => !c.tbc).forEach(c => { cur.checks[c.text] = true; }); cur.allDone = t0 - 864e5; cur.deliveredAt = t0 - 864e5; cur.stage = 'delivered'; }
      // a ready-made client workspace link, with the client's side already used: opened, one answer, a line-by-line review and a change request
      if (d.client2 && acct) { const b = cur, qs = res.questions.slice(0, 8).map(q => (d.qlang && q.loc && q.loc[d.qlang]) || q.q), spec = { briefId: b.id, title: clientTitle(), client: b.client.name, questions: qs, lang: d.qlang || 'en', lines: portalLines(), open: portalOpen(), pay: portalPay() };
        later.push(async () => { const pt = (await api('portal', Object.assign({ sample: true }, spec))).token; const P = 'api/portal/' + pt, post2 = (u, x) => fetch(P + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x) });
          await fetch(P); const ans = d.client2.answers.map(([i, a]) => ({ q: qs[i], a })).filter(x => x.q); if (ans.length) await post2('/answers', { answers: ans });
          await post2('/review', { reviews: d.client2.reviews }); for (const c of d.client2.changes) await post2('/change', { text: c }); for (const mm of d.client2.msgs || []) await post2('/msg', { text: mm });
          b.portal = { token: pt, at: t0 }; return b; }); }
      if (d.delivered && acct) { const b = cur, spec = { briefId: b.id, title: clientTitle(), client: b.client.name, questions: [], lang: 'en', lines: portalLines(), open: portalOpen(), pay: portalPay() };
        later.push(async () => { const pt = (await api('portal', Object.assign({ sample: true }, spec))).token; b.portal = { token: pt, at: t0 };
          await api('portal/' + pt + '/stage', { stage: 'delivered' }); for (const it of (spec.pay || { items: [] }).items) await api('portal/' + pt + '/payconfirm', { label: it.label, ok: true }); return b; }); }
      cur.updated = t0 - (k + 1) * 60e3; out.push(cur); SEEDED.add(cur);
    };
    const DEMOS = [
      { title: 'Sweet Crumbs Bakery website', client: { name: 'Priya', place: 'Mumbai' }, tone: 'short', flagsHandled: 1, ticks: 2, extraQs: ['Do you already own a domain name (e.g. sweetcrumbs.in), or should we buy one in your name?'],
        original: 'Hi! Need a modern website for my bakery Sweet Crumbs quickly. Something simple and clean, with online orders maybe, and Instagram links. Budget is affordable. Can you also make it SEO friendly etc? We want unlimited revisions till we like it. — Priya',
        rounds: ['Deadline: 20 January 2027.\nBudget: Rs 35,000.', 'We will provide all photos and the menu text.\nPages: Home, Menu, Order, About and Contact pages.\nTwo rounds of revisions are fine.'], answered: [['deadline', '20 January 2027'], ['budget', 'Rs 35,000']],
        proposal: { rate: 750, currency: 'INR', gst: true, discount: 0, upi: 'sweetcrumbs@okicici', name: 'Table For Two Studio', shared: true } },
      { title: 'Dr. Mehta Clinic booking app', client: { name: 'Dr. Mehta', place: 'Delhi' }, tone: 'friendly', ticks: 1,
        original: 'Namaste! Hamare clinic ke liye ek appointment booking app chahiye, Android aur iPhone dono pe. Patients online appointment book kar sake aur WhatsApp reminder mile. Jaldi chahiye, budget sasta rakhna. Shayad payments bhi. Doctor will approve final design.',
        rounds: ['Android and iPhone dono chahiye. Budget Rs 90,000 hai.', 'Launch by 31 March 2027. Payments: only UPI for now.'],
        edits: { done: 'Patients can book, cancel and get a WhatsApp reminder; Dr. Mehta signs off after a 1-week trial (agreed on call)' }, extraQs: ['Patient data is health data: do you have a privacy policy and consent text for the DPDP Act 2023?'],
        proposal: { rate: 900, currency: 'INR', gst: true, discount: 5, upi: 'drmehtaclinic@okhdfcbank', name: 'Table For Two Studio', shared: true } },
      { title: 'Thread & Wick candle store (signed)', client: { name: 'Emma', place: 'London' }, tone: 'formal', ticks: 3, sign: 'Emma (Thread & Wick)', paid: ['Advance — brief signed'],
        original: 'We want an online store for our handmade candles, about 20 products, with Razorpay and Stripe checkout. Pages: Home, Shop, About and Contact pages. Launch by 15 February 2027. Budget £3,000. We will provide all product photos and descriptions. Two rounds of revisions. Final approval by our founder Emma. It must work on mobile and desktop.',
        proposal: { rate: 40, currency: 'GBP', gst: false, discount: 0, upi: '', name: 'Table For Two Studio', shared: true },
        changes: [['Gift-wrap option at checkout (approved by Emma)', 6, true], ['Add a blog section — from client email', 8, false]] },
      { title: 'Sharma Sweets (Hindi request, two budgets)', client: { name: 'शर्मा जी', place: 'Delhi' }, tone: 'friendly', qlang: 'hi',
        original: 'नमस्ते! हमारी मिठाई की दुकान शर्मा स्वीट्स के लिए वेबसाइट चाहिए, सुंदर और आधुनिक। 5 पेज, ऑनलाइन ऑर्डर और व्हाट्सएप। बजट 40 हज़ार है। फोटो हम देंगे। होली से पहले चाहिए। बाद में सोचा, बजट 30 हज़ार से ज़्यादा नहीं।',
        proposal: { rate: 700, currency: 'INR', gst: true, discount: 0, upi: 'sharmasweets@okaxis', name: 'Table For Two Studio', shared: true },
        client2: { answers: [[5, 'मोबाइल और कंप्यूटर दोनों पर चलनी चाहिए।']], reviews: { type: { v: 'agree' }, features: { v: 'agree' }, scope: { v: 'question', note: 'क्या 5 पेज में मेनू और रेट लिस्ट का पेज भी शामिल है?' } }, changes: ['दिवाली ऑफ़र के लिए होम पेज पर एक बैनर भी जोड़ दें'], msgs: ['नमस्ते! मिठाइयों की फोटो इस हफ्ते भेज देंगे। मेनू की लिस्ट भी साथ में भेजूँ?'] } },
      { title: 'Chai Kona café website (delivered)', client: { name: 'Rahul', place: 'Pune' }, tone: 'friendly', sign: 'Rahul (Chai Kona)', delivered: true, paid: ['Advance — brief signed', 'Design approved', 'Launch & handover'],
        original: 'Hi, we need a website for our café Chai Kona in Pune. Pages: Home, Menu, Gallery and Contact pages. Menu with prices, a Google Maps location and a WhatsApp order button. Budget Rs 28,000. Launch by 15 January 2027. We will provide all photos and the menu. One round of revisions. Final approval by Rahul. It must work on mobile and desktop.',
        rounds: ['Use our brown and cream colours from the logo. Domain chaikona.in is already ours.'],
        proposal: { rate: 700, currency: 'INR', gst: true, discount: 0, upi: 'chaikona@okhdfcbank', name: 'Table For Two Studio', shared: true },
        changes: [['Instagram feed on the Gallery page (approved by Rahul)', 3, true]] }
    ];
    for (let k = DEMOS.length - 1; k >= 0; k--) await mk(DEMOS[k], k);   // listing order is set by orderDemos(): furthest on the board first
    // one write for all five demos (falls back to one-by-one on an older server), then the two client links in the background
    if (acct && out.length) { try { const j = await api('briefs/bulk', { briefs: out }, 'PUT'); out.forEach(b => { if (j && j.revs && j.revs[b.id]) b.rev = j.revs[b.id]; setBase(b); }); } catch (e) { await Promise.all(out.map(b => DB.save(b))); } } else await Promise.all(out.map(b => DB.save(b)));
    out.forEach(b => SEEDED.delete(b));
    if (later.length) (async () => { seedBusy = true; for (const job of later) { try { const b = await job(); SEEDED.add(b); await DB.save(b); SEEDED.delete(b); if (cur === b) render(); } catch (e) { console.warn('demo client link', e); } } seedBusy = false; setTimeout(() => { quietBoot = false; }, 3000); })();
    out.reverse();
    cur = keepCur; res = keepRes; return out;
  }
  $('kbBtn').addEventListener('click', () => { const h = $('keysBar').classList.toggle('hidden'); $('kbBtn').setAttribute('aria-expanded', String(!h)); });
  // ---------------- boot ----------------
  I.onChange(() => render());
  (async () => {
    sys('ok', '✓', 'ready · checks ' + E.SLOTS.length + ' project decisions and ' + E.VAGUE.reduce((a, v) => a + v.terms.length, 0) + ' vague words');
    sys('ok', '✓', 'safety check on: nothing enters the brief without the client\'s exact words');
    // one round trip: config (doubles as the "is the server up" check), the session and the brief list all at once
    const wantAcct = !GUEST && sess.mode === 'server';
    const [c1, me, srvBriefs] = await Promise.all([api('config').catch(() => null), wantAcct ? api('auth/me').then(() => true, e => e) : Promise.resolve(null), wantAcct ? api('briefs').then(j => j.briefs, () => null) : Promise.resolve(null)]);
    online = !!c1 || await ping();
    if (online) { if (c1) cfg = c1; if (me === true) acct = sess.mode === 'server'; else if (me && me.status === 401 && sess.mode === 'server') { store.set('session', null); location.replace('signin.html'); return; } }
    $('liveDot').textContent = online ? '● live' : '● offline'; $('liveDot').classList.toggle('on', online);
    sys(acct ? 'info' : 'na', acct ? 'ℹ' : '–', acct ? 'server online · briefs stored in your account' : GUEST ? 'guest mode · briefs stay in this browser (sign in to sync)' : 'no server · briefs stay in this browser');
    sys(online && cfg.llm ? 'ok' : 'na', online && cfg.llm ? '✓' : '–', online && cfg.llm ? 'AI suggestions on (' + cfg.llm + '), each one checked against the request' : 'AI suggestions off: the rules engine does the review');
    sys(online ? 'ok' : 'na', online ? '✓' : '–', online ? 'live data on: exchange rates · public holidays · city search' : 'live data unavailable offline (built-in India holidays used)');
    sys(cfg.push ? 'ok' : 'na', cfg.push ? '✓' : '–', 'alerts: in-app' + (acct ? ' + live updates' : '') + (cfg.push ? ' + web push' : '') + (cfg.email ? ' + email' : '') + (cfg.webhook ? ' + signed webhook' : ''));
    $('storeNote').textContent = acct ? 'Stored on the server under ' + sess.email : GUEST ? 'Guest mode: briefs are saved in this browser. Sign in to keep them across devices.' : 'Stored in this browser only. Run the server to sync across devices.';
    if (acct) { api('places').then(pl => { live.places = pl.places.concat(live.places.filter(x => !pl.places.some(y => y.name === x.name))); }).catch(() => {});   // not needed to show the console: loads in the background
      // live updates only while the tab is visible: a background tab would otherwise reconnect every ~30 s all week; anything missed arrives on return
      let es = null, lastAt = Date.now() - 60e3; const onMsg = ev => { try { const d = JSON.parse(ev.data); if (d.at) { if (d.at <= lastAt) return; lastAt = d.at; } if (d.title && !d.sample) notify(d.title, d.body, 'ok'); if (d.kind === 'portal' && cur && cur.portal && d.token === cur.portal.token) { pullPortal(true); const sb = document.querySelector('.pstat'); if (sb) portalStatus(sb); } } catch (x) {} };
      const openES = () => { if (es || document.hidden) return; try { es = new EventSource('api/events?token=' + encodeURIComponent(sess.token) + '&since=' + lastAt); es.onmessage = onMsg; } catch (e) { es = null; } };
      const closeES = () => { if (es) { es.close(); es = null; } };
      document.addEventListener('visibilitychange', () => { if (document.hidden) closeES(); else { openES(); pollClient(); } }); openES(); }
    briefs = acct && srvBriefs ? srvBriefs : await DB.list(); briefs.forEach(setBase);
    { const o = acct ? store.get('outbox_' + sess.email, {}) : {}; Object.values(o).forEach(p => { const i = briefs.findIndex(x => x.id === p.id), sv = briefs[i]; if (i < 0) briefs.push(p); else if ((p.updated || 0) >= (sv.updated || 0)) { BASE.set(p, JSON.parse(JSON.stringify(sv))); p.rev = sv.rev; briefs[i] = p; } }); if (Object.keys(o).length) setTimeout(flushOutbox, 1500); }   /* unsynced offline edits win over the older server copy */
    try { const added = await seedDemos(briefs); if (added.length) briefs = added.concat(briefs.filter(b => !added.some(a => a.id === b.id))); } catch (e) { console.warn('demo briefs', e); }
    briefs.sort((x, y) => (y.updated || 0) - (x.updated || 0)); setTimeout(() => { if (!seedBusy) quietBoot = false; }, 6000);
    { // never show the same brief twice: same id, or the same title with the same request (keep the newest, delete the rest)
      const seenK = new Set(), seenId = new Set(), dup = [];
      briefs = briefs.filter(b => { const k = (b.title || '') + '\u0000' + (b.original || '').trim(); const empty = !(b.original || '').trim();
        if (seenId.has(b.id) || (!empty && seenK.has(k))) { dup.push(b); return false; } seenId.add(b.id); if (!empty) seenK.add(k); return true; });
      dup.forEach(b => { if (!briefs.some(x => x.id === b.id)) DB.del(b.id).catch(() => {}); });
      const empties = briefs.filter(b => !(b.original || '').trim() && !b.demo); empties.slice(1).forEach(b => { briefs = briefs.filter(x => x !== b); DB.del(b.id).catch(() => {}); });   // at most one Untitled brief
    }
    // always open a fresh, empty "Untitled brief" first (reuse an empty one if there is one); the demos sit right below it
    let blank = briefs.find(b => !b.original.trim() && !b.demo); if (!blank) { blank = newBrief(''); } briefs = [blank].concat(briefs.filter(b => b !== blank)); blank.updated = Date.now();
    // a fresh tab opens the empty brief; a reload in the same tab returns to the brief you were working on
    let firstInTab = true; try { firstInTab = !sessionStorage.getItem('br_opened_' + sess.email); sessionStorage.setItem('br_opened_' + sess.email, '1'); } catch (e) {}   // per account: switching accounts in one tab starts fresh
    const lastWorked = briefs.find(b => b !== blank && b.original.trim() && b.updated && !b.demo) || null;
    // a request handed over from the landing (#req=...) lands in the empty brief and is analysed straight away
    let handed = ''; try { const m = location.hash.match(/^#req=(.+)$/); if (m) handed = decodeURIComponent(m[1]).slice(0, 4000); } catch (e) {}
    if (handed) { blank.original = handed; history.replaceState(null, '', 'console.html'); }
    // a refresh keeps you where you were: the same brief and the same tab
    let kept = null; if (!firstInTab && !handed) try { const id = sessionStorage.getItem('br_cur_' + sess.email); kept = briefs.find(b => b.id === id) || null; const t = +sessionStorage.getItem('br_tab_' + sess.email); if (kept && t >= 0 && t <= 9) tab = t; } catch (e) {}
    orderDemos(); renderList(); open(kept || (handed || firstInTab || !lastWorked ? blank : lastWorked));
    // the guided tour plays the first time each account opens the command centre in this browser (demo login or your own account)
    const firstVisit = !store.get('guide_seen_' + sess.email, false); if (firstVisit && !handed && location.hash !== '#guide') { store.set('guide_seen_' + sess.email, true); setTimeout(guide, 700); }
    setTimeout(judgeList, 600);
    if (handed) setTimeout(() => analyze(), 120);
    else if (location.hash === '#guide') { try { history.replaceState(null, '', 'console.html'); } catch (e) {} store.set('guide_seen_' + sess.email, true); if (!kept) setTimeout(guide, 500); }   // the tour plays once; a refresh keeps your place instead of restarting it
    $('guideBtn') && $('guideBtn').addEventListener('click', guide);
    $('ugBtn') && $('ugBtn').addEventListener('click', () => userGuide());
    if (location.hash === '#userguide') setTimeout(() => userGuide(), 600);
    if (location.hash === '#profile') { history.replaceState(null, '', 'console.html'); setTimeout(profileModal, 500); }
    { const jt = new URLSearchParams(location.search).get('join'); if (jt) { history.replaceState(null, '', 'console.html'); setTimeout(() => teamModal(jt), 600); } }
    setTimeout(loadTeam, 900);
    if (/[?&]new=1/.test(location.search)) { history.replaceState(null, '', 'console.html'); setTimeout(() => $('newBrief').click(), 300); }   // the installed app's "New brief" shortcut
    if (location.hash === '#welcome' && store.get('tour_seen_' + sess.email, false)) history.replaceState(null, '', 'console.html');
  })();
})();
