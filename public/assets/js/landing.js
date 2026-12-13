/* BriefReady landing — boot counter tied to real engine work, ad intro, Acts, live engine demo,
 * Assumption Firewall trap, the Clarity Lens signature element, logo bolt that tracks the cursor, CLARA. */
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
  const tick = () => { if (k >= steps.length) return setTimeout(done, 150); const [name, f] = steps[k]; const n = f(); k++; const pct = Math.round(k / steps.length * 100); bootn.textContent = String(pct).padStart(2, '0'); bar.style.width = pct + '%'; blog.textContent = '[  OK  ] ' + n + ' ' + name; setTimeout(tick, RM ? 0 : 80); };
  tick(); setTimeout(done, 4500); addEventListener('keydown', done, { once: true }); document.getElementById('boot').addEventListener('click', done);

  // ---------- sound toggle (aria-pressed = truth) ----------
  const sb = document.getElementById('soundBtn'); const syncS = () => { const on = FX.soundOn(); sb.setAttribute('aria-pressed', on); sb.textContent = on ? 'Sound on' : 'Sound off'; };
  sb.addEventListener('click', () => { FX.setSound(!FX.soundOn()); syncS(); }); syncS();

  // ---------- ad → hero ----------
  const cap = document.getElementById('heroCaption'); let bench = null;
  window.SSAd.run({
    onShock: () => window.SS3D && window.SS3D.shock(1),
    onBench: b => { bench = b; renderProof(); renderStats(); },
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
    ['Vague words, highlighted', E.VAGUE.reduce((a, v) => a + v.terms.length, 0) + ' fuzzy words are watched in 11 languages, like "modern", "ASAP", Hinglish "jaldi", Hindi "सस्ता" or Tamil "சீக்கிரம்", each with a ready question.', 0],
    ['Editable brief', 'Only what the client actually said is filled in. Everything else says "To be confirmed" until they answer. Click any value to edit.', 0],
    ['Deliverables checklist', 'A to-do list built only from confirmed details. Tick items off as you build them.', 0],
    ['Questions for the client', 'The most important questions first, in a friendly, formal or WhatsApp tone. Edit, then copy or send in one click.', 0],
    ['Every Confirmed line quotes the client', 'A detail is filled in only with the client\'s own words beside it, so you can check it at a glance. AI guesses without a quote are blocked and shown to you. Doubts, conditions and "no" stay To be confirmed.', 0],
    ['Catches contradictions', 'Two budgets, two deadlines, two page counts? Both quotes appear side by side and the question goes first — nothing is silently picked. A later answer updates the value and keeps the old one as history.', 2],
    ['Understands 9 Indian languages', 'Requests in Hindi, Marathi, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati and Punjabi are read like English: dates, ₹ हज़ार / ஆயிரம் / ಸಾವಿರ / ਹਜ਼ਾਰ amounts, pages and features. Questions go back in the client\'s own language.', 2],
    ['A workspace for the client', 'One link where the client answers (typing, voice or files), checks every line, asks for changes, signs with a fingerprint, pays by UPI and chats with you.', 2],
    ['Clarity score and risks', 'A 0–100 score for how decided the project is, plus scope, timeline and money risk, each explained.', 1],
    ['Client answers loop', 'Paste the client\'s reply and watch Missing turn into Confirmed, with a record of what changed.', 1],
    ['Warnings for you', 'Spots risky terms like unlimited revisions, pay-after-launch or free sample work, with advice.', 1],
    ['Things clients forget', 'Domain, hosting, privacy policy, India\'s DPDP Act consent and payment-gateway checks, suggested as questions, never as facts.', 1],
    ['Deadline check', 'Working days left, weekends, and public holidays in the client\'s country, so you know if the date is realistic.', 1],
    ['How many hours to quote', 'A best-case to safe range of hours that widens with every open decision. Pick more or less and see what it means.', 1],
    ['Proposal, GST and UPI', 'Turn the brief into a priced proposal with 18% GST, three payment stages, calendar dates and a scan-to-pay UPI code.', 1],

    ['Client time zones', 'A world map of 126 cities with the best times to call your client while you are both working.', 1],
    ['Sign-off with proof', 'Hold a button to approve the brief. A fingerprint lets anyone check later that nothing was changed.', 1],
    ['Extra work check', 'After sign-off, paste a new request and see what is outside the agreed brief, with hours, in a tamper-proof log.', 1],
    ['Alerts', 'Live alerts in the app, notifications on your phone, email and secure links to other apps when a brief changes.', 1],
    ['CLARA assistant', 'A robot helper you can type or talk to in 17 languages. It only answers with the app\'s own numbers.', 1],
    ['Tested in front of you', E.CORPUS.length + ' hand-labelled requests in 11 languages run live, showing how accurate the engine is — including its first unseen score.', 1],
    ['Import chats and emails', 'Drop in a WhatsApp chat export or an email file and the client\'s messages become the request.', 1],
    ['Every word in your language', 'The whole screen switches to any of 17 languages, Urdu right-to-left, while the client\'s own words stay exactly as written.', 1]
  ];
  const fg = document.getElementById('fgrid');
  F.forEach(([h, p, n], i) => fg.appendChild(el('article', { class: 'card fcard' + (n === 1 ? ' new more' : n === 2 ? ' r3' : '') }, el('span', { class: 'n', text: String(i + 1).padStart(2, '0') + (n === 1 ? ' · extra' : n === 2 ? ' · new in round 3' : ' · core') }), el('h4', { text: h }), el('p', { text: p }))));
  // spotlight that follows the pointer + a gentle 3D tilt (transform only)
  if (matchMedia('(hover:hover)').matches && !RM) fg.addEventListener('pointermove', e => { const c = e.target.closest('.fcard'); if (!c) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%'); c.style.transform = 'perspective(800px) rotateX(' + ((.5 - y) * 6).toFixed(2) + 'deg) rotateY(' + ((x - .5) * 8).toFixed(2) + 'deg) translateY(-3px)'; }, { passive: true });
  fg.addEventListener('pointerout', e => { const c = e.target.closest('.fcard'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
  const fio = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); fio.unobserve(en.target); } }), { threshold: .15 }); [...fg.children].forEach((c, i) => { c.style.setProperty('--d', (i % 6) * 0.05 + 's'); fio.observe(c); });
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
  // hero stats: real benchmark numbers, counted up once when visible
  document.documentElement.classList.add('js');
  function renderStats() {
    const h = document.getElementById('hStats'); if (!h || !bench) return; h.textContent = '';
    const S = [[bench.n, '', 'test requests'], [Object.keys(bench.langs).length, '', 'languages read'], [bench.missingRecall, '%', 'gaps caught'], [bench.unseen ? bench.unseen.statedFound : bench.statedFound, '%', 'stated details found (unseen tests)']];
    const bs = S.map(([v, u, l]) => { const b = el('b', { text: RM ? v + u : '0' + u }); b._v = v; b._u = u; h.appendChild(el('div', null, b, el('span', { text: l }))); return b; });
    if (RM) return;
    new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); const t0 = performance.now();
      (function step(t) { const f = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - f, 3); bs.forEach(b => { b.textContent = Math.round(b._v * e) + b._u; }); if (f < 1) requestAnimationFrame(step); })(t0);
    }).observe(h);
  }
  function renderProof() {
    const p = document.getElementById('proof'); p.textContent = ''; if (!bench) return;
    [[bench.n, 'labelled test requests run in your browser just now'], [Object.keys(bench.langs).filter(k => k !== 'hinglish').length, 'languages understood (plus Hinglish)'], [bench.missingRecall + '%', 'missing details caught'], [bench.statedFound + '%', 'stated details found'], [bench.conflictRecall + '%', 'contradictions caught · ' + bench.conflictFalseAlarms + ' false alarms'], [bench.unseen.missingRecall + '%', 'missing details on ' + bench.unseen.n + ' unseen requests'], [bench.ms + ' ms', 'to analyse all of them'], [I.LANGS.length, 'interface languages']]
      .forEach(([n, l]) => p.appendChild(el('div', { class: 'card' }, el('b', { text: String(n) }), el('span', { text: l }))));
  }
  const FAQ = [
    ['Does BriefReady invent missing details?', 'No. The engine only fills a brief field when a phrase in the request supports it. Everything else stays "To be confirmed" and becomes a question for the client. The Assumption Firewall rejects any suggestion — rule-based or AI — whose quote is not in the request word for word.'],
    ['Is the AI allowed to make things up?', 'No. The core engine is deterministic code that runs in your browser and works with no AI at all. On the live site Groq (with Gemini as backup) adds a second opinion and phrases CLARA\'s answers — but the server keeps an AI note only if its quote is word for word in the request and every number in it was written by the client. Anything else is shown as blocked.'],
    ['What do the scores mean?', 'The clarity score is a weighted share of the 14 decision slots that are confirmed (unclear counts 40%), minus 2 points per vague term (max 20). It is a transparent rule, not a probability.'],
    ['Where is my data kept?', 'As a guest, everything stays in your browser. Signed in, briefs are stored in your account on our server. When AI is switched on (it is on the live site), the request text is sent to the AI provider only to get suggestions and the second opinion; it is not used to build a profile of you. You can export or delete your account from the account menu.'],
    ['Which languages work?', 'Client requests are understood in English, Hinglish, Hindi, Marathi, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati and Punjabi — and the questions go back in that language. Odia and Urdu are detected and their numbers and ₹ amounts read. The interface and CLARA cover 17 languages, Urdu right-to-left.'],
    ['What does my client see?', 'One private link, no account needed: the questions (answer by typing, voice or files), every brief line to agree with or question, change requests with an instant hours estimate, a sign-off with a fingerprint, UPI payments, and a chat with you. Your private labels and risk notes are never shown.'],
    ['Do I need to sign up to try it?', 'No. "1-click demo" opens your own private copy of a demo workspace with five finished projects — a vague request, a Hinglish one, a signed one, a Hindi one with two budgets and one already delivered. Or continue as a guest and paste your own request; sign up only to keep briefs across devices.'],
    ['What happens when the client answers in several rounds?', 'Every round becomes a numbered version — v1, v2, v3 — with the clarity score of each. Pick any two to compare: only the decisions that changed are listed, old value struck through, new value highlighted, with the client\'s own words that changed it. Questions still open after round 1 can go out as round 2 on the same link.'],
    ['How do I get paid?', 'Each payment milestone on the client\'s page can be paid online through Razorpay (card, UPI, netbanking — test mode on this demo, so no real money moves), by scanning a UPI QR code with the amount filled in, or by UPI or bank transfer with a reference you confirm. A Razorpay payment is marked paid only after the server checks the signature and asks Razorpay itself.'],
    ['What if the client changes their mind after signing?', 'Paste their new message on Change log: BriefReady says whether it is inside the signed scope or extra work, estimates the extra hours, and records it in a tamper-proof hours log as approved or pending. Changes the client asks for on their own page arrive with an hours estimate and wait for you to accept or decline. The signed brief keeps its fingerprint, so anyone can check nothing was edited afterwards.'],
    ['Can the client reply by voice?', 'Yes. On their page, under any question, the client can record a voice note. It is written out in their language and placed in the answer box, so they only check it and press Send; you see the transcript next to the audio.'],
    ['What is the marketplace?', 'Clients post a project and BriefReady checks it before it goes live — clarity score, vague words highlighted, what is missing and the questions to ask. Freelancers apply with a proposal and their questions; the accepted one lands in the freelancer\'s command centre as a brief. Clients can also find a freelancer by skill or city, with each person\'s real BriefReady record.'],
    ['Can my team use it together?', 'Yes. Create a team from the account menu and invite people as editors or viewers. Team briefs appear in everyone\'s sidebar, viewers cannot change them, and an activity log shows who did what.'],
    ['Does it work on a phone or offline?', 'Yes. Every page works on a phone, and BriefReady can be installed like an app from the browser menu. The rules engine runs in the browser, so checking a request works offline; client links, payments and AI need the internet.'],
    ['How do you know it works?', 'A built-in benchmark of 148 real-style client messages in 11 languages runs live on the System status page — it measures vague words caught, missing details caught and contradictions caught, with zero false alarms on contradictions. 40 automated checks cover the server, the client link, payments, teams and the marketplace.'],
    ['Is it free?', 'Using the demo and the app is free. Your clients never need an account. Online payments go through Razorpay\'s normal fees once real (live) keys are used.'],
    ['Who built it?', 'Team Table For Two — Aaradhya Jain and Aaditya Kore — for the BriefReady problem statement.']
  ];
  const fl = document.getElementById('faqList'); FAQ.forEach(([q, a]) => fl.appendChild(el('details', null, el('summary', { text: q }), el('p', { text: a }))));

  // ---------- logo bolt tracks the cursor ----------
  const lb = document.getElementById('logoBolt'), lm = document.getElementById('logoMark'); let lx = 0, ly = 0, tx = 0, ty = 0;
  if (!RM) { addEventListener('pointermove', e => { const r = lm.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy) || 1; const s = Math.min(1, d / 320) * 5; tx = dx / d * s; ty = dy / d * s; }, { passive: true });
    (function lp() { lx += (tx - lx) * .2; ly += (ty - ly) * .2; lb.setAttribute('transform', 'translate(' + lx.toFixed(2) + ' ' + ly.toFixed(2) + ')'); requestAnimationFrame(lp); })(); }

  // ---------- the word storm (hero): sweep the cursor through the swirl, every word drops into its column ----------
  (function prism() {
    const cv = document.getElementById('prism'), g = cv.getContext('2d'), stat = document.getElementById('prismStat');
    let round = 0, W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), mx = -999, my = -999, words = [], bolts = [], sparks = [], cleared = 0;
    const COL = { confirmed: '#3ddc97', unclear: '#ff9f43', missing: '#ff5a5f', noise: '#bdb5a6' };
    function build() {
      round++; const req = E.randomRequest(Date.now() + round * 7919); const r = E.analyze(req); words = []; cv._req = req;
      const rq = document.getElementById('prismReq'); if (rq) rq.textContent = '“' + req.trim() + '”';
      r.items.forEach(i => words.push({ txt: i.status === 'missing' ? i.label + '?' : (i.quote ? i.quote.text : i.value), st: i.status }));
      ['pls!!', 'thx', '???', 'lol', 'ok so', 'urgent!!', 'hmm', 'btw', 'asap?!', '🙏'].sort(() => Math.random() - .5).slice(0, 6).forEach(n => words.push({ txt: n, st: 'noise' }));
      words.forEach((w, k) => { w.a = Math.random() * Math.PI * 2; w.r = .12 + Math.random() * .3; w.sp = (.25 + Math.random() * .5) * (k % 2 ? 1 : -1) * .6; w.x = w.y = 0; w.done = false; w.fly = 0; });
      cleared = 0; upd(); cv._score = r.scores.clarity;
    }
    function resize() { const b = cv.getBoundingClientRect(); W = b.width; H = b.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function upd() { const total = words.filter(w => w.st !== 'noise').length; const n = words.filter(w => w.done && w.st !== 'noise').length; stat.textContent = n + ' / ' + total + ' ' + TX.str('sorted'); }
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
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R * .42); gr.addColorStop(0, '#e8dcc233'); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(0, 0, W, H * .62);
        g.strokeStyle = '#ffe45c22'; for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(cx, cy, R * .1 * k + Math.sin(now / 900 + k) * 4, R * .045 * k, 0, 0, 7); g.stroke(); }
        // columns
        g.strokeStyle = '#423c33'; g.beginPath(); g.moveTo(10, H * .62); g.lineTo(W - 10, H * .62); g.stroke();
        ['confirmed', 'unclear', 'missing'].forEach((s, k) => { g.fillStyle = COL[s]; g.font = '600 11px IBM Plex Mono, monospace'; g.textAlign = 'center'; g.fillText(t('st_' + s).toUpperCase(), W * (k + .5) / 3, H * .66); });
        g.textAlign = 'center';
        // orbiting words: place, then nudge overlapping labels apart and keep them inside the panel, so every word stays readable
        const live = words.filter(w => !w.done);
        live.forEach(w => { w.a += w.sp * dt * (RM ? 0 : 1); let x = cx + Math.cos(w.a) * w.r * R * 1.25, y = cy + Math.sin(w.a) * w.r * R * .55;
          const d = Math.hypot(x - mx, y - my); if (d < 90 && d > 0) { x += (x - mx) / d * (90 - d) * .4; y += (y - my) / d * (90 - d) * .4; }
          g.font = '500 ' + (w.st === 'noise' ? 12 : 14) + 'px Space Grotesk, sans-serif'; const tw = TX.str(w.txt); w.lab = tw.length > 26 ? tw.slice(0, 25) + '…' : tw; w.tw = g.measureText(w.lab).width;
          w.px = x; w.py = y; w.md = d; });
        const yTop = 16, yBot = H * .6 - 8;
        for (let it = 0; it < 10; it++) { for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const a = live[i], b = live[j];
            const ox = (a.tw + b.tw) / 2 + 12 - Math.abs(a.px - b.px), oy = 21 - Math.abs(a.py - b.py);
            if (ox > 0 && oy > 0) { const s2 = (a.py <= b.py ? -1 : 1) * oy / 2; a.py += s2; b.py -= s2;
              // when the panel has no more height to give, slide the pair sideways instead
              if (Math.min(a.py, b.py) < yTop || Math.max(a.py, b.py) > yBot) { const sx = (a.px <= b.px ? -1 : 1) * Math.min(ox, 40) / 2; a.px += sx; b.px -= sx; } } }
          live.forEach(w => { w.py = Math.max(yTop, Math.min(yBot, w.py)); }); }
        live.forEach(w => { const x = Math.max(w.tw / 2 + 8, Math.min(W - w.tw / 2 - 8, w.px)), y = Math.max(16, Math.min(H * .6 - 8, w.py));
          w.ox = w.ox == null ? x : w.ox + (x - w.ox) * Math.min(1, dt * 10); w.oy = w.oy == null ? y : w.oy + (y - w.oy) * Math.min(1, dt * 10);
          w.x = w.ox; w.y = w.oy; if (w.md < 34) strike(w); });
        for (const w of words) {
          if (w.gone && w.fly >= 1) continue;
          if (!w.done) {
            g.font = '500 ' + (w.st === 'noise' ? 12 : 14) + 'px Space Grotesk, sans-serif'; g.fillStyle = w.st === 'noise' ? '#948c7e' : '#f4efe6'; g.fillText(w.lab, w.x, w.y);
          } else {
            w.fly = Math.min(1, w.fly + dt * 1.6); const e = 1 - Math.pow(1 - w.fly, 3);
            if (w.gone) { g.globalAlpha = 1 - w.fly; g.fillStyle = '#948c7e'; g.fillText(w.txt, w.fx, w.fy - e * 30); g.globalAlpha = 1; continue; }
            const x = w.fx + (w.tx - w.fx) * e, y = w.fy + (w.ty - w.fy) * e; g.font = '500 12px Space Grotesk, sans-serif'; g.fillStyle = COL[w.st]; const tw2 = TX.str(w.txt); g.fillText(tw2.length > 22 ? tw2.slice(0, 21) + '…' : tw2, x, y);
          }
        }
        for (const b of bolts) { g.globalAlpha = b.life; g.strokeStyle = '#fffbe6'; g.shadowColor = '#ffe45c'; g.shadowBlur = 14; g.lineWidth = 2; g.beginPath(); b.pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); b.life -= dt * 3; }
        g.shadowBlur = 0; g.globalAlpha = 1; bolts = bolts.filter(b => b.life > 0);
        for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.life -= dt * 2; g.globalAlpha = Math.max(0, s.life); g.fillStyle = s.c; g.fillRect(s.x, s.y, 2, 2); } g.globalAlpha = 1; sparks = sparks.filter(s => s.life > 0);
        if (cleared) { g.fillStyle = '#0f0e0cdd'; g.fillRect(0, H * .2, W, H * .24); g.fillStyle = '#f4efe6'; g.font = '700 22px Space Grotesk'; g.fillText(TX.str('All sorted. Clarity') + ' ' + cv._score + '/100', cx, H * .3); g.font = '12px IBM Plex Mono'; g.fillStyle = '#fff0a3'; g.fillText(TX.str('A new client request is coming…'), cx, H * .36); if (now - cleared > 5000) { cleared = 0; build(); } }
        if (mx < 0 && !words.some(w => w.done) && !RM) { g.fillStyle = '#bdb5a6'; g.font = '11px IBM Plex Mono'; g.fillText(TX.str('Move your cursor here — you are the lightning rod'), cx, H * .58); }
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  })();

  // ---------- SIGNATURE: the Clarity Lens ----------
  // Two identical text layers: the raw, foggy request underneath and the engine's clarified version on top,
  // revealed only inside a lens that follows the cursor (or drifts by itself). Layout is measured once per
  // render; per frame only two CSS variables and one transform change.
  (function clarityLens() {
    const box = document.getElementById('lensBox'); if (!box) return;
    const raw = document.getElementById('lensRaw'), clr = document.getElementById('lensClear'), ring = document.getElementById('lensRing'), cap = ring.querySelector('span');
    const cnt = document.getElementById('lensCount'), inp = document.getElementById('lensIn'), go = document.getElementById('lensGo'), sw = document.getElementById('lensSamples');
    const BAKERY = 'Hi! Need a website for my bakery in Pune with Home, Menu and Order online pages. Modern look, ASAP, budget around 40k.';
    const LS = Object.assign({ 'Bakery website': BAKERY }, E.SAMPLES);
    let marks = [], seen = new Set(), res = null, R = 130, x = -999, y = -999, tx = 0, ty = 0, userAt = 0, inView = false, raf = 0, T = 0, last = 0, curText = '';
    const WHY = { c: 'Confirmed', u: 'Unclear', m: 'Missing' };
    function layer(target, text, r, ghost) {
      target.textContent = ''; const p = el('p', { class: 'ltxt' }); const segs = [];
      r.items.filter(i => i.quote && (i.status === 'confirmed' || i.status === 'unclear')).forEach(i => segs.push([i.quote.start, i.quote.end, i.status === 'confirmed' ? 'c' : 'u', i.label + (i.status === 'confirmed' ? '' : ' — ' + (i.reason || 'needs a clear answer'))]));
      r.vague.forEach(v => segs.push([v.start, v.end, 'u', 'Vague: ' + (v.why || v.term || 'needs a clear answer')]));
      segs.sort((a, b) => a[0] - b[0] || (b[1] - b[0]) - (a[1] - a[0])); let pos = 0;
      for (const m of segs) { if (m[0] < pos) continue; if (m[0] > pos) p.appendChild(document.createTextNode(text.slice(pos, m[0]))); p.appendChild(el('span', { class: 'mk ' + m[2], 'data-why': WHY[m[2]] + ' · ' + m[3], text: text.slice(m[0], m[1]) })); pos = m[1]; }
      p.appendChild(document.createTextNode(text.slice(pos))); target.appendChild(p);
      const miss = r.items.filter(i => i.status === 'missing').slice(0, 6), row = el('div', { class: 'lmiss' });
      miss.forEach(i => row.appendChild(el('span', { class: 'mk m', 'data-why': 'Missing · nobody said: ' + i.label.toLowerCase(), text: '+ ' + i.label + '?' })));
      target.appendChild(row);
    }
    function render(text) {
      curText = text; res = E.analyze(text); layer(raw, text, res, true); layer(clr, text, res, false); seen = new Set(); measure();
      go.href = 'console.html#req=' + encodeURIComponent(text); count();
    }
    function measure() { const b = box.getBoundingClientRect(); marks = [...clr.querySelectorAll('.mk')].map((m, k) => { const q = m.getBoundingClientRect(); return { k, el: m, cls: m.classList.contains('c') ? 'c' : m.classList.contains('u') ? 'u' : 'm', x: q.left - b.left + q.width / 2, y: q.top - b.top + q.height / 2, why: m.dataset.why }; }); R = Math.max(90, Math.min(150, box.clientWidth * .13)); box.style.setProperty('--r', R + 'px'); }
    function count() {
      const tot = { c: 0, u: 0, m: 0 }, got = { c: 0, u: 0, m: 0 }; marks.forEach(m => { tot[m.cls]++; if (seen.has(m.k)) got[m.cls]++; });
      const all = marks.length && seen.size === marks.length;
      cnt.innerHTML = '';
      [['c', '✓', 'confirmed'], ['u', '?', 'unclear'], ['m', '✕', 'missing']].forEach(([k, s, l]) => cnt.appendChild(el('span', { class: 'lc ' + k }, el('b', { text: s + ' ' + got[k] + '/' + tot[k] }), ' ' + l)));
      cnt.appendChild(el('span', { class: 'lc sc' + (all ? ' on' : '') }, all ? 'All found · clarity ' + res.scores.clarity + '/100' : 'Clarity ' + res.scores.clarity + '/100 · ' + (marks.length - seen.size) + ' left to find'));
    }
    Object.keys(LS).forEach((k, i) => sw.appendChild(el('button', { class: 'chip' + (i ? '' : ' on'), type: 'button', text: k, onclick: e => { sw.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); e.target.classList.add('on'); inp.value = ''; render(LS[k]); } })));
    let it = 0; inp.addEventListener('input', () => { clearTimeout(it); it = setTimeout(() => { const v = inp.value.trim(); if (v.length > 8) { sw.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); render(v); } }, 220); });
    const at = (e) => { const b = box.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top; userAt = performance.now(); kick(); };
    box.addEventListener('pointermove', at); box.addEventListener('pointerdown', at);
    addEventListener('resize', () => { measure(); kick(); });
    new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) { measure(); kick(); } }, { threshold: .15 }).observe(box);
    function kick() { if (!raf && inView) raf = requestAnimationFrame(loop); }
    function loop(now) {
      raf = 0; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; T += dt;
      const W = box.clientWidth, H = box.clientHeight;
      if (RM || now - userAt > 2600) { tx = W * (.5 + .4 * Math.sin(T * .42)); ty = H * (.46 + .32 * Math.sin(T * .71 + 1)); }   // drift on its own
      if (x < -900) { x = tx; y = ty; }
      const k = RM ? 1 : 1 - Math.exp(-dt * 10); x += (tx - x) * k; y += (ty - y) * k;
      box.style.setProperty('--x', x.toFixed(1) + 'px'); box.style.setProperty('--y', y.toFixed(1) + 'px');
      ring.style.transform = 'translate3d(' + (x - R).toFixed(1) + 'px,' + (y - R).toFixed(1) + 'px,0)';
      let near = null, nd = 1e9, changed = false;
      for (const m of marks) { const d = Math.hypot(m.x - x, m.y - y); if (d < R * .78 && !seen.has(m.k)) { seen.add(m.k); m.el.classList.add('seen'); changed = true; if (!RM) SFX.tone(m.cls === 'c' ? 6 : m.cls === 'u' ? 4 : 2, .04); } if (d < nd) { nd = d; near = m; } }
      const txt = near && nd < R ? near.why : 'clarity lens'; if (cap._t !== txt) { cap._t = txt; cap.textContent = txt; ring.className = 'lens-ring' + (near && nd < R ? ' ' + near.cls : ''); }
      if (changed) count();
      if (inView && !document.hidden) raf = requestAnimationFrame(loop);
    }
    const start = () => render(BAKERY); if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); start();
  })();

  // ---------- CLARA on the landing ----------
  window.CLARA.mount({ getResult: () => demoRes, onSample: () => { din.value = E.SAMPLES.vague; runDemo(); document.getElementById('how').scrollIntoView(); } });
})();

// a solid top bar once the page is scrolled, so text never shows through behind the logo
(() => { let on = false; const f = () => { const s = scrollY > 40; if (s !== on) { on = s; document.body.classList.toggle('scrolled', s); } }; addEventListener('scroll', f, { passive: true }); f(); })();
