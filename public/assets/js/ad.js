/* BriefReady hero tour + ad intro — ten real photos hung in CSS-3D space; the camera glides photo to
 * photo (pull back, glide, push in, hold) and a neon brief thread is stitched through each one.
 * First pass = the ~28 s ad (one kinetic word per shot, stat slam of REAL engine numbers, the brand
 * written stroke by stroke); then the same tour keeps running slower behind the hero copy.
 * Original procedural score (WebAudio, no files) beat-synced to the cuts.               */
(function (root) {
  'use strict';
  const { el, SFX, ctx, store, RM } = root.FX; const t = k => root.I18N.t(k);
  const BPM = 124, BEAT = 60 / BPM, SHOT = 4 * BEAT, TRANS = 1.5 * BEAT, NSHOT = 10;   // ~1.9 s per photo (glide ~0.7 s, hold ~1.2 s): the whole ad is ~25 s
  const MZ_AD = 1.45; // accent window before each cut (sound only)
  const SLAM_AT = NSHOT * SHOT, END_AT = SLAM_AT + SHOT, HERO_AT = END_AT + 4.2;
  const CUTS = ['wave', 'scan', 'glide', 'scan', 'bolt', 'wave', 'scan', 'glide', 'wave', 'scan'];   // sound hit per shot
  const MOVES = [[0, 0, 1.08, -2, 1, 1.13], [2, -1, 1.12, -1, 1, 1.07], [-2, 0, 1.06, 1, -1, 1.11], [0, 2, 1.14, 0, -1, 1.08], [1, 1, 1.08, -2, 0, 1.12],
    [-1, -1, 1.12, 2, 1, 1.07], [0, 0, 1.06, 0, 0, 1.12], [2, 1, 1.1, -1, -1, 1.06], [-2, 1, 1.08, 1, -1, 1.13], [0, -1, 1.13, 0, 1, 1.07]];

  // ---------- drawn fallback scenes (so the reel is never blank) ----------
  function scene(i, W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const r = root.FX.rng(100 + i);
    const sky = (a, b) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
    const glow = (x, y, rad, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
    const clouds = (n, col, y0, y1) => { for (let k = 0; k < n; k++) { const x = r() * W, y = y0 + r() * (y1 - y0), s = 80 + r() * 260; glow(x, y, s, col); } };
    const bolt = (x, y, len, w) => { g.save(); g.strokeStyle = '#e6fdff'; g.shadowColor = '#22e5ff'; g.shadowBlur = 40; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); let cx = x, cy = y; while (cy < y + len) { cx += (r() - .5) * 90; cy += 30 + r() * 50; g.lineTo(cx, cy); if (r() < .2) { g.moveTo(cx, cy); g.lineTo(cx + (r() - .5) * 160, cy + 80); g.moveTo(cx, cy); } } g.stroke(); g.restore(); };
    const skyline = (base, col, lit) => { g.fillStyle = col; let x = 0; while (x < W) { const bw = 30 + r() * 90, bh = 60 + r() * H * .35; g.fillRect(x, base - bh, bw, bh + 4); if (lit) for (let wy = base - bh + 10; wy < base - 8; wy += 16) for (let wx = x + 6; wx < x + bw - 6; wx += 12) if (r() < .25) { g.fillStyle = r() < .5 ? '#ffd27a' : '#8ff4ff'; g.fillRect(wx, wy, 5, 7); g.fillStyle = col; } x += bw + 3; } };
    const bubble = (x, y, w, h, col, txt) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, 18); g.fill(); g.fillStyle = '#ffffffcc'; g.font = '600 ' + Math.round(h * .32) + 'px Space Grotesk, sans-serif'; g.fillText(txt, x + 18, y + h * .62); };
    switch (i % 10) {
      case 0: sky('#0b0520', '#1a0b3a'); glow(W * .5, H * .5, 480, '#9b4dff33'); g.fillStyle = '#120c28'; g.beginPath(); g.roundRect(W * .38, H * .08, W * .24, H * .84, 40); g.fill(); g.strokeStyle = '#3a2d6e'; g.lineWidth = 8; g.stroke(); bubble(W * .4, H * .2, W * .2, H * .09, '#2a1f55', 'Hi!! need a website'); bubble(W * .4, H * .33, W * .2, H * .09, '#2a1f55', 'something modern'); bubble(W * .4, H * .46, W * .19, H * .09, '#2a1f55', 'ASAP pls'); bubble(W * .42, H * .6, W * .18, H * .09, '#9b4dff88', 'budget?'); break;
      case 1: sky('#12082a', '#06030f'); { const msgs = ['make it modern', 'ASAP pls!!', 'something simple', 'like Amazon but cheaper', 'add all features', 'budget? affordable', 'can it pop more', 'need it yesterday', 'etc etc', 'whatever you think']; for (let k = 0; k < 16; k++) bubble(r() * W * .8, r() * H * .85, 260 + r() * 240, 64 + r() * 20, ['#9b4dff', '#3b2a78', '#22a6c5', '#5a2bb0'][k % 4] + 'dd', msgs[k % msgs.length]); } glow(W / 2, H / 2, W * .6, '#00000088'); break;
      case 2: sky('#090614', '#120a26'); glow(W * .5, H * .55, 500, '#22e5ff33'); g.fillStyle = '#1c1538'; g.fillRect(W * .25, H * .35, W * .5, H * .36); g.fillStyle = '#0e0a1f'; g.fillRect(W * .27, H * .38, W * .46, H * .3); g.fillStyle = '#22e5ff'; for (let k = 0; k < 9; k++) { g.globalAlpha = .4 + r() * .5; g.fillRect(W * .3, H * .42 + k * 22, 80 + r() * 380, 8); } g.globalAlpha = 1; for (let k = 0; k < 14; k++) { g.save(); g.translate(r() * W, H * .6 + r() * H * .4); g.rotate((r() - .5) * .6); g.fillStyle = ['#ffc23d', '#ff3d6e', '#c084ff', '#8ff4ff'][k % 4]; g.fillRect(-45, -45, 90, 90); g.restore(); } break;
      case 3: sky('#05030c', '#140828'); for (let k = 0; k < 60; k++) { g.strokeStyle = ['#9b4dff', '#22e5ff', '#ff3d6e', '#ffc23d'][k % 4] + '99'; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(r() * W, r() * H); g.bezierCurveTo(r() * W, r() * H, r() * W, r() * H, r() * W, r() * H); g.stroke(); } break;
      case 4: sky('#100818', '#1d0d26'); glow(W * .5, H * .6, 520, '#ff3d6e22'); g.fillStyle = '#2a1a33'; g.fillRect(0, H * .62, W, H); for (let k = 0; k < 14; k++) { const x = W * (.1 + r() * .8), y = H * (.66 + r() * .26), rr = 30 + r() * 40; g.fillStyle = '#e9e4f5'; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); g.strokeStyle = '#b9b0d6'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - rr * .6, y - rr * .2); g.lineTo(x + rr * .5, y + rr * .3); g.stroke(); } g.strokeStyle = '#ff3d6e'; g.lineWidth = 18; g.beginPath(); g.moveTo(W * .4, H * .14); g.lineTo(W * .6, H * .46); g.moveTo(W * .6, H * .14); g.lineTo(W * .4, H * .46); g.stroke(); break;
      case 5: sky('#061024', '#0a1a3a'); glow(W * .5, H * .5, 420, '#22e5ff22'); g.fillStyle = '#eef3ff'; g.fillRect(W * .3, H * .12, W * .4, H * .76); g.fillStyle = '#9aa3c7'; for (let k = 0; k < 9; k++) g.fillRect(W * .34, H * .2 + k * H * .065, W * (.18 + r() * .14), H * .022); g.fillStyle = '#22e5ff'; g.fillRect(W * .34, H * .2 + 2 * H * .065, W * .2, H * .022); g.fillRect(W * .34, H * .2 + 5 * H * .065, W * .16, H * .022); break;
      case 6: sky('#eae6f6', '#cfc6ea'); g.fillStyle = '#ffffff'; g.fillRect(W * .12, H * .12, W * .76, H * .66); g.strokeStyle = '#3b2a78'; g.lineWidth = 6; g.font = '700 64px Space Grotesk, sans-serif'; g.fillStyle = '#3b2a78'; ['How many pages?', 'Deadline?', 'Who writes content?', 'Budget?'].forEach((q, k) => { g.fillText(q, W * .17 + (k % 2) * W * .36, H * .3 + Math.floor(k / 2) * H * .22); }); g.strokeStyle = '#9b4dff'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(W * .15 + (k % 2) * W * .36, H * .28 + Math.floor(k / 2) * H * .22, 18, 0, 7); g.stroke(); } break;
      case 7: sky('#07141a', '#0b2228'); glow(W * .5, H * .5, 600, '#2bff9a22'); g.fillStyle = '#0f2a30'; g.fillRect(W * .3, H * .1, W * .4, H * .8); for (let k = 0; k < 7; k++) { const y = H * .2 + k * H * .1; g.strokeStyle = '#2bff9a'; g.lineWidth = 5; g.strokeRect(W * .34, y - 20, 32, 32); if (k < 5) { g.beginPath(); g.moveTo(W * .345, y - 4); g.lineTo(W * .355, y + 6); g.lineTo(W * .372, y - 14); g.stroke(); } g.fillStyle = '#cfe'; g.globalAlpha = .7; g.fillRect(W * .4, y - 8, 120 + r() * 220, 10); g.globalAlpha = 1; } break;
      case 8: sky('#05030c', '#0d0620'); glow(W * .5, H * .5, 520, '#2bff9a22'); [[.2, '#9b4dff'], [.56, '#22e5ff']].forEach(([x, col]) => { g.fillStyle = '#141030'; g.fillRect(W * x, H * .2, W * .24, H * .6); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(W * x, H * .2, W * .24, H * .6); g.fillStyle = '#9aa3c7'; for (let k = 0; k < 6; k++) g.fillRect(W * (x + .03), H * (.3 + k * .07), W * .16, H * .02); }); g.strokeStyle = '#2bff9a'; g.lineWidth = 8; g.beginPath(); g.moveTo(W * .44, H * .5); g.lineTo(W * .56, H * .5); g.stroke(); g.fillStyle = '#2bff9a'; g.beginPath(); g.arc(W * .5, H * .5, 26, 0, 7); g.fill(); break;
      default: sky('#1b0f3f', '#ff9fd0'); glow(W * .5, H * .95, 700, '#ffd27a88'); skyline(H, '#140a2c', false); clouds(16, '#ffffff22', 0, H * .4);
    }
    // film grain baked in
    const id = g.getImageData(0, 0, W, H), d = id.data; for (let k = 0; k < d.length; k += 4) { const n = (r() - .5) * 18; d[k] += n; d[k + 1] += n; d[k + 2] += n; } g.putImageData(id, 0, 0);
    return c;
  }
  const REMOTE = [['SrgMu4Fvk7E', 'Chidera Faustina Okeke', 'A vague request lands on the phone'], ['hjh8cCOUtoo', 'Vitaly Gariev', '“ASAP” — but no date'], ['Sc3-m7imKoY', 'Vitaly Gariev', 'Guessing costs late nights'], ['AmhxmYXwbZM', 'Paymo', 'Scope creeps, card by card'], ['bu5LEzvtAKY', 'Vitaly Gariev', 'Rework, again'], ['E3GshXtONKQ', 'Vitaly Gariev', 'Stop and read before you build'], ['mJ-IXqa39G8', 'Kelly Sikkema', 'Quote what the client wrote'], ['I7UEeMMDxTs', 'Vitaly Gariev', 'Ask the right questions'], ['CTlq8OuK8-U', 'David Trinks', 'Both sides agree'], ['pqzRfBhd9r0', 'UX Indonesia', 'Build what was agreed']];
  const ALTS = [[['aSWSfexoRzk', 'Claudio Schwarz']], [['-XXG_cjF2zU', 'Nubelson Fernandes']], [['Ugki9Oo4bO0', 'Eugene Chystiakov']], [['6D7Up2DKipU', 'Vitaly Gariev'], ['OBOoohXBrD8', 'Akinyemi Gbadamosi']], [['Ugki9Oo4bO0', 'Eugene Chystiakov']], [['O04ybN0h1C8', 'Benoît Deschasaux']], [['NO0W3c0speE', 'Estée Janssens']], [['s8KDEUHJErQ', 'Rodrigo Rodrigues']], [['mTkLlpdnYEk', 'Mohamed hamdi'], ['Z1yEXp8KTko', 'Docusign']], [['JYHtK0J4hsQ', 'Vitaly Gariev']]];
  const CDN = {'Ugki9Oo4bO0': 'photo-1717490443119-76999cdf26e2', 'JYHtK0J4hsQ': 'photo-1758876202507-f789e0ab34e1', '6D7Up2DKipU': 'photo-1758876019523-efcda041410c', 'SrgMu4Fvk7E': 'photo-1760349748488-bd2a7ef25ea0', 'hjh8cCOUtoo': 'photo-1758876019043-cedb0b6f56ea', 'Sc3-m7imKoY': 'photo-1758874573615-a4fa078b1980', 'AmhxmYXwbZM': 'photo-1677506050626-90651f770d0a', 'bu5LEzvtAKY': 'photo-1758874572670-63042c5448c6', 'E3GshXtONKQ': 'photo-1758874573280-bf3f15cbbf3f', 'mJ-IXqa39G8': 'photo-1760720962368-2ef7a18f7305', 'I7UEeMMDxTs': 'photo-1758874572744-26aa02a8f5c0', 'CTlq8OuK8-U': 'photo-1696861273647-92dfe8bb697c', 'pqzRfBhd9r0': 'photo-1587355760421-b9de3226a046'};
  const remoteURL = id => CDN[id] ? 'https://images.unsplash.com/' + CDN[id] + '?fm=jpg&q=80&w=1920&fit=crop' : 'https://unsplash.com/photos/' + id + '/download?force=true&w=1920';
  const NAMES = ['The vague request', 'ASAP, no date', 'Late-night guesswork', 'Scope creep', 'Rework', 'Stop and read', 'Quote the client', 'Ask, don\'t guess', 'Agreed by both', 'Build what was agreed'];

  async function loadPhotos() {
    // local photos (from others/fetch_briefready_photos.py, user photos first) → drawn scenes
    let list = [];
    try { const r = await fetch('assets/photos/manifest.json', { cache: 'no-store' }); if (r.ok) list = (await r.json()).sort((a, b) => (b.user ? 1 : 0) - (a.user ? 1 : 0)); } catch (e) {}
    const decodeT = (img, ms) => Promise.race([img.decode(), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
    const one = async i => {   // all ten load in parallel, each falls back on its own
      const p = list[i];
      if (p) { const img = new Image(); img.src = 'assets/photos/' + p.file; img.alt = p.title || ''; try { await decodeT(img, 8000); return { node: img, credit: (p.title || '') + ' — ' + (p.author || '') + ' · ' + (p.license || ''), link: p.url, caption: p.caption || NAMES[i] }; } catch (e) {} }
      const R = REMOTE[i];
      if (R && !RM && /^https?:/.test(location.protocol) && !/claude/.test(location.host)) for (const [rid, rwho] of [[R[0], R[1]]].concat(ALTS[i] || [])) { const img = new Image(); img.referrerPolicy = 'no-referrer'; img.src = remoteURL(rid); img.alt = R[2]; try { await decodeT(img, 7000); return { node: img, credit: R[2] + ' — ' + rwho + ' on Unsplash · Unsplash License', link: 'https://unsplash.com/photos/' + rid, caption: R[2] }; } catch (e) {} }
      const W = root.FX.LITE ? 1280 : 1920; return { node: scene(i, W, Math.round(W * 9 / 16)), credit: 'Drawn scene (photo unavailable) — BriefReady', caption: NAMES[i] };
    };
    const out = await Promise.all(Array.from({ length: NSHOT }, (_, i) => one(i)));
    return out;
  }

  // ---------- the product moment: one client message goes through the real flow, shots 6-10 ----------
  // Every state is a pure function of the ad clock, so skipping, language switches or a slow frame never desync it.
  const DREQ = [['Hi!', ''], ['Need', ''], ['a', ''], ['website', 'c'], ['for', ''], ['my', ''], ['bakery', ''], ['in', ''], ['Pune', ''], ['with', ''], ['Order', 'c'], ['online.', 'c'], ['Modern', 'v'], ['look,', ''], ['ASAP,', 'v'], ['budget', ''], ['around', 'v'], ['40k.', 'v']];
  const D = { show: 5 * SHOT + .45, type: 5 * SHOT + .7, mark: 6 * SHOT + .55, q: 7 * SHOT + .45, ans: 8 * SHOT + .3, fix: 8 * SHOT + .85, sign: 9 * SHOT + .25, hide: SLAM_AT - .15 };
  function Demo() {
    const words = DREQ.map(([w, k]) => el('w', { class: k, text: w })), msg = el('p', { class: 'dmsg notranslate', translate: 'no' });
    words.forEach((w, i) => { msg.appendChild(w); if (i < words.length - 1) msg.appendChild(document.createTextNode(' ')); });
    const pill = k => { const b = el('b', { text: '0' }); return [el('span', { class: 'dp ' + k }, el('em', { 'data-i18n': 'st_' + ({ c: 'confirmed', u: 'unclear', m: 'missing' })[k], text: t('st_' + ({ c: 'confirmed', u: 'unclear', m: 'missing' })[k]) }), b), b]; };
    const [pc, nc] = pill('c'), [pu, nu] = pill('u'), [pm, nm] = pill('m');
    const q1 = el('div', { class: 'dq' }, '“What is the latest date this must be live?”'), q2 = el('div', { class: 'dq' }, '“Is 40k your maximum, or an estimate?”');
    const an = el('div', { class: 'dq dans notranslate', translate: 'no' }, '“15 March. 40k is the max.”');
    const arc = el('i', { class: 'darc' }), sc = el('b', { text: '0' }), seal = el('div', { class: 'dseal mono' }, '✓ SIGNED · 3f9a…c21');
    const ring = el('div', { class: 'dring' }, arc, sc, el('small', { class: 'mono', text: 'CLARITY' }));
    const node = el('div', { class: 'addemo', 'aria-hidden': 'true' },
      el('div', { class: 'dcol' }, el('div', { class: 'dhd mono' }, el('i'), 'Client · WhatsApp'), msg, el('div', { class: 'dpills' }, pc, pu, pm)),
      el('div', { class: 'dcol dright' }, el('div', { class: 'dqs' }, q1, q2, an), el('div', { class: 'dfoot' }, ring, seal)));
    const st = { on: false };
    const S = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
    st.node = node;
    st.set = tt => {
      const on = tt >= D.show && tt < D.hide; if (on !== st.on) { st.on = on; node.classList.toggle('on', on); }
      if (!on) return;
      const typed = Math.floor(S(D.type, D.type + 1.05, tt) * words.length + .001);
      let mk = 0;
      words.forEach((w, i) => { w.classList.toggle('s', i < typed); const k = w.className.match(/\b[cv]\b/); if (!k) return;
        const at = D.mark + (mk++) * .11; w.classList.toggle('lit', tt >= at); w.classList.toggle('ok', k[0] === 'v' && tt >= D.fix + (/ASAP|40k|around/.test(w.textContent) ? 0 : 9e9)); });
      const marked = tt >= D.mark + .5, fixed = tt >= D.fix;
      nc.textContent = !marked ? '0' : fixed ? '4' : '2'; nu.textContent = !marked ? '0' : fixed ? '2' : '4'; nm.textContent = !marked ? '0' : fixed ? '2' : '3';
      node.classList.toggle('pills', marked);
      q1.classList.toggle('s', tt >= D.q); q2.classList.toggle('s', tt >= D.q + .4); an.classList.toggle('s', tt >= D.ans);
      const v = Math.round(31 * S(D.mark + .3, D.mark + 1.1, tt) + 55 * S(D.fix, D.fix + .9, tt) + 6 * S(D.sign, D.sign + .5, tt));
      if (sc.textContent !== String(v)) { sc.textContent = v; arc.style.setProperty('--v', v); }
      seal.classList.toggle('s', tt >= D.sign); node.classList.toggle('signed', tt >= D.sign);
    };
    return st;
  }

  // ---------- the score ----------
  function Score() {
    const ac = ctx(); if (!ac) return null; const out = ac.createGain(); out.gain.value = .0001; out.connect(root.FX.master);
    const rev = ac.createConvolver(); rev.buffer = SFX.impulse(ac, 3.2, 2.6); const revG = ac.createGain(); revG.gain.value = .55; rev.connect(revG); revG.connect(out);
    const noise = (() => { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0), r = root.FX.rng(9); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b; })();
    // sub drone (ducks under kicks)
    const drone = ac.createGain(); drone.gain.value = .14; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140; lp.connect(drone); drone.connect(out);
    [41.2, 41.6, 82.4].forEach(f => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); });
    const kick = at => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(42, at + .18); g.gain.setValueAtTime(.9, at); g.gain.exponentialRampToValueAtTime(.001, at + .32); o.connect(g); g.connect(out); o.start(at); o.stop(at + .35); drone.gain.setValueAtTime(.03, at); drone.gain.setTargetAtTime(.14, at + .05, .12); };
    const hat = (at, v) => { const s = ac.createBufferSource(); s.buffer = noise; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const g = ac.createGain(); g.gain.setValueAtTime(v || .12, at); g.gain.exponentialRampToValueAtTime(.001, at + .05); s.connect(f); f.connect(g); g.connect(out); s.start(at, Math.random()); s.stop(at + .06); };
    const sweep = (at, dur, f0, f1, v, pan) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + dur); const g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, at + dur); s.connect(f); let n = f; if (pan != null && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.setValueAtTime(-pan, at); p.pan.linearRampToValueAtTime(pan, at + dur); f.connect(p); n = p; } n.connect(g); g.connect(out); s.start(at); s.stop(at + dur + .05); };
    const drop = (at, f0, f1, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + .5); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + .6); o.connect(g); g.connect(out); g.connect(rev); o.start(at); o.stop(at + .65); };
    const bell = (at, f, v) => { const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(); c.frequency.value = f; m.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 2.2, at); mg.gain.exponentialRampToValueAtTime(1, at + 2.5); m.connect(mg); mg.connect(c.frequency); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + 3.2); c.connect(g); g.connect(out); g.connect(rev); c.start(at); m.start(at); c.stop(at + 3.3); m.stop(at + 3.3); };
    const hit = (style, at) => {
      if (style === 'bolt') { SFX.thunder(.55, at); SFX.arc(.25, at); drop(at, 300, 40, .5); }
      else if (style === 'scan') sweep(at - .05, TRANS, 600, 7000, .25, .9);
      else if (style === 'wave') { drop(at, 400, 55, .45); sweep(at, .9, 2000, 300, .18); }
      else sweep(at - .1, .8, 300, 2500, .2, .6);
    };
    const events = [];
    for (let b = 0; b * BEAT < END_AT; b++) { const at = b * BEAT; events.push([at, a => kick(a)]); events.push([at + BEAT / 2, a => hat(a)]); if (b % 4 === 3) events.push([at + BEAT * .75, a => hat(a, .07)]); }
    for (let s = 0; s < NSHOT; s++) events.push([s * SHOT, a => hit(CUTS[s], a)]);
    for (let s = 0; s < NSHOT - 1; s++) { const m0 = (s + 1) * SHOT - MZ_AD; events.push([m0 + .05, a => { hat(a, .16); hat(a + .06, .1); }]); events.push([m0 + MZ_AD * .3, a => sweep(a, .5, 2500, 6000, .08)]); events.push([m0 + MZ_AD * .58, a => sweep(a, MZ_AD * .42, 220, 5200, .24, .7)]); }
    for (let k = 0; k < 4; k++) events.push([SLAM_AT + k * BEAT, a => { drop(a, 900, 200, .35); hat(a, .2); }]);
    events.push([END_AT + BEAT / 2, a => { drop(a, 120, 30, 1); const s = ac.createBufferSource(); s.buffer = noise; const g = ac.createGain(); g.gain.setValueAtTime(.6, a); g.gain.exponentialRampToValueAtTime(.001, a + .4); s.connect(g); g.connect(rev); g.connect(out); s.start(a); s.stop(a + .45); }]);
    events.push([END_AT + 1.15, a => { SFX.thunder(.9, a); SFX.arc(.4, a); }]);
    events.push([END_AT + 1.4, a => [329.63, 493.88, 659.25, 987.77].forEach((f, k) => bell(a + k * .09, f, .12))]);
    const blip = (at, f, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 1.5, at + .05); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + .14); o.connect(g); g.connect(out); o.start(at); o.stop(at + .16); };
    for (let k = 0; k < 7; k++) events.push([D.mark + k * .11, a => blip(a, k < 3 ? 1318.5 : 987.8, .09)]);
    [D.q, D.q + .4].forEach(x => events.push([x, a => { blip(a, 659.3, .12); blip(a + .07, 987.8, .08); }]));
    events.push([D.ans, a => { blip(a, 783.99, .12); blip(a + .08, 1174.7, .09); }]);
    events.push([D.sign, a => [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => bell(a + k * .05, f, .07))]);
    events.sort((a, b) => a[0] - b[0]);
    let base = 0, idx = 0, timer = 0, riser = false;
    return {
      start(elapsed) {
        base = ac.currentTime - elapsed; idx = events.findIndex(e => e[0] >= elapsed - .02); if (idx < 0) idx = events.length;
        out.gain.cancelScheduledValues(ac.currentTime); out.gain.setValueAtTime(.0001, ac.currentTime); out.gain.exponentialRampToValueAtTime(.8, ac.currentTime + .3);
        if (!riser && elapsed < SLAM_AT) { riser = true; sweep(ac.currentTime, Math.max(1, END_AT - elapsed), 150, 6000, .2); }
        clearInterval(timer); timer = setInterval(() => { const now = ac.currentTime + .12; while (idx < events.length && base + events[idx][0] <= now) { const at = Math.max(ac.currentTime, base + events[idx][0]); try { events[idx][1](at); } catch (e) {} idx++; } if (idx >= events.length) clearInterval(timer); }, 25);
      },
      fade(sec) { clearInterval(timer); try { out.gain.cancelScheduledValues(ac.currentTime); out.gain.setValueAtTime(Math.max(.0001, out.gain.value), ac.currentTime); out.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + (sec || 2)); drone.gain.setTargetAtTime(0, ac.currentTime, .6); } catch (e) {} }
    };
  }

  // ---------- the tour: photos hung in CSS-3D space, the camera glides photo -> photo ----------
  // First pass = the ad (kinetic words, score, stat slam, the brand written); then the SAME tour keeps
  // running slower behind the hero copy. A neon "brief thread" is stitched through every photo visited.
  const TAGS = [['u', 'Unclear', '“need a website, something modern”'], ['u', 'Unclear', '“जल्दी चाहिए” · but no date'], ['m', 'Contradiction', '“40 ஆயிரம்” … then “30 ஆயிரம்”'],
    ['m', 'Scope creep', '“also a blog… and maybe an app?”'], ['m', 'Rework', '“that’s not what I asked for”'], ['q', 'BriefReady', 'Paste the message as it came'],
    ['c', 'Confirmed', '“Order online” · quoted word for word'], ['q', 'Question sent', '“Who provides the photos?”'], ['c', 'Signed', 'Both sides · fingerprint 3f9a…c21'], ['c', 'Ready', 'Build exactly what was agreed']];
  const EIO = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function run(opts) {
    const tour = document.getElementById('home');
    const replay = /[?&]ad=1/.test(location.search) || location.hash === '#ad';
    let seen = false; try { seen = sessionStorage.getItem('ss_ad') === '1'; } catch (e) {}
    const skipAd = RM || (seen && !replay);
    const world = el('div', { class: 'world', 'aria-hidden': 'true' }), thread = el('canvas', { class: 'thread', 'aria-hidden': 'true' }), tg = thread.getContext('2d');
    const word = el('div', { class: 'kword', 'aria-live': 'off' }), credit = el('a', { class: 'credit mono', target: '_blank', rel: 'noopener' });
    const skip = el('button', { class: 'adskip mono', type: 'button', 'data-i18n': 'ad_skip', text: t('ad_skip') });
    const sound = el('button', { class: 'adsound mono', type: 'button' }, el('span', { 'data-i18n': 'ad_sound', text: t('ad_sound') }));
    const langSel = el('select', { class: 'lang adlang', 'aria-label': 'Language' }); root.I18N.bindSelect(langSel);
    const slam = el('div', { class: 'slam' }), end = document.getElementById('endcard');
    const adUI = el('div', { class: 'adui' }, slam, skip, sound, langSel, el('div', { class: 'lbox top' }), el('div', { class: 'lbox bot' }), el('div', { class: 'grain' }));
    tour.prepend(world, thread); tour.append(word, credit, adUI);
    let shots = [], items = [], W = innerWidth, H = innerHeight, t0 = 0, mode = skipAd ? 'loop' : 'ad', score = null, sounding = false, finished = false, bench = null, curWord = -1, lastCap = -1;
    const PERSP = 1000, cam = { x: 0, y: 0, z: 0, ry: 0, rx: 0 };
    function build() {
      world.textContent = '';
      items = shots.map((s, i) => {
        const n = s.node, img = n.tagName === 'CANVAS' ? el('img', { alt: '', src: n.toDataURL('image/jpeg', .82) }) : n; img.draggable = false; img.decoding = 'async';
        const [st, lab, q] = TAGS[i % TAGS.length];
        const tag = el('figcaption', { class: 'ptag ' + st }, el('i'), el('b', { text: String(i + 1).padStart(2, '0') + ' · ' + lab }), el('span', { text: q }));
        const fig = el('figure', { class: 'ph' }, img, tag); world.appendChild(fig);
        return { fig, op: 0, shown: true, i };
      });
      layout();
    }
    const RAD = Math.PI / 180; let RR = 0, STEP = 36;
    function layout() {   // the photos stand in a ring, facing its centre; the camera travels round the inside
      W = tour.clientWidth || innerWidth; H = tour.clientHeight || innerHeight; const n = items.length || 10; STEP = 360 / n;
      RR = W * 1.2 * 1.16 * n / (2 * Math.PI);
      items.forEach((it, i) => {
        const a = i * STEP; it.a = a; it.ry = -a; it.x = RR * Math.sin(a * RAD); it.z = -RR * Math.cos(a * RAD); it.y = Math.sin(i * 1.7) * H * .06;
        Object.assign(it.fig.style, { width: W * 1.2 + 'px', height: H * 1.2 + 'px', marginLeft: -W * .6 + 'px', marginTop: -H * .6 + 'px', transform: `translate3d(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px,${it.z.toFixed(1)}px) rotateY(${it.ry}deg)` });
        it.ax = W * .26; it.ay = -H * .3;   // where the thread pins into the photo (the tag dot)
      });
      const dpr = Math.min(1.5, devicePixelRatio || 1); thread.width = W * dpr; thread.height = H * dpr; tg.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    addEventListener('resize', () => { if (items.length) { layout(); } });
    const at = (ang, r, y) => ({ x: r * Math.sin(ang * RAD), y, z: -r * Math.cos(ang * RAD), ry: -ang, rx: 0 });
    const pose = (i, push = 0, drift = 0) => { const it = items[i]; return Object.assign(at(it.a + drift * 1.1, RR - W * (.03 + .065 * (1 - push)), it.y), { ang: it.a + drift * 1.1 }); };
    const OV = { x: -.3, y: -3.9, z: 1.6, rx: -30 };
    const over = () => ({ x: OV.x * W, y: OV.y * H, z: OV.z * RR, ry: 0, rx: OV.rx, ang: 0 });
    const mix = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, ry: a.ry + (b.ry - a.ry) * u, rx: a.rx + (b.rx - a.rx) * u });
    function glideRing(i, u) {   // shortest way round the ring, pulling in towards the centre mid-way so the neighbours show
      const from = pose((i - 1 + items.length) % items.length, 1, 1), to = pose(i, 0, -1); let d = to.ang - from.ang; d = ((d % 360) + 540) % 360 - 180;
      const ang = from.ang + d * u, r = (RR - W * .06) - Math.sin(Math.PI * u) * RR * .32; return at(ang, r, from.y + (to.y - from.y) * u - Math.sin(Math.PI * u) * H * .08);
    }
    function apply() { world.style.transform = `rotateX(${cam.rx.toFixed(3)}deg) rotateY(${(-cam.ry).toFixed(3)}deg) translate3d(${(-cam.x).toFixed(1)}px,${(-cam.y).toFixed(1)}px,${(-cam.z).toFixed(1)}px)`; }
    function depth(it) { const th = -cam.ry * RAD, q = { x: it.x - cam.x, z: it.z - cam.z }; const z1 = -q.x * Math.sin(th) + q.z * Math.cos(th); const facing = Math.cos((it.ry - cam.ry) * RAD); return { z1, facing }; }
    function vis(i, glideDone, all) {
      items.forEach((it, k) => {
        const d = depth(it), hidden = d.z1 > -W * .02 || (!all && d.facing < .05);
        const near = Math.min(Math.abs(k - i), items.length - Math.abs(k - i));
        const tgt = hidden ? 0 : all ? .92 : near === 0 ? 1 : near === 1 ? .6 : 0;   // only the photo and its neighbours stay composited
        it.op += (tgt - it.op) * (mode === 'loop' ? .22 : .16);
        const show = it.op >= .02; if (show !== it.shown) { it.shown = show; it.fig.style.display = show ? '' : 'none'; }
        if (show) { const o = it.op.toFixed(2); if (it._o !== o) { it.fig.style.opacity = o; it._o = o; } }
        it.fig.classList.toggle('on', !all && k === i && glideDone);
      });
    }
    function sample(i, local, glide, fromOver) {   // camera for shot i: glide round the ring from the previous photo, then push in and hold
      const arrive = pose(i, 0, -1), hold = pose(i, 1, 1);
      if (local < glide) { const u = EIO(local / glide); Object.assign(cam, fromOver ? mix(over(), arrive, u) : glideRing(i, u)); }
      else Object.assign(cam, mix(arrive, hold, EIO((local - glide) / (1 - glide))));
      apply(); vis(i, local >= glide * .75); drawThread(i, local < glide ? EIO(local / glide) : 1, false);
    }
    function overview(u, from) {   // rise above the ring: the God's-eye view of the whole story
      const k = from == null ? items.length - 1 : from; Object.assign(cam, mix(pose(k, 1, 1), over(), EIO(u))); apply(); vis(k, false, u > .35); drawThread(k, 1, u > .35);
    }
    function project(it) {
      const th = -cam.ry * RAD, c = Math.cos(th), sn = Math.sin(th), ax = cam.rx * RAD;
      const lp = mode === 'loop' && W > 900, pax = lp ? W * .391 : it.ax, pay = lp ? H * .444 : it.ay;   // hero: the tag drops below the word sorter (see .tour.looping .ptag)
      const rx = it.ry * RAD, px = it.x + pax * Math.cos(rx), pz = it.z - pax * Math.sin(rx);
      const qx = px - cam.x, qy = it.y + pay - cam.y, qz = pz - cam.z;
      const x1 = qx * c + qz * sn, z1 = -qx * sn + qz * c, y2 = qy * Math.cos(ax) - z1 * Math.sin(ax), z2 = qy * Math.sin(ax) + z1 * Math.cos(ax);
      if (z2 > PERSP * .9) return null; const f = PERSP / (PERSP - z2); return { x: W / 2 + x1 * f, y: H / 2 + y2 * f, f };
    }
    function drawThread(i, u, all) {
      tg.clearRect(0, 0, W, H);
      const pts = []; for (let k = all ? 0 : Math.max(0, i - 4); k <= Math.min(items.length - 1, i + 1); k++) { const it = items[k]; if (!all && !it.shown && k !== i + 1) continue; const p = project(it); if (p) pts.push(Object.assign(p, { k })); }
      const done = pts.filter(p => p.k <= i), next = pts.find(p => p.k === i + 1); if (!done.length) return;
      const gr = tg.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#9b4dff'); gr.addColorStop(1, '#22e5ff');
      tg.beginPath(); tg.moveTo(done[0].x, done[0].y);
      for (let n = 1; n < done.length; n++) { const a = done[n - 1], b = done[n]; tg.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 70, b.x, b.y); }
      if (all && done.length > 2) { const a = done[done.length - 1], b = done[0]; tg.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 70, b.x, b.y); }
      const lastP = done[done.length - 1]; let hx = lastP.x, hy = lastP.y;
      if (next && u < 1 && !all) { hx = lastP.x + (next.x - lastP.x) * u; hy = lastP.y + (next.y - lastP.y) * u - Math.sin(Math.PI * u) * 70; tg.lineTo(hx, hy); }
      tg.lineCap = tg.lineJoin = 'round'; tg.strokeStyle = 'rgba(155,77,255,.22)'; tg.lineWidth = 12; tg.stroke(); tg.strokeStyle = gr; tg.lineWidth = 3; tg.stroke();
      done.forEach(p => { tg.fillStyle = '#e6fdff'; tg.beginPath(); tg.arc(p.x, p.y, 3.5 * Math.min(1.4, p.f), 0, 7); tg.fill(); });
      tg.fillStyle = 'rgba(34,229,255,.22)'; tg.beginPath(); tg.arc(hx, hy, 16, 0, 7); tg.fill(); tg.fillStyle = '#22e5ff'; tg.beginPath(); tg.arc(hx, hy, 6, 0, 7); tg.fill();
    }
    const demo = Demo(); tour.append(demo.node);
    let wordTimer = 0;
    const MARK = i => i < 5 ? '<svg class="mk strike" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path d="M1 8 C 22 3, 48 10, 70 5 S 92 4, 99 6"/></svg>' : i === 5 ? '<i class="mk stamp" aria-hidden="true"></i>' : '<i class="mk hl" aria-hidden="true"></i>';
    function showWord(txt, accent, idx) {
      const old = word.firstChild; if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 220); }
      clearTimeout(wordTimer); wordTimer = setTimeout(() => {
        const w = el('span', { class: 'w' + (accent ? ' acc' : ''), text: txt }); if (idx != null) w.insertAdjacentHTML('beforeend', MARK(idx)); word.appendChild(w);
        requestAnimationFrame(() => { const max = innerWidth * .92; if (w.scrollWidth > max) w.style.fontSize = (parseFloat(getComputedStyle(w).fontSize) * max / w.scrollWidth) + 'px'; });
      }, old ? 200 : 0);
    }
    root.I18N.onChange(() => { if (mode === 'ad' && curWord >= 0) { word.textContent = ''; const c = curWord; curWord = -1; showWord(t('ad_w' + (c + 1)), c === NSHOT - 1, c); curWord = c; } if (bench) buildSlam(); });
    function layoutEnd() { try { const w1 = end.querySelector('.w1'), w2 = end.querySelector('.w2'), sv = end.querySelector('svg'); const x2 = 225 + w1.getComputedTextLength() + 6; w2.setAttribute('x', x2); sv.setAttribute('viewBox', '0 0 ' + Math.ceil(x2 + w2.getComputedTextLength() + 30) + ' 300'); } catch (e) {} }
    function buildSlam() {
      slam.textContent = '';
      [[bench.n, 'test requests'], [Object.keys(bench.langs).length, 'languages understood'], [bench.missingRecall, '% missing details caught'], [bench.conflictRecall, '% contradictions caught']]
        .forEach(([n, l], k) => slam.appendChild(el('div', { class: 'sl', style: '--d:' + (k * BEAT) + 's' }, el('b', { 'data-n': n, text: '0' }), el('span', { class: 'mono', text: l }))));
    }
    function countSlam() { slam.classList.add('on'); slam.querySelectorAll('b').forEach((b, k) => { const n = +b.dataset.n, s0 = performance.now() + k * BEAT * 1000; const tick = () => { const p = Math.min(1, Math.max(0, (performance.now() - s0) / 700)); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }); }
    let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; const d = visible ? '' : 'none'; world.style.display = d; thread.style.display = d; }, { threshold: 0 }).observe(tour);   // off screen, the 3D layers leave the compositor entirely
    let lastF = 0, endOn = false, slamOn = false;
    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden || !items.length) return;
      if (mode === 'loop') { if (!visible || now - lastF < 33) return; }
      lastF = now;
      try {
        const tt = (now - t0) / 1000;
        if (mode === 'ad') {
          if (tt >= HERO_AT) return finish();
          demo.set(tt); tour.classList.toggle('demo', demo.on);
          if (tt < SLAM_AT) {
            const i = Math.min(NSHOT - 1, Math.floor(tt / SHOT)), local = (tt - i * SHOT) / SHOT, glide = TRANS / SHOT;
            sample(i % items.length, local, glide, i === 0);
            if (local >= glide * .55 && curWord !== i) { curWord = i; showWord(t('ad_w' + (i + 1)), i === NSHOT - 1, i); setCredit(i); if (CUTS[i] === 'bolt' && opts.onShock) opts.onShock(); }
          } else {
            overview(Math.min(1, (tt - SLAM_AT) / SHOT));
            if (!slamOn) { slamOn = true; word.textContent = ''; countSlam(); }
            if (tt >= END_AT && !endOn) { endOn = true; slam.classList.remove('on'); layoutEnd(); end.classList.add('go'); setTimeout(() => end.classList.add('struck'), 2300); }
          }
        } else if (RM) { sample(0, 1, .3); }
        else {   // hero loop: 0..n-1 then the God's-eye overview, then back in to photo 0 - one continuous camera
          const per = 7, n = items.length, cyc = tt / per, k = Math.floor(cyc) % (n + 1), local = cyc - Math.floor(cyc);
          if (k < n) { sample(k, local, .3, k === 0); if (k !== lastCap) { lastCap = k; setCredit(k); if (opts.onCaption) opts.onCaption(shots[k].caption, k); } }
          else overview(EIO(Math.min(1, local / .55)));
        }
      } catch (e) { console.warn('[tour]', e); }
    }
    function setCredit(i) { const s = shots[i % shots.length]; credit.textContent = 'Photo · ' + s.credit; if (s.link) credit.href = s.link; else credit.removeAttribute('href'); }
    function enableSound() { if (sounding || mode !== 'ad') return; sounding = true; root.FX.setSound(true); score = Score(); if (score) score.start((performance.now() - t0) / 1000); sound.classList.add('hidden'); }
    function finish() {
      if (finished) return; finished = true; try { sessionStorage.setItem('ss_ad', '1'); } catch (e) {}
      if (score) score.fade(2.5);
      document.body.classList.remove('reel-ad'); document.body.classList.add('ad-done');
      tour.classList.add('looping'); tour.classList.remove('filming', 'demo'); word.textContent = ''; slam.classList.remove('on'); demo.node.remove();
      end.classList.add('leaving'); adUI.classList.add('leaving');
      // continue the same camera: start the loop from the God's-eye view, gliding into photo 0
      mode = 'loop'; t0 = performance.now() - 7 * items.length * 1000; lastCap = -1;
      setTimeout(() => { end.remove(); adUI.remove(); }, 900);
      if (opts.onHero) setTimeout(opts.onHero, 520);   // after the end card has faded, so the two never overlap
      removeEventListener('keydown', onKey); removeEventListener('wheel', onSkip); removeEventListener('touchmove', onSkip);
    }
    const onKey = e => { if (e.key === 'Escape' || e.key === 'PageDown' || e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); finish(); } else enableSound(); };
    const onSkip = () => { if (mode === 'ad') finish(); };
    skip.addEventListener('click', e => { e.stopPropagation(); finish(); });
    langSel.addEventListener('click', e => e.stopPropagation()); langSel.addEventListener('pointerdown', e => e.stopPropagation());
    tour.addEventListener('click', e => { if (mode !== 'ad' || e.target === langSel) return; if (sound.contains(e.target)) { enableSound(); return; } finish(); });
    (async () => {
      shots = await loadPhotos(); build();
      bench = root.SpecEngine.benchmark(); buildSlam(); if (opts.onBench) opts.onBench(bench);
      if (skipAd) { demo.node.remove(); end.remove(); adUI.remove(); document.body.classList.remove('reel-ad'); document.body.classList.add('ad-done'); tour.classList.add('looping'); finished = true; t0 = performance.now() - 7 * items.length * 1000; requestAnimationFrame(frame); if (opts.onHero) opts.onHero(); return; }
      tour.classList.add('filming');
      const go = () => {
        t0 = performance.now(); requestAnimationFrame(frame);
        addEventListener('keydown', onKey); addEventListener('wheel', onSkip, { passive: true }); addEventListener('touchmove', onSkip, { passive: true });
        try { if (navigator.userActivation && navigator.userActivation.hasBeenActive && root.FX.soundOn()) enableSound(); } catch (e) {}
      };
      if (document.body.classList.contains('done')) go(); else { const mo = new MutationObserver(() => { if (document.body.classList.contains('done')) { mo.disconnect(); go(); } }); mo.observe(document.body, { attributes: true }); }
    })();
    root.SSTourDbg = { OV, overview: u => { mode = 'dbg'; overview(u); }, cam, sample: (i, l) => { mode = 'dbg'; sample(i, l, .3); } };
    return { finish };
  }
  root.SSAd = { run, scene, NAMES, BPM };
})(window);
