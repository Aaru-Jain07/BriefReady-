/* BriefReady tests — engine rules, Assumption Firewall, Web Push encryption (decrypted as a browser would), server API. `npm test` */
'use strict';
const assert = require('assert'), path = require('path'), crypto = require('crypto'), fs = require('fs');
process.env.PORT = '0';
const DATA = fs.mkdtempSync(path.join(require('os').tmpdir(), 'briefready-test-')); process.env.DATA_DIR = DATA;   // tests use their own empty data folder; your local data/db.json is never touched
const E = require('../public/assets/js/engine.js');
let pass = 0; const ok = (name, f) => Promise.resolve().then(f).then(() => { pass++; console.log('  [  OK  ]', name); }, e => { console.log('  [ FAIL ]', name, '\n', e); process.exitCode = 1; });

(async () => {
  console.log('\nengine');
  await ok('vague request is low clarity and flags its vague words', () => { const r = E.analyze('Build a modern website quickly.'); assert(r.scores.clarity < 30); assert.deepStrictEqual(r.vague.map(v => v.term), ['modern', 'quickly']); assert.strictEqual(r.slotStatus.deadline, 'unclear'); });
  await ok('hard cases from the final-round reviews: nothing inverted, conditional or misattributed is Confirmed', () => {
    const g = (t, sl) => E.analyze(t).items.filter(i => i.slot === sl && i.status !== 'missing'), C = (t, sl) => g(t, sl).filter(i => i.status === 'confirmed');
    assert(!C('Need site. We have a logo but no brand colours yet.', 'design').length, 'no brand colours yet');
    assert(!C('Please also tell us about hosting — we have no domain yet.', 'tech').length, 'hosting asked, not decided');
    assert.strictEqual(g('Need a 5 page website. Budget ₹30,000-40,000.', 'budget')[0].status, 'unclear', 'a range');
    assert(!C('Need a website, launch by 31 February 2019.', 'deadline').length, 'not a real date');
    assert(!C('Website, budget ₹-5000.', 'budget').length, 'negative amount');
    assert(!(E.analyze('We want to start on 5 January 2027 and it must be live by 28 February 2027. Booking app.').conflicts || []).length, 'start date is not a second deadline');
    assert.strictEqual(C('Clinic app. Patients pay Rs 200 online. Budget 80k.', 'budget')[0].value, '80k', 'a fee inside the product is not the budget');
    assert(!C('Salon site, budget 50k.\nAudience: women. Budget can go up to ₹70,000 if booking includes online payment.', 'budget').length, 'conditional amount');
    assert(!E.analyze('App chahiye Zomato jaisa, for home chefs.').items.some(i => /Home/.test(i.value)), '"home chefs" is not a Home page');
    assert(E.analyze('Hi! Let\'s catch up next week over coffee :)').notRequest, 'a chat message is not a request');
    assert(/Ravi/.test((C('Website for us. My husband Ravi will take the final decision on design.', 'approver')[0] || {}).value), 'approver named in a family phrase');
    assert(C('वेबसाइट हवी. 10 फेब्रुवारीपर्यंत पूर्ण व्हायला हवी.', 'deadline').length + g('वेबसाइट हवी. 10 फेब्रुवारीपर्यंत पूर्ण व्हायला हवी.', 'deadline').length, 'Marathi -पर्यंत date');
    assert(E.redFlags('budget kam hai, baad me investor aayega toh aur denge').length >= 2, 'deferred money and low budget');
    const R = t => E.analyze(t);
    assert.strictEqual((R('We do NOT want a mobile app, only a responsive website. Budget 20k.').items.find(i => i.slot === 'type') || {}).value, 'website', 'negated type');
    assert(!R('Online store chahiye, Shopify pe nahi chahiye.').items.some(i => i.slot === 'tech' && i.status === 'confirmed'), 'negated platform name');
    assert(!(R('My cousin paid 15k for his site last year but I am ok going up to 60,000. Live before 28 February 2027. Our anniversary is on 14 March.').conflicts || []).length, 'side remarks are not contradictions');
    assert.strictEqual((R('Deadline 10 Jan 2027... no wait, our partner meeting moved so 25 Jan 2027 is fine. Budget 45k.').items.find(i => i.slot === 'deadline' && i.status === 'confirmed') || {}).date, '2027-01-25', 'a retraction keeps the later date');
    assert(!(R('Website. Budget somewhere between 15,000 and 25,000.').conflicts || []).length, 'between A and B is a range');
    assert(!(R('नमस्कार, वेबसाइट हवी. काम १ फेब्रुवारीला सुरू करा आणि ३१ मार्च २०२७ पर्यंत पूर्ण व्हायला हवे.').conflicts || []).length, 'Marathi start date');
    assert(R('Website for my clinic. Also, do you do Instagram posts? How long does it take?').clientAsks.length === 2, 'questions the client asks you');
    assert.strictEqual((R('नमस्ते, ऐप चाहिए. बजट 80 हज़ार है, लेकिन अगर iOS भी चाहिए तो 1 लाख तक जा सकते हैं।').items.find(i => i.slot === 'platform') || {}).status, 'unclear', 'conditional platform');
    assert(!R('App banana hai, make it like instagram. Budget 1 lakh.').items.some(i => i.slot === 'features' && i.status === 'confirmed'), '"like Instagram" is a reference, not a feature');
    assert(!R('My sister says we should have a blog but I am not sure. Need a 4 page site.').items.some(i => i.slot === 'features' && i.status === 'confirmed'), 'a maybe is not confirmed');
    assert.strictEqual((R('Delivery app with order tracking.').items.find(i => i.slot === 'features') || {}).value, 'order tracking', 'order tracking is not analytics');
    assert(R('Only I will approve the design. Website for coaching.').items.some(i => i.slot === 'approver' && i.status === 'confirmed'), 'the client as approver');
    assert.strictEqual(R('Site chahiye jaldi, Diwali se pehle.').questions.filter(q => q.slot === 'deadline').length, 1, 'one deadline question');
    assert.strictEqual(R('Bhai mujhe apne kapdon ke brand ke liye ek online store chahiye, budget 30k hai').lang.code, 'hi', 'Hinglish gets Hindi questions');
    { const r = R('Hi, mujhe Instagram reels package chahiye, 8 reels a month for my cafe. 12k per month. Start from 1st Jan 2027.'); assert.strictEqual((r.items.find(i => i.slot === 'type') || {}).value, 'social media management', 'a reels package'); assert(r.items.some(i => i.slot === 'budget' && i.status === 'confirmed'), 'a monthly fee is the budget'); assert(!r.questions.some(q => q.slot === 'scope' || q.slot === 'platform'), 'no page or device questions for a reels package'); }
    assert.strictEqual((R('Website for my cafe. If the budget allows, add a WhatsApp chat button.').items.find(i => i.slot === 'features') || {}).status, 'unclear', 'a leading "if" sentence');
    assert.strictEqual((R('Online store chahiye, Shopify pe ya kuch bhi chalega.').items.find(i => i.slot === 'tech') || {}).status, 'unclear', 'one option of many');
    { const r = R('नमस्ते, हमें अपने स्कूल के लिए एक मोबाइल ऐप चाहिए जिसमें अभिभावक फीस भर सकें और होमवर्क देख सकें। अप्रैल 2027 तक चाहिए।'); assert(r.items.filter(i => i.slot === 'features').length >= 2, 'Hindi verb-phrase features'); assert(r.items.some(i => i.slot === 'deadline' && i.status !== 'missing'), 'month and year deadline'); }
    assert.deepStrictEqual(E.scopeCreep(R('Cafe website, 4 pages: Home, Menu, Gallery, Contact.'), 'Can you also add loyalty points and an Instagram feed on the home page?').map(x => x.value), ['loyalty / reward points', 'social media feed'], 'extra work is compared page by page');
    { const r = R('Website chahiye, deadline koi nahi. colors brown green, red bilkul nahi.'); assert(/brown, green \(not red\)/.test((r.items.find(i => i.slot === 'design') || {}).value), 'colours with a no'); assert.strictEqual((r.items.find(i => i.slot === 'deadline') || {}).value, 'No fixed deadline'); }
  });
  await ok('every confirmed/unclear item quotes the request verbatim', () => { for (const k in E.SAMPLES) { const r = E.analyze(E.SAMPLES[k]); for (const i of r.items) if (i.status !== 'missing') assert.strictEqual(r.original.slice(i.quote.start, i.quote.end), i.quote.text); } });
  await ok('brief only fills confirmed fields; the rest say To be confirmed', () => { const r = E.analyze(E.SAMPLES.vague); for (const f of r.brief) assert(f.confirmed ? f.cites.length > 0 : f.value === 'To be confirmed'); });
  await ok('hedged wording is never Confirmed', () => { const r = E.analyze('Maybe we need a contact form.'); assert.strictEqual(r.items.find(i => i.slot === 'features').status, 'unclear'); });
  await ok('firewall blocks an invented fact, accepts a real quote', () => { const r = E.analyze(E.SAMPLES.vague); const a = E.mergeProposals(r, [{ slot: 'scope', value: '5 pages', status: 'confirmed', quote: 'The site has 5 pages' }]); assert.strictEqual(a.firewall.length, 1); const b = E.mergeProposals(r, [{ slot: 'features', value: 'Instagram', status: 'confirmed', quote: 'Instagram links' }]); assert.strictEqual(b.firewall.length, 0); });
  await ok('clear request reaches high clarity with deadline + budget confirmed', () => { const r = E.analyze(E.SAMPLES.clear, { now: '2026-12-01' }); assert(r.scores.clarity >= 75); assert.strictEqual(r.slotStatus.budget, 'confirmed'); assert.strictEqual(r.timing.date, '2027-03-20'); });
  await ok('benchmark: vague F1 ≥ 90%, missing recall ≥ 75%', () => { const b = E.benchmark(); assert(b.vagueF1 >= 90, b.vagueF1); assert(b.missingRecall >= 75, b.missingRecall); });
  await ok('client answers turn Missing into Confirmed', () => { const a = E.analyze(E.SAMPLES.vague); const b = E.applyAnswers(E.SAMPLES.vague, 'Deadline is 15 March 2027. Budget is ₹30,000. We will provide all photos and text.'); const d = E.diff(a, b); assert(d.changes.some(c => c.slot === 'Budget' && c.to === 'confirmed')); assert(b.scores.clarity > a.scores.clarity); });

  console.log('\nRound 3 · Evidence Engine + Indian languages');
  await ok('contradiction inside one message: both quotes kept, slot Unclear, asked first', () => { const r = E.analyze('Budget is 40k for the website. Actually please keep it under 30k total.'); assert.strictEqual(r.conflicts.length, 1); assert.deepStrictEqual(r.conflicts[0].mentions.map(m => m.quote.text), ['40k', '30k']); assert.strictEqual(r.slotStatus.budget, 'unclear'); assert(/two different values for the budget/.test(r.questions[0].q)); });
  await ok('a client answer UPDATES the value instead of contradicting it, and is labelled as the client\'s', () => { const r = E.analyze('Website, 5 pages. Budget ₹40,000. Launch by 15 March 2027.\n\nClient answers:\nBudget: ₹35,000.', { now: '2026-12-01' }); assert.strictEqual(r.conflicts.length, 0); const b = r.items.find(i => i.slot === 'budget'); assert.strictEqual(b.value, '₹35,000'); assert.strictEqual(b.source, 'client'); assert.strictEqual(r.updates[0].from[0].value, '₹40,000'); });
  await ok('no false contradiction for hosting costs, ranges or percentages', () => { for (const t of ['Online store. Budget ₹80,000 (hosting ₹3,000 per year extra).', 'Budget 25k-30k for the site.', 'Budget around 50k, 30% advance and rest on delivery.']) assert.strictEqual(E.analyze(t).conflicts.length, 0, t); });
  await ok('Hindi request understood; quotes stay in Devanagari (digits too)', () => { const r = E.analyze('हमें क्लिनिक के लिए ५ पेज की वेबसाइट चाहिए, अपॉइंटमेंट बुकिंग के साथ। बजट 60 हज़ार रुपये। 31 जनवरी 2027 तक लाइव होनी चाहिए। फोटो हम देंगे।', { now: '2026-12-01' }); assert.strictEqual(r.lang.code, 'hi'); const q = s => r.items.find(i => i.slot === s); assert.strictEqual(q('scope').quote.text, '५ पेज'); assert.strictEqual(q('deadline').status, 'confirmed'); assert.strictEqual(q('budget').amount.value, 60000); assert.strictEqual(q('content').status, 'confirmed'); for (const i of r.items) if (i.quote) assert.strictEqual(r.original.slice(i.quote.start, i.quote.end), i.quote.text); });
  await ok('Hindi vague words + hedges, Marathi detected, questions written in the client\'s language', () => { const h = E.analyze('सस्ती और सुंदर वेबसाइट चाहिए, जल्दी। शायद लॉगिन भी।'); assert.deepStrictEqual(h.vague.map(v => v.term).sort(), ['जल्दी', 'सस्ती', 'सुंदर'].sort()); assert.strictEqual(h.items.find(i => i.slot === 'features').status, 'unclear'); assert(/[\u0900-\u097F]/.test(E.questionsMessage(h, 'friendly', 'प्रिया', 'hi'))); assert.strictEqual(E.analyze('आम्हाला वेबसाईट हवी आहे. बजेट 25 हजार रुपये.').lang.code, 'mr'); });
  await ok('Tamil, Bengali and Gujarati requests understood; questions written back in each language', () => { for (const [t, lg] of [['எங்கள் பேக்கரிக்கு ஒரு இணையதளம் வேண்டும், 5 பக்கங்கள், ஆன்லைன் ஆர்டர். பட்ஜெட் 40 ஆயிரம். 15 மார்ச் 2027 க்குள் வேண்டும். புகைப்படங்கள் நாங்கள் தருவோம்.', 'ta'], ['আমাদের দোকানের জন্য একটা ওয়েবসাইট চাই, ৫ পেজ, অনলাইন অর্ডার। বাজেট ৪০ হাজার টাকা। ১৫ মার্চ ২০২৭ এর মধ্যে লাগবে। ছবি আমরা দেব।', 'bn'], ['અમારી દુકાન માટે વેબસાઇટ જોઈએ, 5 પેજ, ઓનલાઇન ઓર્ડર. બજેટ 40 હજાર રૂપિયા. 15 માર્ચ 2027 સુધી જોઈએ. ફોટા અમે આપીશું.', 'gu']]) {
    const r = E.analyze(t, { now: '2026-12-01' }); assert.strictEqual(r.lang.code, lg); assert(r.lang.understood); for (const sl of ['type', 'scope', 'features', 'deadline', 'budget', 'content']) assert.strictEqual(r.slotStatus[sl], 'confirmed', lg + ' ' + sl); assert.strictEqual(r.items.find(i => i.slot === 'budget').amount.value, 40000); assert(r.questions[0].loc[lg] && r.questions[0].loc[lg] !== r.questions[0].q); assert(!/[a-z]{4}/.test(E.questionsMessage(r, 'short', 'X', lg).replace(/iPhone|Android|WordPress|Shopify/g, ''))); } });
  await ok('other Indian scripts are detected honestly, their ₹ amounts and digits still read', () => { const r = E.analyze('ଆମ ଦୋକାନ ପାଇଁ ଗୋଟିଏ ୱେବସାଇଟ ଦରକାର। ବଜେଟ ₹୪୦,୦୦୦।'); assert.strictEqual(r.lang.code, 'or'); assert.strictEqual(r.lang.understood, false); assert.strictEqual(r.items.find(i => i.slot === 'budget').amount.value, 40000); });
  await ok('benchmark: 124 messages in 7 languages (60 Hindi/Marathi, 24 Tamil/Bengali/Gujarati), missing ≥ 95%, stated details found ≥ 95%, contradictions ≥ 90% with no false alarms', () => { const b = E.benchmark(); assert(b.n >= 124); for (const l of ['ta', 'bn', 'gu']) assert(b.langs[l] && b.langs[l].n >= 8, l); assert(Object.entries(b.langs).filter(([k]) => k === 'hi' || k === 'mr').reduce((a, [, l]) => a + l.n, 0) >= 60); assert(b.missingRecall >= 95, b.missingRecall); assert(b.statedFound >= 95, b.statedFound); assert(b.conflictRecall >= 90, b.conflictRecall); assert.strictEqual(b.conflictFalseAlarms, 0); for (const l of ['en', 'hi', 'mr']) assert(b.langs[l] && b.langs[l].missingRecall >= 90, l); });
  await ok('Telugu, Kannada, Malayalam and Punjabi are understood: type, pages, ₹ amounts, dates, contradictions, questions in the same language', () => {
    const b = E.benchmark(); for (const l of ['te', 'kn', 'ml', 'pa']) { assert(b.langs[l] && b.langs[l].n >= 6, l); assert(b.langs[l].vagueF1 >= 90 && b.langs[l].missingRecall >= 90, l); }
    const t = E.analyze('మా దుకాణానికి ఒక వెబ్‌సైట్ కావాలి. బడ్జెట్ ₹౪౦,౦౦౦. 15 మార్చి 2027 లోపు కావాలి.'); assert.strictEqual(t.lang.code, 'te'); assert(t.lang.understood); assert.strictEqual(t.items.find(i => i.slot === 'budget').amount.value, 40000); assert.strictEqual(t.slotStatus.deadline, 'confirmed');
    const p = E.analyze('ਬਜਟ 50 ਹਜ਼ਾਰ। ਫਿਰ ਸੋਚਿਆ, 40 ਹਜ਼ਾਰ ਦੇ ਅੰਦਰ। ਵੈੱਬਸਾਈਟ ਚਾਹੀਦੀ ਹੈ।'); assert.strictEqual(p.conflicts.length, 1); assert(/ਫ਼ਾਈਨਲ/.test(E.questionsMessage(p, 'short', '', 'pa')));
    const m = E.analyze('എനിക്ക് മനോഹരമായ വെബ്സൈറ്റ് പെട്ടെന്ന് വേണം.'); assert.deepStrictEqual(m.vague.map(v => v.term).sort(), ['പെട്ടെന്ന്', 'മനോഹരമായ'].sort());
  });
  await ok('red flags, hidden requirements and scope creep', () => { const r = E.analyze('Online store like Flipkart but cheap with payments and a contact form. Pay after launch. Unlimited revisions.'); const f = E.redFlags(r.original).map(x => x.title); assert(f.includes('Unlimited revisions') && f.includes('Payment only after launch')); assert(E.hiddenReqs(r, 'IN').some(h => /DPDP/.test(h.title))); assert(E.scopeCreep(r, 'Also add a blog and login').some(a => a.value === 'user login / accounts')); });
  await ok('Brief Prism gets a different request every round', () => { const a = E.randomRequest(1), b = E.randomRequest(2); assert.notStrictEqual(a, b); assert(E.analyze(a).items.length > 3); });

  console.log('\nweb push');
  const S = require('../server/server.js');
  await ok('RFC 8291 payload decrypts with the subscriber keys', async () => {
    const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16); let captured;
    const realFetch = global.fetch; global.fetch = async (u, o) => { captured = o; return { ok: true, status: 201 }; };
    try { await S.webPush({ endpoint: 'https://push.example.com/x', keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } }, { title: 'T', body: 'B' }); } finally { global.fetch = realFetch; }
    const buf = captured.body, salt = buf.subarray(0, 16), idlen = buf[20], asPub = buf.subarray(21, 21 + idlen), ct = buf.subarray(21 + idlen);
    const h = (k, d) => crypto.createHmac('sha256', k).update(d).digest(); const secret = ua.computeSecret(asPub);
    const ikm = h(h(auth, secret), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPub, Buffer.from([1])])); const prk = h(salt, ikm);
    const cek = h(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), nonce = h(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12);
    const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce); d.setAuthTag(ct.subarray(ct.length - 16)); const pt = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
    assert.strictEqual(pt[pt.length - 1], 2); assert.deepStrictEqual(JSON.parse(pt.subarray(0, -1)), { title: 'T', body: 'B' }); assert(/^vapid t=.+, k=/.test(captured.headers.authorization));
  });

  console.log('\nserver');
  await new Promise(r => S.server.listen(0, r)); const base = 'http://127.0.0.1:' + S.server.address().port;
  const call = async (p, body, tok, method) => { const r = await fetch(base + '/api/' + p, { method: method || (body ? 'POST' : 'GET'), headers: Object.assign({ 'content-type': 'application/json' }, tok ? { authorization: 'Bearer ' + tok } : {}), body: body ? JSON.stringify(body) : undefined }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  let tok;
  await ok('health + config', async () => { assert.strictEqual((await call('health')).j.app, 'briefready'); const c = (await call('config')).j; assert.strictEqual(c.push, true); assert(c.vapidPublicKey.length > 80); });
  await ok('register, login, wrong password refused', async () => { const r = await call('auth/register', { name: 'Aaradhya', email: 'a@team.dev', password: 'storm-ready-1' }); assert.strictEqual(r.status, 200); tok = r.j.token; assert.strictEqual((await call('auth/login', { email: 'a@team.dev', password: 'nope-nope-1' })).status, 401); assert.strictEqual((await call('auth/login', { email: 'a@team.dev', password: 'storm-ready-1' })).status, 200); });
  await ok('briefs are per-account and need a session', async () => { assert.strictEqual((await call('briefs')).status, 401); await call('briefs/abc123', { title: 'T', original: 'x' }, tok, 'PUT'); assert.strictEqual((await call('briefs', null, tok)).j.briefs[0].title, 'T'); });
  await ok('forgot → reset with a single-use code; same shape for unknown email', async () => { const a = (await call('auth/forgot', { email: 'a@team.dev' })).j, b = (await call('auth/forgot', { email: 'ghost@x.dev' })).j; assert.deepStrictEqual(Object.keys(a).sort(), Object.keys(b).sort()); assert.strictEqual((await call('auth/reset', { email: 'a@team.dev', code: a.demoCode, password: 'new-storm-22' })).status, 200); assert.strictEqual((await call('auth/reset', { email: 'a@team.dev', code: a.demoCode, password: 'again-again' })).status, 400); assert.strictEqual((await call('auth/login', { email: 'a@team.dev', password: 'new-storm-22' })).status, 200); });
  await ok('phone OTP sign-in creates a new account', async () => { const s = (await call('auth/phone/start', { phone: '+919876543210' })).j; const v = await call('auth/phone/verify', { phone: '+919876543210', code: s.demoCode }); assert.strictEqual(v.status, 200); assert.strictEqual(v.j.isNew, true); });
  await ok('analyze without LLM keys degrades with 503 (rules engine stays in the browser)', async () => { const t2 = (await call('auth/login', { email: 'a@team.dev', password: 'new-storm-22' })).j.token; const r = await call('analyze', { text: 'Build a modern website quickly please' }, t2); assert.strictEqual(r.status, 503); });
  await ok('static files served; path traversal refused', async () => { assert.strictEqual((await fetch(base + '/')).status, 200); assert.strictEqual((await fetch(base + '/assets/js/engine.js')).status, 200); const r = await fetch(base + '/..%2f..%2fpackage.json'); assert.notStrictEqual(r.status, 200); });
  await ok('demo account logs in (the app adds the three sample projects, so the server list starts empty and never has duplicates)', async () => { const r = await call('auth/login', { email: 'demo@briefready.app', password: 'BriefReady@2026' }); assert.strictEqual(r.status, 200); assert(Array.isArray((await call('briefs', null, r.j.token)).j.briefs)); });
  await ok('each demo login gets its own private copy (one judge never sees another judge\'s edits)', async () => { const a = await call('auth/demo', {}), b = await call('auth/demo', {}); assert(a.status === 200 && b.status === 200 && a.j.user.email !== b.j.user.email); await call('briefs/x1', { id: 'x1', title: 'only mine', original: 'Need a site', updated: Date.now() }, a.j.token, 'PUT'); assert((await call('briefs', null, b.j.token)).j.briefs.length === 0); });
  await ok('client portal: create link → client answers → owner reads them', async () => { const t2 = (await call('auth/login', { email: 'a@team.dev', password: 'new-storm-22' })).j.token; const pt = (await call('portal', { briefId: 'abc123', title: 'Bakery site', questions: ['What is the deadline?'] }, t2)).j.token; const pub = (await call('portal/' + pt)).j; assert.deepStrictEqual(pub.questions, ['What is the deadline?']); assert.strictEqual((await call('portal/' + pt + '/answers', { answers: [{ q: 'What is the deadline?', a: '15 March' }] })).status, 200); assert.strictEqual((await call('portal/' + pt + '/answers', null, t2)).j.answers[0].a, '15 March'); const demoTok = (await call('auth/login', { email: 'demo@briefready.app', password: 'BriefReady@2026' })).j.token; assert.strictEqual((await call('portal/' + pt + '/answers', null, demoTok)).status, 403); });
  await ok('question rounds (round 2 only after answers, keeps round 1, owner only) + Razorpay off without keys, webhook cannot fake a payment', async () => { const t2 = (await call('auth/login', { email: 'a@team.dev', password: 'new-storm-22' })).j.token; const demoTok = (await call('auth/login', { email: 'demo@briefready.app', password: 'BriefReady@2026' })).j.token;
    const pt = (await call('portal', { briefId: 'r1', title: 'Rounds', questions: ['Budget?', 'Deadline?'] }, t2)).j.token;
    assert.strictEqual((await call('portal/' + pt + '/round', { questions: ['Pages?'] }, t2)).status, 400, 'no round before answers');
    await call('portal/' + pt + '/answers', { answers: [{ q: 'Budget?', a: 'Rs 40,000' }] });
    assert.strictEqual((await call('portal/' + pt + '/round', { questions: ['Pages?'] }, demoTok)).status, 403); assert.strictEqual((await call('portal/' + pt + '/round', { questions: ['Pages?'] })).status, 401);
    assert.strictEqual((await call('portal/' + pt + '/round', { questions: ['Pages?', 'Who approves?'] }, t2)).j.round, 2);
    const pub = (await call('portal/' + pt)).j; assert.strictEqual(pub.round, 2); assert.deepStrictEqual(pub.questions, ['Pages?', 'Who approves?']); assert.strictEqual(pub.answered, 0); assert.strictEqual(pub.past[0].answers[0].a, 'Rs 40,000');
    assert.strictEqual((await call('portal/' + pt + '/answers', { answers: [{ q: 'Budget?', a: 'x' }] })).status, 400, 'old-round question rejected');
    await call('portal/' + pt + '/answers', { answers: [{ q: 'Pages?', a: 'Five' }] }); const own = (await call('portal/' + pt + '/answers', null, t2)).j; assert.strictEqual(own.round, 2); assert.strictEqual(own.answers[0].a, 'Five');
    // razorpay is off without keys, and the webhook never marks anything paid on its own word
    const pz = (await call('portal', { briefId: 'z1', title: 'Pay', questions: ['Q?'], pay: { currency: 'INR', upi: 'a@upi', items: [{ label: 'Advance', amount: 5000, due: '2027-01-10' }] } }, t2)).j.token;
    assert.strictEqual((await call('portal/' + pz)).j.rzp, false); assert.strictEqual((await call('portal/' + pz + '/rzporder', { label: 'Advance' })).status, 400);
    assert.strictEqual((await call('rzp/webhook', { event: 'payment.captured', payload: { payment: { entity: { id: 'pay_x', order_id: 'order_x', status: 'captured', amount: 500000 } } } })).status, 200);
    assert.strictEqual(((await call('portal/' + pz)).j.payments.Advance || {}).status, undefined); assert.strictEqual((await call('config')).j.payments, false); });
  await ok('two-sided workspace: opened → review line by line → change request → owner accepts → shared status', async () => { const t2 = (await call('auth/login', { email: 'a@team.dev', password: 'new-storm-22' })).j.token;
    const lines = [{ slot: 'budget', label: 'Budget', value: '₹40,000', status: 'confirmed', quote: 'Budget ₹40,000' }, { slot: 'scope', label: 'Pages / screens', value: '5 pages', status: 'confirmed', quote: '5 pages' }];
    const pt = (await call('portal', { briefId: 'w1', title: 'Yoga site', client: 'Asha', questions: ['When should it launch?'], lang: 'hi', lines }, t2)).j.token;
    const pub = (await call('portal/' + pt)).j; assert.strictEqual(pub.stage, 'needs_answers'); assert.strictEqual(pub.lines.length, 2); assert.strictEqual(pub.lang, 'hi');
    assert.strictEqual((await call('portal/' + pt + '/review', { reviews: { budget: { v: 'question' } } })).status, 400, 'a question needs a note');
    assert.strictEqual((await call('portal/' + pt + '/review', { reviews: { budget: { v: 'agree' }, scope: { v: 'change', note: 'Make it 6 pages' } } })).j.stage, 'in_review');
    const ch = (await call('portal/' + pt + '/change', { text: 'Please add a blog and a newsletter signup' })).j.change; assert.strictEqual(ch.status, 'pending'); assert(ch.hrs >= 8, ch.hrs);
    assert.strictEqual((await call('portal/' + pt + '/status')).status, 401); const st = (await call('portal/' + pt + '/status', null, t2)).j; assert.strictEqual(st.opened, 1); assert.strictEqual(st.reviews.scope.note, 'Make it 6 pages'); assert.strictEqual(st.changes[0].status, 'pending');
    const demoTok = (await call('auth/login', { email: 'demo@briefready.app', password: 'BriefReady@2026' })).j.token; assert.strictEqual((await call('portal/' + pt + '/decide', { id: ch.id, decision: 'accepted' }, demoTok)).status, 403);
    assert.strictEqual((await call('portal/' + pt + '/decide', { id: ch.id, decision: 'accepted' }, t2)).j.change.status, 'accepted');
    { const pj = (await call('portal/' + pt)).j; assert(pj.lines.some(l => l.slot === 'chg1' && /blog/.test(l.value)), 'an accepted change becomes a line at once'); }
    await call('portal/' + pt + '/review', { reviews: { scope: { v: 'agree' }, chg1: { v: 'agree' } } }); assert.strictEqual((await call('portal/' + pt)).j.stage, 'agreed');
    await call('portal/' + pt + '/stage', { stage: 'in_progress' }, t2); const after = (await call('portal/' + pt)).j; assert.strictEqual(after.stage, 'in_progress'); assert.strictEqual(after.changes[0].status, 'accepted');
    await call('portal/' + pt + '/lines', { lines: [{ slot: 'budget', label: 'Budget', value: '₹45,000', status: 'confirmed', quote: '₹45,000' }, lines[1]] }, t2); assert(!(await call('portal/' + pt)).j.reviews.budget, 'a changed line must be reviewed again'); });
  await ok('client workspace: messages, file + voice-note answers, sign when all agreed, UPI payment claimed then confirmed', async () => { const t2 = (await call('auth/login', { email: 'a@team.dev', password: 'new-storm-22' })).j.token;
    const lines = [{ slot: 'scope', label: 'Pages / screens', value: '5 pages', status: 'confirmed', quote: '5 pages' }]; const pay = { currency: 'INR', upi: 'studio@okaxis', name: 'Studio', items: [{ label: 'Advance — brief signed', amount: 12000, due: '2027-01-05' }] };
    const pt = (await call('portal', { briefId: 'w2', title: 'Cafe site', questions: ['Logo?'], lines, pay }, t2)).j.token;
    assert.strictEqual((await call('portal/' + pt + '/msg', { text: 'Hi! Sending the logo now.' })).status, 200); await call('portal/' + pt + '/reply', { text: 'Thanks!' }, t2);
    const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da6364f8ffbf1e000502027fd0f1d10000000049454e44ae426082', 'hex').toString('base64');
    const f = (await call('portal/' + pt + '/attach', { name: 'logo.png', type: 'image/png', data: png, q: 'Logo?' })).j.file; assert(f && f.id);
    assert.strictEqual((await call('portal/' + pt + '/attach', { name: 'x.exe', type: 'application/x-msdownload', data: png })).status, 400, 'only safe file types');
    const v = (await call('portal/' + pt + '/attach', { name: 'voice-note.webm', type: 'audio/webm', data: Buffer.from('fake-opus').toString('base64'), q: 'Logo?', voice: true })).j.file; assert(v.voice);
    const got = await fetch(base + '/api/portal/' + pt + '/file/' + f.id); assert.strictEqual(got.headers.get('content-type'), 'image/png'); assert.strictEqual(Buffer.from(await got.arrayBuffer()).toString('base64'), png);
    assert.strictEqual((await call('portal/' + pt + '/sign', { name: 'Asha Rao', agree: true })).status, 400, 'cannot sign before agreeing every line');
    await call('portal/' + pt + '/review', { reviews: { scope: { v: 'agree' } } }); assert.strictEqual((await call('portal/' + pt + '/sign', { name: 'Asha Rao', agree: true })).status, 400, 'no signature without a one-time code'); assert.strictEqual((await call('portal/' + pt + '/otp', { to: 'not a contact' })).status, 400, 'bad contact refused');
    const oc = (await call('portal/' + pt + '/otp', { to: 'asha@example.com' })).j; assert.strictEqual(oc.via, 'demo', 'no SMTP in tests: the code is a labelled demo code'); assert(/^\d{6}$/.test(oc.demoCode) && oc.to === 'a***@example.com', JSON.stringify(oc));
    assert.strictEqual((await call('portal/' + pt + '/sign', { name: 'Asha Rao', agree: true, code: '000000' === oc.demoCode ? '111111' : '000000' })).status, 400, 'wrong code refused');
    const sg = (await call('portal/' + pt + '/sign', { name: 'Asha Rao', agree: true, code: oc.demoCode })).j.signed; assert.strictEqual(sg.name, 'Asha Rao'); assert.strictEqual(sg.via, 'demo'); assert.strictEqual((await call('portal/' + pt + '/sign', { name: 'Asha Rao', agree: true, code: oc.demoCode })).status, 400, 'a code works once'); assert.strictEqual(sg.fp.length, 64);
    assert.strictEqual((await call('portal/' + pt + '/paid', { label: 'Advance — brief signed', ref: '41827365' })).j.payment.status, 'claimed');
    assert.strictEqual((await call('portal/' + pt + '/payconfirm', { label: 'Advance — brief signed', ok: true })).status, 401); await call('portal/' + pt + '/payconfirm', { label: 'Advance — brief signed', ok: true }, t2);
    const pub = (await call('portal/' + pt + '?poll=1')).j; assert.strictEqual(pub.payments['Advance — brief signed'].status, 'confirmed'); assert.deepStrictEqual(pub.thread.map(x => x.from), ['client', 'freelancer']); assert.strictEqual(pub.files.length, 2);
    const st = (await call('portal/' + pt + '/status', null, t2)).j; assert.strictEqual(st.opened, 0, 'a polling refresh is not a visit');
    await call('portal/' + pt + '/lines', { lines: [{ slot: 'scope', label: 'Pages / screens', value: '6 pages', status: 'confirmed', quote: '6 pages' }] }, t2); assert((await call('portal/' + pt + '?poll=1')).j.signed.stale, 'a changed brief makes the old signature stale'); });
  await ok('account: export returns my data; delete needs my email, then removes account, sessions, briefs and client links', async () => {
    const r = await call('auth/register', { name: 'Gone', email: 'gone@team.dev', password: 'delete-me-123' }); const tk = r.j.token;
    await call('briefs/gone1', { id: 'gone1', title: 'Mine', original: 'Need a site', updated: Date.now() }, tk, 'PUT'); const pt = (await call('portal', { briefId: 'gone1', title: 'Mine', questions: ['When?'], pay: { currency: 'INR', bank: 'A/c Gone · 1234 · IFSC TEST0001', items: [{ label: 'Advance', amount: 5000, due: '2027-01-01' }] } }, tk)).j.token;
    assert.strictEqual((await call('portal/' + pt)).j.pay.bank, 'A/c Gone · 1234 · IFSC TEST0001');
    const ex = (await call('account/export', null, tk)).j; assert.strictEqual(ex.user.email, 'gone@team.dev'); assert(JSON.stringify(ex.briefs).includes('Mine')); assert.strictEqual(ex.clientWorkspaces.length, 1);
    assert.strictEqual((await call('account/export')).status, 401);
    assert.strictEqual((await call('account/delete', { confirm: 'wrong@x.dev' }, tk)).status, 400);
    assert.strictEqual((await call('account/delete', { confirm: 'GONE@team.dev' }, tk)).status, 200);
    assert.strictEqual((await call('briefs', null, tk)).status, 401); assert.strictEqual((await call('portal/' + pt)).status, 404); assert.strictEqual((await call('auth/login', { email: 'gone@team.dev', password: 'delete-me-123' })).status, 401);
    const d = (await call('auth/login', { email: 'demo@briefready.app', password: 'BriefReady@2026' })).j.token; assert.strictEqual((await call('account/delete', { confirm: 'demo@briefready.app' }, d)).status, 400);
  });
  await ok('profile: private by default, public page shows counted stats only, slug unique, bad links dropped', async () => {
    const a = (await call('auth/register', { name: 'Asha Rao', email: 'asha@team.dev', password: 'profile-pass-1' })).j.token;
    assert.strictEqual((await call('profile/me', null, a)).j.profile.public, false);
    assert.strictEqual((await call('profile/me', { public: true, slug: 'x' }, a, 'PUT')).status, 400);
    const r = (await call('profile/me', { public: true, slug: 'asha-rao', headline: 'Web designer', skills: 'Figma, Webflow', links: { linkedin: 'https://linkedin.com/in/asha', github: 'javascript:alert(1)' }, portfolio: ['https://asha.dev', 'ftp://x'] }, a, 'PUT')).j.profile;
    assert.strictEqual(r.links.github, ''); assert.deepStrictEqual(r.portfolio, ['https://asha.dev']); assert.deepStrictEqual(r.skills, ['Figma', 'Webflow']);
    const pub = (await call('profile/u/asha-rao')).j; assert.strictEqual(pub.profile.name, 'Asha Rao'); assert.strictEqual(typeof pub.stats.briefs, 'number'); assert(!('rating' in pub.stats));
    const b = (await call('auth/register', { name: 'Ben', email: 'ben@team.dev', password: 'profile-pass-2' })).j.token;
    assert.strictEqual((await call('profile/me', { public: true, slug: 'asha-rao' }, b, 'PUT')).status, 409);
    await call('profile/me', { public: false, slug: 'asha-rao' }, a, 'PUT'); assert.strictEqual((await call('profile/u/asha-rao')).status, 404);
  });
  await ok('team: owner invites by one-time link, roles enforced (viewer read-only), shared briefs, activity log, leave', async () => {
    const o = (await call('auth/register', { name: 'Owner One', email: 'own@team.dev', password: 'team-pass-11' })).j.token, e = (await call('auth/register', { name: 'Ed Itor', email: 'ed@team.dev', password: 'team-pass-12' })).j.token, v = (await call('auth/register', { name: 'Vi Ewer', email: 'vi@team.dev', password: 'team-pass-13' })).j.token;
    assert.strictEqual((await call('team', { name: 'Studio' }, o)).status, 200);
    const ie = (await call('team/invite', { role: 'editor' }, o)).j.token, iv = (await call('team/invite', { role: 'viewer' }, o)).j.token;
    assert.strictEqual((await call('team/invite', { role: 'editor' }, e)).status, 404);
    assert.strictEqual((await call('team/join', { token: ie }, e)).j.role, 'editor'); assert.strictEqual((await call('team/join', { token: ie }, v)).status, 404);
    await call('team/join', { token: iv }, v);
    await call('briefs/team1', { id: 'team1', title: 'Shop site', original: 'Need a shop', updated: Date.now() }, o, 'PUT');
    const owner = (await call('team', null, o)).j.team.owner;
    assert.strictEqual((await call('team/briefs', null, v)).j.briefs[0].title, 'Shop site');
    assert.strictEqual((await call('team/briefs/' + owner + '/team1', { title: 'Hacked' }, v, 'PUT')).status, 403);
    assert.strictEqual((await call('team/briefs/' + owner + '/team1', { title: 'Shop site v2', original: 'Need a shop with UPI' }, e, 'PUT')).status, 200);
    assert.strictEqual((await call('briefs', null, o)).j.briefs.find(b => b.id === 'team1').title, 'Shop site v2');
    assert((await call('team/log', null, o)).j.log.some(l => /edited Owner’s brief/.test(l.act) && l.who === 'Ed Itor'));
    const vid = (await call('team', null, o)).j.team.members.find(m => m.name === 'Vi Ewer').id;
    assert.strictEqual((await call('team/role', { uid: vid, role: 'editor' }, e)).status, 403); assert.strictEqual((await call('team/role', { uid: vid, role: 'editor' }, o)).status, 200);
    await call('team/remove', {}, v); assert.strictEqual((await call('team', null, v)).j.team, null);
  });
  await ok('marketplace: post is clarity-checked, one application each, status guards, accept creates the brief, private chat', async () => {
    const c = (await call('auth/register', { name: 'Cli Ent', email: 'cl@mk.dev', password: 'market-pass-1' })).j.token, f = (await call('auth/register', { name: 'Free Lancer', email: 'fl@mk.dev', password: 'market-pass-2' })).j.token, x = (await call('auth/register', { name: 'Out Sider', email: 'os@mk.dev', password: 'market-pass-3' })).j.token;
    assert.strictEqual((await call('market', { title: 'x', request: 'short' }, c)).status, 400);
    const L = (await call('market', { title: 'Bakery website', request: 'Need a modern website for my bakery ASAP, budget around 40k.', skills: 'Webflow, SEO' }, c)).j.listing;
    assert(L.clarity < 60 && L.missing.length >= 2 && L.questions.length >= 1);
    assert((await call('market')).j.listings.some(l => l.id === L.id));
    assert.strictEqual((await call('market/' + L.id + '/apply', { proposal: 'too short' }, f)).status, 400);
    assert.strictEqual((await call('market/' + L.id + '/apply', { proposal: 'I build bakery sites in Webflow; 3 pages in 2 weeks.' }, c)).status, 400);
    const aid = (await call('market/' + L.id + '/apply', { proposal: 'I build bakery sites in Webflow; 3 pages in 2 weeks.', price: '₹38,000', questions: ['Which pages?'] }, f)).j.id;
    assert.strictEqual((await call('market/' + L.id + '/apply', { proposal: 'Second try at applying to the same listing.' }, f)).status, 409);
    assert.strictEqual((await call('market/' + L.id, null, f)).j.apps.length, 1); assert.strictEqual((await call('market/' + L.id, null, x)).j.apps.length, 0);
    assert.strictEqual((await call('market/app/' + aid + '/msgs', null, x)).status, 404);
    await call('market/app/' + aid + '/msgs', { text: 'Hi! Which pages do you need?' }, f); assert.strictEqual((await call('market/app/' + aid + '/msgs', null, c)).j.msgs[0].text, 'Hi! Which pages do you need?');
    assert.strictEqual((await call('market/app/' + aid + '/status', { status: 'accepted' }, f)).status, 403);
    const acc = (await call('market/app/' + aid + '/status', { status: 'accepted' }, c)).j; assert.strictEqual(acc.status, 'accepted');
    assert.strictEqual((await call('market/app/' + aid + '/status', { status: 'declined' }, c)).status, 400);
    assert((await call('briefs', null, f)).j.briefs.some(b => b.id === acc.brief && /bakery/.test(b.original)));
    // attachments: only the poster adds or removes; members can open; signed-out cannot; wrong types are refused
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    assert.strictEqual((await call('market/' + L.id + '/files', { name: 'x.png', type: 'image/png', data: png }, f)).status, 403);
    assert.strictEqual((await call('market/' + L.id + '/files', { name: 'x.exe', type: 'application/x-msdownload', data: png }, c)).status, 400);
    const fid = (await call('market/' + L.id + '/files', { name: 'menu.png', type: 'image/png', data: png }, c)).j.file.id; assert(/^[a-f0-9]{16}$/.test(fid));
    assert.strictEqual((await call('market/' + L.id)).j.listing.files[0].name, 'menu.png');
    const got = await fetch(base + '/api/market/' + L.id + '/files/' + fid, { headers: { authorization: 'Bearer ' + f } }); assert.strictEqual(got.status, 200); assert.strictEqual(got.headers.get('content-type'), 'image/png');
    assert.strictEqual((await fetch(base + '/api/market/' + L.id + '/files/' + fid)).status, 401);
    assert.strictEqual((await call('market/' + L.id + '/files/' + fid, null, f, 'DELETE')).status, 403);
    assert.strictEqual((await call('market/' + L.id + '/files/' + fid, null, c, 'DELETE')).status, 200); assert.strictEqual((await call('market/' + L.id)).j.listing.files.length, 0);
    // find a freelancer: public profiles only, sample profiles present, skill filter works
    const fl = (await call('freelancers')).j; assert(fl.freelancers.length >= 3 && fl.freelancers.every(x => x.slug && x.stats)); assert((await call('freelancers?skill=flutter')).j.freelancers.every(x => x.skills.some(s => /flutter/i.test(s))));
    assert.strictEqual((await call('profile/u/kavya-apps')).j.stats.signed, 15);
    await call('market/' + L.id, { status: 'closed' }, c, 'PUT'); assert(!(await call('market')).j.listings.some(l => l.id === L.id));
  });
  await ok('legal pages are served', async () => { for (const f of ['terms', 'privacy', 'refund']) { const r = await fetch(base + '/' + f + '.html'); assert.strictEqual(r.status, 200); assert(/Last updated/.test(await r.text())); } });
  await ok('final cold review cases: an owned logo is not the project, a consultation fee is not the budget, "agar…nahi toh" is a condition, a WhatsApp order button is not online ordering, multi-word page names kept', async () => { const E = require('../public/assets/js/engine.js'); const sv = (r, k) => r.items.filter(i => i.slot === k && i.status !== 'missing');
    let r = E.analyze('We already have a domain (sharmatravels.in) and a logo. Want a travel agency site. Do you also do SEO? My brother will approve the final design.'); assert.strictEqual(sv(r, 'type')[0].value, 'website'); assert(sv(r, 'approver').length, 'approver named');
    for (const t of ['Website for my dental clinic. 3 pages. Patients pay Rs 500 consultation.', 'Website for my clinic, patients pay Rs 200 for consultation.']) assert.strictEqual(sv(E.analyze(t), 'budget').length, 0, t);
    assert.strictEqual(sv(E.analyze('Clinic site, Rs 1500 consultation fee shown. Budget 25000.'), 'budget')[0].value, '25000');
    r = E.analyze('Agar budget allow kare toh mobile app bhi banana hai, nahi toh sirf website.'); assert.strictEqual(sv(r, 'type')[0].status, 'unclear'); assert(!(r.excluded || []).length, 'website is not excluded');
    for (const t of ['Website chahiye. WhatsApp button jisse log order kar sake.', 'वेबसाइट हवी. ऑर्डर करण्यासाठी व्हॉट्सअॅप बटण.']) { const f = sv(E.analyze(t), 'features').map(i => i.value); assert(!f.includes('online ordering') && f.includes('live chat / WhatsApp'), t + ' → ' + f); }
    assert(/Practice Areas/.test(sv(E.analyze('5 page website: Home, About, Practice Areas, Team, Contact'), 'scope').map(i => i.value).join()));
    assert.strictEqual(sv(E.analyze('Maybe 3 or 4 pages website for my shop.'), 'scope')[0].status, 'unclear');
    assert.strictEqual(sv(E.analyze('Online store with 50 products, Payment UPI se ho jaaye toh accha.'), 'features')[0].status, 'unclear');
    assert(/Practice Areas/.test(sv(E.analyze('Need a 5 page website for my law firm - Home, About, Practice Areas, Team, Contact.'), 'scope').map(i => i.value).join()), 'list after a dash');
    r = E.analyze('Website for my yoga studio. Clients pay us 2000 per session. Not sure about budget, maybe 30k.'); assert.strictEqual(sv(r, 'budget')[0].value, '30k'); assert.strictEqual(sv(r, 'budget')[0].status, 'unclear');
    assert.strictEqual(sv(E.analyze('हमारे पास वेबसाइट पहले से है, बस एक मोबाइल ऐप चाहिए जिसमें बुकिंग हो। बजट 1 लाख।'), 'type')[0].value, 'mobile app');
    assert.strictEqual(sv(E.analyze('We have a website, need a mobile app.'), 'type')[0].value, 'mobile app');
    r = E.analyze('शाळेसाठी वेबसाइट हवी. प्रवेश फी 5000 रुपये ऑनलाइन भरता यावी. पेज: होम, प्रवेश, शिक्षक, गॅलरी, संपर्क. बजेट 40 हजार.'); assert.strictEqual(sv(r, 'budget').length, 1); assert(/40/.test(sv(r, 'budget')[0].value)); assert(!(r.conflicts || []).length, 'a fee is not a second budget'); assert(sv(r, 'features').some(i => i.value === 'online payments'));
    r = E.analyze('Website for my cafe with WhatsApp chat button only, no live chat.'); assert.strictEqual(sv(r, 'features')[0].status, 'confirmed');
    assert.deepStrictEqual(E.analyze('Online store, 50 products approx. No blog.').excluded.map(e => e.name), ['blog']);
    assert(/Client already has: logo/.test(sv(E.analyze('Bhai bas ek portfolio site chahiye. Logo aur domain mere paas hai.'), 'content').map(i => i.value).join())); });
  await ok('Hinglish requests get questions in Roman letters (Hindi in English letters), with Hindi script still available', async () => { const E = require('../public/assets/js/engine.js'); const r = E.analyze('Bhai mere gym ke liye ek website bana do, jaldi chahiye. Simple sa, accha dikhe. Booking aur WhatsApp chat ho. Budget Rs 15000.'); assert(r.lang.hinglish, 'detected as Hinglish'); for (const q of r.questions) { assert(q.loc.hl && !/[\u0900-\u097F]/.test(q.loc.hl), 'Roman: ' + q.loc.hl); assert(/[\u0900-\u097F]/.test(q.loc.hi), 'Hindi script kept'); } const m = E.questionsMessage(r, 'short', 'Rahul', 'hl', { defaults: true }); assert(/^Namaste Rahul!/.test(m) && !/[\u0900-\u097F]/.test(m), m.slice(0, 80)); });
  await ok('client request files: Word (.docx) and text PDFs (Chrome, LibreOffice) are read, incl. Hindi; scanned/locked PDFs get a clear message; Word export zips round-trip', async () => {
    require('../public/assets/js/officeio.js'); const O = globalThis.OFFICE; const fx = f => new Uint8Array(fs.readFileSync(path.join(__dirname, 'fixtures', f)));
    const d = await O.readDocx(fx('request.docx')); assert(/Budget around 40k/.test(d) && /हमें 5 पेज चाहिए/.test(d) && /Pages: Home, About, Services/.test(d), d);
    const c = await O.readPdf(fx('request-chrome.pdf')); assert(/We want an online store for handmade sarees\. Budget ₹60,000, launch by 15 January\./.test(c) && /हमें पेमेंट गेटवे चाहिए/.test(c), c);
    const l = await O.readPdf(fx('request-libreoffice.pdf')); assert(/need it before\s+Diwali\./.test(l) && /Logo already hai/.test(l), l);
    const r = E.analyze(c, { now: '2026-12-01' }); assert.strictEqual(r.items.find(i => i.slot === 'budget').status, 'confirmed');
    for (const bad of [new TextEncoder().encode('%PDF-1.4\n1 0 obj <<>> endobj\ntrailer << /Root 1 0 R /Encrypt 5 0 R >>'), new TextEncoder().encode('%PDF-1.4\n1 0 obj << /Type /Page >> endobj')]) await assert.rejects(O.readPdf(bad), e => e instanceof O.ReadError);
    const z = O.zip([['word/document.xml', '<w:document><w:body><w:p><w:r><w:t>Budget ₹40,000 &amp; 5 pages</w:t></w:r></w:p></w:body></w:document>']]); assert.strictEqual(await O.readDocx(z), 'Budget ₹40,000 & 5 pages');
  });
  await ok('user guide covers every tool tab and is served as a page', async () => { const G = require('../public/assets/js/userguide.js'); const opens = G.SECTIONS.map(x => x.open).filter(x => typeof x === 'number'); for (let k = 0; k <= 8; k++) assert(opens.includes(k), 'tab ' + k + ' has no guide section'); for (const x of G.SECTIONS) assert(x.what && x.steps.length && x.how.length, x.id); assert(/User guide/.test(G.markdown())); assert.strictEqual((await fetch(base + '/guide.html')).status, 200); });
  await ok('translate endpoint answers (empty map when offline) and rejects bad input', async () => { assert.strictEqual((await call('translate', { lang: 'hi', texts: ['Hello'] })).status, 200); assert.strictEqual((await call('translate', { lang: '../x', texts: [] })).status, 400); });
  S.server.close(); console.log('\n' + pass + ' checks passed' + (process.exitCode ? ' — SOME FAILED' : '') + '\n'); process.exit(process.exitCode || 0);
})();
