/* BriefReady tests — engine rules, Assumption Firewall, Web Push encryption (decrypted as a browser would), server API. `npm test` */
'use strict';
const assert = require('assert'), path = require('path'), crypto = require('crypto'), fs = require('fs');
process.env.PORT = '0';
const DATA = path.join(__dirname, '..', 'data'); fs.rmSync(path.join(DATA, 'db.json'), { force: true });
const E = require('../public/assets/js/engine.js');
let pass = 0; const ok = (name, f) => Promise.resolve().then(f).then(() => { pass++; console.log('  [  OK  ]', name); }, e => { console.log('  [ FAIL ]', name, '\n', e); process.exitCode = 1; });

(async () => {
  console.log('\nengine');
  await ok('vague request is low clarity and flags its vague words', () => { const r = E.analyze('Build a modern website quickly.'); assert(r.scores.clarity < 30); assert.deepStrictEqual(r.vague.map(v => v.term), ['modern', 'quickly']); assert.strictEqual(r.slotStatus.deadline, 'unclear'); });
  await ok('every confirmed/unclear item quotes the request verbatim', () => { for (const k in E.SAMPLES) { const r = E.analyze(E.SAMPLES[k]); for (const i of r.items) if (i.status !== 'missing') assert.strictEqual(r.original.slice(i.quote.start, i.quote.end), i.quote.text); } });
  await ok('brief only fills confirmed fields; the rest say To be confirmed', () => { const r = E.analyze(E.SAMPLES.vague); for (const f of r.brief) assert(f.confirmed ? f.cites.length > 0 : f.value === 'To be confirmed'); });
  await ok('hedged wording is never Confirmed', () => { const r = E.analyze('Maybe we need a contact form.'); assert.strictEqual(r.items.find(i => i.slot === 'features').status, 'unclear'); });
  await ok('firewall blocks an invented fact, accepts a real quote', () => { const r = E.analyze(E.SAMPLES.vague); const a = E.mergeProposals(r, [{ slot: 'scope', value: '5 pages', status: 'confirmed', quote: 'The site has 5 pages' }]); assert.strictEqual(a.firewall.length, 1); const b = E.mergeProposals(r, [{ slot: 'features', value: 'Instagram', status: 'confirmed', quote: 'Instagram links' }]); assert.strictEqual(b.firewall.length, 0); });
  await ok('clear request reaches high clarity with deadline + budget confirmed', () => { const r = E.analyze(E.SAMPLES.clear, { now: '2026-12-01' }); assert(r.scores.clarity >= 75); assert.strictEqual(r.slotStatus.budget, 'confirmed'); assert.strictEqual(r.timing.date, '2027-03-20'); });
  await ok('benchmark: vague F1 ≥ 90%, missing recall ≥ 75%', () => { const b = E.benchmark(); assert(b.vagueF1 >= 90, b.vagueF1); assert(b.missingRecall >= 75, b.missingRecall); });
  await ok('client answers turn Missing into Confirmed', () => { const a = E.analyze(E.SAMPLES.vague); const b = E.applyAnswers(E.SAMPLES.vague, 'Deadline is 15 March 2027. Budget is ₹30,000. We will provide all photos and text.'); const d = E.diff(a, b); assert(d.changes.some(c => c.slot === 'Budget' && c.to === 'confirmed')); assert(b.scores.clarity > a.scores.clarity); });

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
  await ok('translate endpoint answers (empty map when offline) and rejects bad input', async () => { assert.strictEqual((await call('translate', { lang: 'hi', texts: ['Hello'] })).status, 200); assert.strictEqual((await call('translate', { lang: '../x', texts: [] })).status, 400); });
  S.server.close(); console.log('\n' + pass + ' checks passed' + (process.exitCode ? ' — SOME FAILED' : '') + '\n'); process.exit(process.exitCode || 0);
})();
