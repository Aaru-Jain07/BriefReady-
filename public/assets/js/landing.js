/* BriefReady landing — boot counter tied to real engine work, ad intro, Acts, live engine demo,
 * Assumption Firewall trap, Brief Prism signature element, logo bolt that tracks the cursor, CLARA. */
(function () {
  'use strict';
  const { el, SFX, store, RM } = window.FX; const E = window.SpecEngine; const I = window.I18N; const t = I.t;
  I.init(); I.bindSelect(document.getElementById('langSel'));

  // ---------- boot: count real work ----------
  const steps = [
    ['decision slots', () => E.SLOTS.length], ['vague terms', () => E.VAGUE.reduce((a, v) => a + v.terms.length, 0)], ['hedges', () => E.HEDGES.length],
    ['languages', () => I.LANGS.length], ['benchmark briefs', () => E.CORPUS.length], ['firewall armed', () => 1]
  ];
  const bootn = document.getElementById('bootn'), bar = document.getElementById('bootbar'), blog = document.getElementById('bootlog');
  let k = 0; const done = () => document.body.classList.add('done');
  const tick = () => { if (k >= steps.length) return setTimeout(done, 150); const [name, f] = steps[k]; const n = f(); k++; const pct = Math.round(k / steps.length * 100); bootn.textContent = String(pct).padStart(2, '0'); bar.style.width = pct + '%'; blog.textContent = '[  OK  ] ' + n + ' ' + name; setTimeout(tick, RM ? 0 : 160); };
  tick(); setTimeout(done, 4500); addEventListener('keydown', done, { once: true }); document.getElementById('boot').addEventListener('click', done);

  // ---------- sound toggle (aria-pressed = truth) ----------
  const sb = document.getElementById('soundBtn'); const syncS = () => { const on = FX.soundOn(); sb.setAttribute('aria-pressed', on); sb.textContent = on ? 'Sound on' : 'Sound off'; };
  sb.addEventListener('click', () => { FX.setSound(!FX.soundOn()); syncS(); }); syncS();

  // ---------- ad → hero ----------
  const cap = document.getElementById('heroCaption'); let bench = null;
  window.SSAd.run({
    onShock: () => window.SS3D && window.SS3D.shock(1),
    onBench: b => { bench = b; renderProof(); },
    onCaption: (c, i) => { if (!bench) return; const live = ['Clarity of the sample request: ' + E.analyze(E.SAMPLES.vague).scores.clarity + '/100', bench.vagueRecall + '% vague-term recall on ' + bench.n + ' test briefs', E.VAGUE.reduce((a, v) => a + v.terms.length, 0) + ' vague terms watched', 'Every claim tied to a quote', E.SLOTS.length + ' decision slots checked per brief'][i % 5]; cap.textContent = c + ' · ' + live; },
    onHero: () => { document.body.classList.add('hero-in'); window.SS3D && window.SS3D.flyIn && window.SS3D.flyIn(); FX.initAll(); }
  });

  // ---------- nav scroll-spy, dock, rail ----------
  const acts = [...document.querySelectorAll('.act')]; const dockA = [...document.querySelectorAll('.dock a')]; const navA = [...document.querySelectorAll('.nav nav a')]; const rail = document.getElementById('railFill');
  let ticking = false;
  addEventListener('scroll', () => { if (ticking) return; ticking = true; requestAnimationFrame(() => {
    ticking = false; const y = scrollY + innerHeight * .4; let on = 0; acts.forEach((a, i) => { if (a.offsetTop <= y) on = i; });
    dockA.forEach((a, i) => a.classList.toggle('on', i === on)); navA.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + acts[on].id));
    const max = document.documentElement.scrollHeight - innerHeight; rail.style.height = (max > 0 ? scrollY / max * 100 : 0) + '%';
    window.SS3D && window.SS3D.scroll && window.SS3D.scroll(max > 0 ? scrollY / max : 0);
  }); }, { passive: true });

  // ---------- features ----------
  // the six core features first (what the brief review does), then every extra behind "See all features"
  const F = [
    ['Confirmed · Unclear · Missing', 'Every point is sorted into one of three groups, and each one shows the exact words from the client\'s message.', 0],
    ['Vague words, highlighted', E.VAGUE.reduce((a, v) => a + v.terms.length, 0) + ' fuzzy words are watched, like "modern", "ASAP", "simple" and Hinglish "jaldi" or "sasta", each with a ready question.', 0],
    ['Editable brief', 'Only what the client actually said is filled in. Everything else says "To be confirmed" until they answer. Click any value to edit.', 0],
    ['Deliverables checklist', 'A to-do list built only from confirmed details. Tick items off as you build them.', 0],
    ['Questions for the client', 'The most important questions first, in a friendly, formal or WhatsApp tone. Edit, then copy or send in one click.', 0],
    ['Nothing is invented', 'Every detail must quote the client word for word. AI guesses that do not are blocked and shown to you.', 0],
    ['Clarity score and risks', 'A 0–100 score for how decided the project is, plus scope, timeline and money risk, each explained.', 1],
    ['Client answers loop', 'Paste the client\'s reply and watch Missing turn into Confirmed, with a record of what changed.', 1],
    ['Warnings for you', 'Spots risky terms like unlimited revisions, pay-after-launch or free sample work, with advice.', 1],
    ['Things clients forget', 'Domain, hosting, privacy policy, India\'s DPDP Act consent and payment-gateway checks, suggested as questions, never as facts.', 1],
    ['Deadline check', 'Working days left, weekends, and public holidays in the client\'s country, so you know if the date is realistic.', 1],
    ['How many hours to quote', 'A best-case to safe range of hours that widens with every open decision. Pick more or less and see what it means.', 1],
    ['Proposal, GST and UPI', 'Turn the brief into a priced proposal with 18% GST, three payment stages, calendar dates and a scan-to-pay UPI code.', 1],
    ['Client link', 'Send the client one link. They answer the questions in their language and the brief updates itself.', 1],
    ['Client time zones', 'A world map of 126 cities with the best times to call your client while you are both working.', 1],
    ['Sign-off with proof', 'Hold a button to approve the brief. A fingerprint lets anyone check later that nothing was changed.', 1],
    ['Extra work check', 'After sign-off, paste a new request and see what is outside the agreed brief, with hours, in a tamper-proof log.', 1],
    ['Alerts', 'Live alerts in the app, notifications on your phone, email and secure links to other apps when a brief changes.', 1],
    ['CLARA assistant', 'A robot helper you can type or talk to in 17 languages. It only answers with the app\'s own numbers.', 1],
    ['Tested in front of you', '16 sample requests with known answers run live, showing how accurate the engine is.', 1],
    ['Import chats and emails', 'Drop in a WhatsApp chat export or an email file and the client\'s messages become the request.', 1],
    ['Every word in your language', 'The whole screen switches to any of 17 languages, Urdu right-to-left, while the client\'s own words stay exactly as written.', 1]
  ];
  const fg = document.getElementById('fgrid');
  F.forEach(([h, p, n], i) => fg.appendChild(el('article', { class: 'card' + (n ? ' new more' : '') }, el('span', { class: 'n', text: String(i + 1).padStart(2, '0') + (n ? ' · extra' : ' · core') }), el('h4', { text: h }), el('p', { text: p }))));
  const moreBtn = el('button', { class: 'btn fmore', type: 'button', 'aria-expanded': 'false', text: 'See all ' + F.length + ' features ▾' });
  moreBtn.addEventListener('click', () => { const open = fg.classList.toggle('all'); moreBtn.setAttribute('aria-expanded', String(open)); moreBtn.textContent = open ? 'Show only the core ▴' : 'See all ' + F.length + ' features ▾'; });
  fg.after(moreBtn);

  // ---------- live demo ----------
  const din = document.getElementById('demoIn'), dorig = document.getElementById('demoOrig'), dtri = document.getElementById('demoTri'), dsc = document.getElementById('dScore'), dm = document.getElementById('dMeter');
  const sw = document.getElementById('samples'); let demoRes = null;
  Object.keys(E.SAMPLES).forEach(k => sw.appendChild(el('button', { class: 'chip', type: 'button', text: k, onclick: () => { din.value = E.SAMPLES[k]; runDemo(); } })));
  function highlight(target, r) {
    target.textContent = ''; const marks = [];
    r.vague.forEach(v => marks.push([v.start, v.end, 'v', 'Vague: ' + v.why]));
    r.items.filter(i => i.quote && i.status === 'confirmed').forEach(i => marks.push([i.quote.start, i.quote.end, 'c', 'Confirmed: ' + i.label]));
    r.items.filter(i => i.quote && i.status === 'unclear').forEach(i => marks.push([i.quote.start, i.quote.end, 'u', 'Unclear: ' + i.label]));
    marks.sort((a, b) => a[0] - b[0] || (b[1] - b[0]) - (a[1] - a[0])); let pos = 0; const txt = r.original;
    for (const m of marks) { if (m[0] < pos) continue; if (m[0] > pos) target.appendChild(document.createTextNode(txt.slice(pos, m[0]))); target.appendChild(el('mark', { class: m[2], title: m[3], text: txt.slice(m[0], m[1]) })); pos = m[1]; }
    target.appendChild(document.createTextNode(txt.slice(pos)));
  }
  function runDemo() {
    const r = E.analyze(din.value); demoRes = r; highlight(dorig, r);
    dsc.textContent = r.scores.clarity; dm.style.strokeDashoffset = 314 - 314 * r.scores.clarity / 100; dm.style.stroke = r.scores.clarity > 70 ? 'var(--ok)' : r.scores.clarity > 40 ? 'var(--warn)' : 'var(--bad)';
    dtri.textContent = ''; const show = r.items.filter(i => i.status !== 'confirmed').slice(0, 4).concat(r.items.filter(i => i.status === 'confirmed').slice(0, 3));
    show.forEach((i, n) => { const row = el('div', { class: 'row', style: 'animation-delay:' + n * 50 + 'ms' }, el('span', { class: 'pill ' + i.status, text: t('st_' + i.status) }), el('div', null, el('b', { text: i.label + ': ' }), i.status === 'missing' ? t('tbc') : i.value, i.quote ? el('q', { text: i.quote.text }) : el('q', { text: i.reason }))); dtri.appendChild(row); });
    if (window.SS3D) window.SS3D.shock(.5);
  }
  din.value = E.SAMPLES.vague; let dt = 0; din.addEventListener('input', () => { clearTimeout(dt); dt = setTimeout(runDemo, 180); }); runDemo();

  // ---------- Assumption Firewall trap ----------
  const fwIn = document.getElementById('fwIn'), fwLog = document.getElementById('fwLog');
  async function inject(text, slot) {
    const r = demoRes || E.analyze(din.value);
    const res = E.mergeProposals(r, [{ slot: slot || 'scope', value: text, status: 'confirmed', quote: text }]);
    const blocked = res.firewall.length > 0; const h = (await FX.sha256(r.original + '|' + text + '|' + Date.now())).slice(0, 16);
    fwLog.prepend(el('li', { class: blocked ? 'block' : 'pass' }, (blocked ? '[ BLOCK ] ' : '[  PASS ] ') + (blocked ? res.firewall[0].why : 'Quote found verbatim in the request — accepted as "' + text + '".'), ' ', el('code', { text: '#' + h })));
    if (blocked) { SFX.arc(.3); if (window.SS3D) window.SS3D.shock(1); } else SFX.tone(4, .3);
    while (fwLog.children.length > 6) fwLog.lastChild.remove();
  }
  document.getElementById('fwGo').addEventListener('click', () => inject(fwIn.value.trim() || 'assumed detail'));
  document.getElementById('fwReal').addEventListener('click', () => { const r = demoRes || E.analyze(din.value); const it = r.items.find(i => i.quote); if (it) inject(it.quote.text, it.slot); });

  // ---------- proof (live benchmark) + FAQ ----------
  function renderProof() {
    const p = document.getElementById('proof'); p.textContent = ''; if (!bench) return;
    [[bench.n, 'labelled test briefs run in your browser just now'], [bench.vaguePrecision + '%', 'vague-term precision'], [bench.vagueRecall + '%', 'vague-term recall'], [bench.missingRecall + '%', 'missing-decision recall'], [bench.ms + ' ms', 'to analyse all of them'], [I.LANGS.length, 'interface languages']]
      .forEach(([n, l]) => p.appendChild(el('div', { class: 'card' }, el('b', { text: String(n) }), el('span', { text: l }))));
  }
  const FAQ = [
    ['Does BriefReady invent missing details?', 'No. The engine only fills a brief field when a phrase in the request supports it. Everything else stays "To be confirmed" and becomes a question for the client. The Assumption Firewall rejects any suggestion — rule-based or AI — whose quote is not in the request word for word.'],
    ['Do I need AI keys?', 'No. The core engine is deterministic code that runs in your browser. With a free Gemini or Groq key on the server, CLARA can phrase answers more naturally, but a critic blocks any reply containing a number the engine did not compute.'],
    ['What do the scores mean?', 'The clarity score is a weighted share of the 14 decision slots that are confirmed (unclear counts 40%), minus 2 points per vague term (max 20). It is a transparent rule, not a probability.'],
    ['Where is my data kept?', 'Offline, everything stays in your browser. With the server, briefs are stored in your account on that server only. No request text is sent to an AI unless you turn the gateway on.'],
    ['Which languages work?', 'The interface and CLARA cover 17 languages including Hindi, Bengali, Telugu, Marathi, Tamil, Gujarati, Urdu (right-to-left), Kannada, Odia, Malayalam, Punjabi and Assamese. Voice input follows the language you choose. Vague-term detection covers English plus common Hinglish words.'],
    ['Who built it?', 'Team Table For Two — Aaradhya Jain and Aaditya Kore — for the BriefReady problem statement.']
  ];
  const fl = document.getElementById('faqList'); FAQ.forEach(([q, a]) => fl.appendChild(el('details', null, el('summary', { text: q }), el('p', { text: a }))));

  // ---------- logo bolt tracks the cursor ----------
  const lb = document.getElementById('logoBolt'), lm = document.getElementById('logoMark'); let lx = 0, ly = 0, tx = 0, ty = 0;
  if (!RM) { addEventListener('pointermove', e => { const r = lm.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy) || 1; const s = Math.min(1, d / 320) * 5; tx = dx / d * s; ty = dy / d * s; }, { passive: true });
    (function lp() { lx += (tx - lx) * .2; ly += (ty - ly) * .2; lb.setAttribute('transform', 'translate(' + lx.toFixed(2) + ' ' + ly.toFixed(2) + ')'); requestAnimationFrame(lp); })(); }

  // ---------- SIGNATURE: the Brief Prism ----------
  (function prism() {
    const cv = document.getElementById('prism'), g = cv.getContext('2d'), stat = document.getElementById('prismStat');
    let round = 0, W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), mx = -999, my = -999, words = [], bolts = [], sparks = [], cleared = 0;
    const COL = { confirmed: '#2bff9a', unclear: '#ffc23d', missing: '#ff3d6e', noise: '#a99fd0' };
    function build() {
      round++; const req = E.randomRequest(Date.now() + round * 7919); const r = E.analyze(req); words = []; cv._req = req;
      const rq = document.getElementById('prismReq'); if (rq) rq.textContent = '“' + req.trim() + '”';
      r.items.forEach(i => words.push({ txt: i.status === 'missing' ? i.label + '?' : (i.quote ? i.quote.text : i.value), st: i.status }));
      ['pls!!', 'thx', '???', 'lol', 'ok so', 'urgent!!', 'hmm', 'btw', 'asap?!', '🙏'].sort(() => Math.random() - .5).slice(0, 6).forEach(n => words.push({ txt: n, st: 'noise' }));
      words.forEach((w, k) => { w.a = Math.random() * Math.PI * 2; w.r = .12 + Math.random() * .3; w.sp = (.25 + Math.random() * .5) * (k % 2 ? 1 : -1) * .6; w.x = w.y = 0; w.done = false; w.fly = 0; });
      cleared = 0; upd(); cv._score = r.scores.clarity;
    }
    function resize() { const b = cv.getBoundingClientRect(); W = b.width; H = b.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function upd() { const total = words.filter(w => w.st !== 'noise').length; const n = words.filter(w => w.done && w.st !== 'noise').length; stat.textContent = n + ' of ' + total + ' ' + TX.str('words sorted'); }
    cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; });
    cv.addEventListener('pointerleave', () => { mx = my = -999; });
    cv.addEventListener('click', () => { let best = null, bd = 1e9; words.forEach(w => { if (w.done) return; const d = Math.hypot(w.x - mx, w.y - my); if (d < bd) { bd = d; best = w; } }); if (best) strike(best); });
    function bolt(x0, y0, x1, y1) { const pts = [[x0, y0]]; const n = 8; for (let i = 1; i < n; i++) { const f = i / n; pts.push([x0 + (x1 - x0) * f + (Math.random() - .5) * 26, y0 + (y1 - y0) * f + (Math.random() - .5) * 26]); } pts.push([x1, y1]); bolts.push({ pts, life: 1 }); }
    function strike(w) {
      if (w.done) return; w.done = true; w.fly = 0; w.fx = w.x; w.fy = w.y; bolt(mx > 0 ? mx : W / 2, mx > 0 ? my : 0, w.x, w.y);
      for (let i = 0; i < 14; i++) sparks.push({ x: w.x, y: w.y, vx: (Math.random() - .5) * 5, vy: (Math.random() - .5) * 5, life: 1, c: COL[w.st] });
      if (w.st !== 'noise') { const col = ['confirmed', 'unclear', 'missing'].indexOf(w.st); const same = words.filter(o => o.done && o.st === w.st && o !== w).length; w.tx = W * (col + .5) / 3; w.ty = H * .66 + 22 + same * 17; } else w.gone = true;
      SFX.arc(.12); if (window.SS3D) window.SS3D.shock(.6); upd();
      if (words.filter(x => x.st !== 'noise').every(x => x.done)) setTimeout(() => { cleared = performance.now(); }, 600);
    }
    addEventListener('resize', resize); resize(); build();
    let last = performance.now();
    function loop(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const visible = cv.getBoundingClientRect().bottom > 0 && document.body.classList.contains('hero-in');
      if (visible) {
        g.clearRect(0, 0, W, H); const cx = W / 2, cy = H * .33, R = Math.min(W, H);
        // storm eye
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R * .42); gr.addColorStop(0, '#9b4dff33'); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(0, 0, W, H * .62);
        g.strokeStyle = '#22e5ff22'; for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(cx, cy, R * .1 * k + Math.sin(now / 900 + k) * 4, R * .045 * k, 0, 0, 7); g.stroke(); }
        // columns
        g.strokeStyle = '#3d2d70'; g.beginPath(); g.moveTo(10, H * .62); g.lineTo(W - 10, H * .62); g.stroke();
        ['confirmed', 'unclear', 'missing'].forEach((s, k) => { g.fillStyle = COL[s]; g.font = '600 11px IBM Plex Mono, monospace'; g.textAlign = 'center'; g.fillText(t('st_' + s).toUpperCase(), W * (k + .5) / 3, H * .66); });
        g.textAlign = 'center';
        for (const w of words) {
          if (w.gone && w.fly >= 1) continue;
          if (!w.done) {
            w.a += w.sp * dt * (RM ? 0 : 1); let x = cx + Math.cos(w.a) * w.r * R * 1.25, y = cy + Math.sin(w.a) * w.r * R * .55;
            const d = Math.hypot(x - mx, y - my); if (d < 90 && d > 0) { x += (x - mx) / d * (90 - d) * .4; y += (y - my) / d * (90 - d) * .4; }
            w.x = x; w.y = y; if (d < 34) strike(w);
            g.font = '500 ' + (w.st === 'noise' ? 12 : 14) + 'px Space Grotesk, sans-serif'; g.fillStyle = w.st === 'noise' ? '#6f6699' : '#eee9ff'; const tw = TX.str(w.txt); g.fillText(tw.length > 26 ? tw.slice(0, 25) + '…' : tw, x, y);
          } else {
            w.fly = Math.min(1, w.fly + dt * 1.6); const e = 1 - Math.pow(1 - w.fly, 3);
            if (w.gone) { g.globalAlpha = 1 - w.fly; g.fillStyle = '#6f6699'; g.fillText(w.txt, w.fx, w.fy - e * 30); g.globalAlpha = 1; continue; }
            const x = w.fx + (w.tx - w.fx) * e, y = w.fy + (w.ty - w.fy) * e; g.font = '500 12px Space Grotesk, sans-serif'; g.fillStyle = COL[w.st]; const tw2 = TX.str(w.txt); g.fillText(tw2.length > 22 ? tw2.slice(0, 21) + '…' : tw2, x, y);
          }
        }
        for (const b of bolts) { g.globalAlpha = b.life; g.strokeStyle = '#e6fdff'; g.shadowColor = '#22e5ff'; g.shadowBlur = 14; g.lineWidth = 2; g.beginPath(); b.pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); b.life -= dt * 3; }
        g.shadowBlur = 0; g.globalAlpha = 1; bolts = bolts.filter(b => b.life > 0);
        for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.life -= dt * 2; g.globalAlpha = Math.max(0, s.life); g.fillStyle = s.c; g.fillRect(s.x, s.y, 2, 2); } g.globalAlpha = 1; sparks = sparks.filter(s => s.life > 0);
        if (cleared) { g.fillStyle = '#05030cdd'; g.fillRect(0, H * .2, W, H * .24); g.fillStyle = '#eee9ff'; g.font = '700 22px Space Grotesk'; g.fillText(TX.str('All sorted. Clarity') + ' ' + cv._score + '/100', cx, H * .3); g.font = '12px IBM Plex Mono'; g.fillStyle = '#8ff4ff'; g.fillText(TX.str('A new client request is coming…'), cx, H * .36); if (now - cleared > 5000) { cleared = 0; build(); } }
        if (mx < 0 && !words.some(w => w.done) && !RM) { g.fillStyle = '#a99fd0'; g.font = '11px IBM Plex Mono'; g.fillText(TX.str('Move your cursor here — you are the lightning rod'), cx, H * .58); }
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  })();

  // ---------- CLARA on the landing ----------
  window.CLARA.mount({ getResult: () => demoRes, onSample: () => { din.value = E.SAMPLES.vague; runDemo(); document.getElementById('how').scrollIntoView(); } });
  setTimeout(() => { const n = document.getElementById('threeNote'); if (n && !window.SS3D) n.textContent = '3D view unavailable — everything else works.'; }, 9000);
})();
