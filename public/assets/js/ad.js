/* BriefReady ad intro — ~28 s camera-tour ad with themed cuts (lightning tear, charge scan,
 * energy wave, glide, dolly), one kinetic word per shot, a stat slam of REAL engine numbers,
 * the brand written stroke by stroke, then the reel keeps cycling slower behind the hero.
 * Original procedural score (WebAudio, no files) beat-synced to the cuts.               */
(function (root) {
  'use strict';
  const { el, SFX, ctx, store, RM } = root.FX; const t = k => root.I18N.t(k);
  const BPM = 114, BEAT = 60 / BPM, SHOT = 5 * BEAT, TRANS = 2 * BEAT, NSHOT = 10;
  const MZ_AD = 1.45, MZ_LOOP = 2.1; // God's-eye mosaic length (ad / hero loop)
  const SLAM_AT = NSHOT * SHOT, END_AT = SLAM_AT + SHOT, HERO_AT = END_AT + 5.2;
  const CUTS = ['bolt', 'scan', 'glide', 'wave', 'dolly', 'bolt', 'scan', 'wave', 'glide', 'bolt'];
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
      case 0: sky('#0b0520', '#1a0b3a'); clouds(40, '#4b2a8a55', 0, H * .5); bolt(W * .62, 0, H * .7, 4); glow(W * .62, H * .1, 300, '#9b4dff66'); skyline(H, '#07030f', true); break;
      case 1: sky('#12082a', '#06030f'); { const msgs = ['make it modern', 'ASAP pls!!', 'something simple', 'like Amazon but cheaper', 'add all features', 'budget? affordable', 'can it pop more', 'need it yesterday', 'etc etc', 'whatever you think']; for (let k = 0; k < 16; k++) bubble(r() * W * .8, r() * H * .85, 260 + r() * 240, 64 + r() * 20, ['#9b4dff', '#3b2a78', '#22a6c5', '#5a2bb0'][k % 4] + 'dd', msgs[k % msgs.length]); } glow(W / 2, H / 2, W * .6, '#00000088'); break;
      case 2: sky('#090614', '#120a26'); glow(W * .5, H * .55, 500, '#22e5ff33'); g.fillStyle = '#1c1538'; g.fillRect(W * .25, H * .35, W * .5, H * .36); g.fillStyle = '#0e0a1f'; g.fillRect(W * .27, H * .38, W * .46, H * .3); g.fillStyle = '#22e5ff'; for (let k = 0; k < 9; k++) { g.globalAlpha = .4 + r() * .5; g.fillRect(W * .3, H * .42 + k * 22, 80 + r() * 380, 8); } g.globalAlpha = 1; for (let k = 0; k < 14; k++) { g.save(); g.translate(r() * W, H * .6 + r() * H * .4); g.rotate((r() - .5) * .6); g.fillStyle = ['#ffc23d', '#ff3d6e', '#c084ff', '#8ff4ff'][k % 4]; g.fillRect(-45, -45, 90, 90); g.restore(); } break;
      case 3: sky('#05030c', '#140828'); for (let k = 0; k < 60; k++) { g.strokeStyle = ['#9b4dff', '#22e5ff', '#ff3d6e', '#ffc23d'][k % 4] + '99'; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(r() * W, r() * H); g.bezierCurveTo(r() * W, r() * H, r() * W, r() * H, r() * W, r() * H); g.stroke(); } break;
      case 4: sky('#030a14', '#0a1430'); clouds(30, '#22406b66', 0, H * .45); bolt(W * .35, 0, H * .8, 5); bolt(W * .7, 0, H * .55, 3); g.fillStyle = '#04101e'; g.fillRect(0, H * .78, W, H); for (let k = 0; k < 40; k++) { g.fillStyle = '#22e5ff' + Math.floor(20 + r() * 50).toString(16); g.fillRect(r() * W, H * .78 + r() * H * .2, 60 + r() * 200, 2); } break;
      case 5: sky('#061024', '#0a1a3a'); g.strokeStyle = '#22e5ff22'; g.lineWidth = 1; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } glow(W / 2, H / 2, 360, '#9b4dff66'); g.strokeStyle = '#8ff4ff'; g.lineWidth = 3; g.beginPath(); const cx = W / 2, cy = H / 2; g.moveTo(cx, cy - 220); g.lineTo(cx + 150, cy); g.lineTo(cx, cy + 220); g.lineTo(cx - 150, cy); g.closePath(); g.moveTo(cx - 150, cy); g.lineTo(cx + 150, cy); g.moveTo(cx, cy - 220); g.lineTo(cx, cy + 220); g.stroke(); break;
      case 6: sky('#eae6f6', '#cfc6ea'); g.fillStyle = '#ffffff'; g.fillRect(W * .12, H * .12, W * .76, H * .66); g.strokeStyle = '#3b2a78'; g.lineWidth = 6; g.font = '700 64px Space Grotesk, sans-serif'; g.fillStyle = '#3b2a78'; ['How many pages?', 'Deadline?', 'Who writes content?', 'Budget?'].forEach((q, k) => { g.fillText(q, W * .17 + (k % 2) * W * .36, H * .3 + Math.floor(k / 2) * H * .22); }); g.strokeStyle = '#9b4dff'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(W * .15 + (k % 2) * W * .36, H * .28 + Math.floor(k / 2) * H * .22, 18, 0, 7); g.stroke(); } break;
      case 7: sky('#07141a', '#0b2228'); glow(W * .5, H * .5, 600, '#2bff9a22'); g.fillStyle = '#0f2a30'; g.fillRect(W * .3, H * .1, W * .4, H * .8); for (let k = 0; k < 7; k++) { const y = H * .2 + k * H * .1; g.strokeStyle = '#2bff9a'; g.lineWidth = 5; g.strokeRect(W * .34, y - 20, 32, 32); if (k < 5) { g.beginPath(); g.moveTo(W * .345, y - 4); g.lineTo(W * .355, y + 6); g.lineTo(W * .372, y - 14); g.stroke(); } g.fillStyle = '#cfe'; g.globalAlpha = .7; g.fillRect(W * .4, y - 8, 120 + r() * 220, 10); g.globalAlpha = 1; } break;
      case 8: sky('#05030c', '#0d0620'); { const cx = W * .45, cy = H * .5; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, cy - 4); g.lineTo(cx, cy); g.lineTo(0, cy + 4); g.fill(); const cols = ['#ff3d6e', '#ffc23d', '#2bff9a', '#22e5ff', '#9b4dff']; cols.forEach((col, k) => { g.fillStyle = col + 'cc'; g.beginPath(); g.moveTo(cx + 60, cy); g.lineTo(W, cy - 260 + k * 110); g.lineTo(W, cy - 200 + k * 110); g.fill(); }); g.fillStyle = '#c084ff44'; g.strokeStyle = '#e6fdff'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - 160); g.lineTo(cx + 140, cy + 100); g.lineTo(cx - 140, cy + 100); g.closePath(); g.fill(); g.stroke(); } break;
      default: sky('#1b0f3f', '#ff9fd0'); glow(W * .5, H * .95, 700, '#ffd27a88'); skyline(H, '#140a2c', false); clouds(16, '#ffffff22', 0, H * .4);
    }
    // film grain baked in
    const id = g.getImageData(0, 0, W, H), d = id.data; for (let k = 0; k < d.length; k += 4) { const n = (r() - .5) * 18; d[k] += n; d[k + 1] += n; d[k + 2] += n; } g.putImageData(id, 0, 0);
    return c;
  }
  const REMOTE = [['aSWSfexoRzk', 'Claudio Schwarz', 'A request arrives on the phone'], ['NzxpGa8lAh0', 'Ramiro Pianarosa', 'Storm over the city'], ['Sc3-m7imKoY', 'Vitaly Gariev', 'Guessing costs nights'], ['AmhxmYXwbZM', 'Paymo', 'Scope creeps, task by task'], ['wTWqROcQWg0', 'Baltasar Henderson', 'Chaos strikes'],
    ['sDWFII7EBkU', 'Makeen M.Alaa', 'Stop before you build'], ['W8FvUgCLO6U', 'Vitaly Gariev', 'Quote what was said'], ['CdTQI-Nh7J4', 'Vitaly Gariev', 'Clarify together'], ['piULICqeV5Y', 'Vitaly Gariev', 'Confirm the brief'], ['JYHtK0J4hsQ', 'Vitaly Gariev', 'Build what was agreed']];
  const ALTS = [[['M1yPeeHZ08w', 'Chirayu Trivedi']], [['70f4kJ5AeJc', 'Odalv'], ['JIVsTeBdSto', 'Dieter Pelz']], [['Ugki9Oo4bO0', 'Eugene Chystiakov']], [['eF_7yVmkZWQ', 'Compagnons'], ['PAYitTwkMwQ', 'Vitaly Gariev']], [['pMSWCQLQD6M', 'Erik Gazi'], ['39WuLVisPYU', 'Carrie Borden']],
    [['M1yPeeHZ08w', 'Chirayu Trivedi']], [['PaCrOFNNBz4', 'Avtar Singh']], [['BuD00MfwvFY', 'Walls.io'], ['KHpjeuaWOec', 'Sable Flow']], [['ynkz9cpyvzI', 'Vitaly Gariev']], [['6D7Up2DKipU', 'Vitaly Gariev'], ['ynkz9cpyvzI', 'Vitaly Gariev']]];
  const CDN = { 'Sc3-m7imKoY': 'photo-1758874573615-a4fa078b1980', 'Ugki9Oo4bO0': 'photo-1717490443119-76999cdf26e2', 'JYHtK0J4hsQ': 'photo-1758876202507-f789e0ab34e1', '6D7Up2DKipU': 'photo-1758876019523-efcda041410c' };
  const remoteURL = id => CDN[id] ? 'https://images.unsplash.com/' + CDN[id] + '?fm=jpg&q=80&w=1920&fit=crop' : 'https://unsplash.com/photos/' + id + '/download?force=true&w=1920';
  const NAMES = ['Storm over the city', 'Messages, no decisions', 'The late-night desk', 'Tangled scope', 'Strike', 'The blueprint', 'Questions, not guesses', 'Checklist', 'Prism: one request, clear parts', 'Clear sky'];

  async function loadPhotos() {
    // local photos (from others/fetch_briefready_photos.py, user photos first) → drawn scenes
    let list = [];
    try { const r = await fetch('assets/photos/manifest.json', { cache: 'no-store' }); if (r.ok) list = (await r.json()).sort((a, b) => (b.user ? 1 : 0) - (a.user ? 1 : 0)); } catch (e) {}
    const out = [];
    const decodeT = (img, ms) => Promise.race([img.decode(), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
    for (let i = 0; i < NSHOT; i++) {
      const p = list[i];
      if (p) { const img = new Image(); img.src = 'assets/photos/' + p.file; img.alt = p.title || ''; try { await img.decode(); out.push({ node: img, credit: (p.title || '') + ' — ' + (p.author || '') + ' · ' + (p.license || ''), link: p.url, caption: p.caption || NAMES[i] }); continue; } catch (e) {} }
      // not downloaded on disk → let the browser load the same free Unsplash photo directly
      const R = REMOTE[i]; let got = false; if (R && !RM && /^https?:/.test(location.protocol) && !/claude/.test(location.host)) for (const [rid, rwho] of [[R[0], R[1]]].concat(ALTS[i] || [])) { const img = new Image(); img.referrerPolicy = 'no-referrer'; img.src = remoteURL(rid); img.alt = R[2]; try { await decodeT(img, 6000); out.push({ node: img, credit: R[2] + ' — Photo by ' + rwho + ' on Unsplash · Unsplash License', link: 'https://unsplash.com/photos/' + rid, caption: R[2] }); got = true; break; } catch (e) {} }
      if (got) continue;
      const W = root.FX.LITE ? 1280 : 1920; out.push({ node: scene(i, W, Math.round(W * 9 / 16)), credit: 'Drawn scene (no photo downloaded) — BriefReady', caption: NAMES[i] });
    }
    return out;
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

  // ---------- reel ----------
  function run(opts) {
    const reel = document.getElementById('reel'); const heroBg = document.getElementById('heroBg');
    const replay = /[?&]ad=1/.test(location.search) || location.hash === '#ad';
    let seen = false; try { seen = sessionStorage.getItem('ss_ad') === '1'; } catch (e) {}
    const skipAd = RM || (seen && !replay);
    const stage = el('div', { class: 'stage' }); const A = el('div', { class: 'slide' }), B = el('div', { class: 'slide' }); stage.append(A, B);
    const boltC = el('canvas', { class: 'boltc', 'aria-hidden': 'true' }); const flash = el('div', { class: 'flash' }); const scanbar = el('div', { class: 'scanbar' }); const ring = el('div', { class: 'ring' });
    const word = el('div', { class: 'kword', 'aria-live': 'off' }); const credit = el('a', { class: 'credit mono', target: '_blank', rel: 'noopener' });
    const skip = el('button', { class: 'adskip mono', type: 'button', 'data-i18n': 'ad_skip', text: t('ad_skip') });
    const sound = el('button', { class: 'adsound mono', type: 'button' }, el('span', { 'data-i18n': 'ad_sound', text: t('ad_sound') }));
    const langSel = el('select', { class: 'lang adlang', 'aria-label': 'Language' }); root.I18N.bindSelect(langSel);
    const slam = el('div', { class: 'slam' }); const end = document.getElementById('endcard');
    reel.append(stage, boltC, scanbar, ring, flash, word, slam, credit, skip, sound, langSel, el('div', { class: 'lbox top' }), el('div', { class: 'lbox bot' }), el('div', { class: 'grain' }));
    const bg = boltC.getContext('2d'); const fit = () => { boltC.width = innerWidth; boltC.height = innerHeight; }; fit(); addEventListener('resize', fit);
    let shots = [], t0 = 0, mode = skipAd ? 'loop' : 'ad', cur = -1, lastFlash = -9, score = null, sounding = false, finished = false, frozen = false, bench = null;
    const layers = [A, B]; let front = 0; const st = [{ shot: -1, t: 0 }, { shot: -1, t: 0 }];
    function setShot(layer, i) { layer.textContent = ''; const n = shots[i].node; layer.appendChild(n.tagName === 'CANVAS' ? n : n); }
    function kb(i, p, z) { const m = MOVES[((i % MOVES.length) + MOVES.length) % MOVES.length]; const e = p < 0 ? 0 : p > 1 ? 1 : p * p * (3 - 2 * p); return { x: m[0] + (m[3] - m[0]) * e, y: m[1] + (m[4] - m[1]) * e, z: (m[2] + (m[5] - m[2]) * e) * (z || 1) }; }
    function boltPath(seed, w, h) { const r = root.FX.rng(seed); const pts = []; let x = w * (.3 + r() * .4); for (let y = -10; y <= h + 30; y += 40 + r() * 40) { pts.push([x, y]); x += (r() - .5) * 120; } return pts; }
    function drawBolt(pts, alpha, width) { bg.clearRect(0, 0, boltC.width, boltC.height); if (alpha <= 0) return; bg.save(); bg.globalAlpha = alpha; bg.strokeStyle = '#e6fdff'; bg.shadowColor = '#22e5ff'; bg.shadowBlur = 30; bg.lineWidth = width; bg.beginPath(); pts.forEach((p, k) => k ? bg.lineTo(p[0], p[1]) : bg.moveTo(p[0], p[1])); bg.stroke(); bg.lineWidth = width * .35; bg.strokeStyle = '#ffffff'; bg.stroke(); bg.restore(); }
    function doFlash(tt, v) { if (tt - lastFlash < 1.05) return; lastFlash = tt; flash.style.transition = 'none'; flash.style.opacity = v; requestAnimationFrame(() => { flash.style.transition = 'opacity .45s'; flash.style.opacity = 0; }); }
    let wordTimer = 0;
    function showWord(txt, accent) {
      const old = word.firstChild; if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 220); }
      clearTimeout(wordTimer); wordTimer = setTimeout(() => {
        const w = el('span', { class: 'w' + (accent ? ' acc' : '') , text: txt }); word.appendChild(w);
        w.style.fontSize = ''; requestAnimationFrame(() => { const max = innerWidth * .92; if (w.scrollWidth > max) w.style.fontSize = (parseFloat(getComputedStyle(w).fontSize) * max / w.scrollWidth) + 'px'; });
      }, old ? 200 : 0);
    }
    root.I18N.onChange(() => { if (mode === 'ad' && cur >= 0 && cur < NSHOT) { word.textContent = ''; showWord(t('ad_w' + (cur + 1)), cur === NSHOT - 1); } if (bench) buildSlam(); });

    function layoutEnd() { try { const w1 = end.querySelector('.w1'), w2 = end.querySelector('.w2'), sv = end.querySelector('svg'); const x2 = 225 + w1.getComputedTextLength() + 6; w2.setAttribute('x', x2); sv.setAttribute('viewBox', '0 0 ' + Math.ceil(x2 + w2.getComputedTextLength() + 30) + ' 300'); } catch (e) {} }
    function buildSlam() {
      slam.textContent = '';
      const items = [[bench.n, 'test briefs'], [bench.vagueRecall, '% vague-term recall'], [bench.missingRecall, '% missing-decision recall'], [Math.max(1, Math.round(bench.ms / bench.n)), 'ms per brief']];
      items.forEach(([n, l], k) => slam.appendChild(el('div', { class: 'sl', style: '--d:' + (k * BEAT) + 's' }, el('b', { 'data-n': n, text: '0' }), el('span', { class: 'mono', text: l }))));
    }
    function countSlam() { slam.classList.add('on'); slam.querySelectorAll('b').forEach((b, k) => { const n = +b.dataset.n, s0 = performance.now() + k * BEAT * 1000; const tick = () => { const p = Math.min(1, Math.max(0, (performance.now() - s0) / 600)); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); }; tick(); }); }

    // ---------- God's-eye mosaic: the photo splits into cards, the cards flip to other photos,
    // then the camera dives in 3D into one card, which becomes the next full-screen photo ----------
    const COLS = 5, ROWS = 5, PERSP = 1100;
    const wall = el('div', { class: 'wall', 'aria-hidden': 'true' }), plane = el('div', { class: 'plane' });
    // behind the cards: the real photos (current, then the next one), never an empty purple backdrop
    const wbgA = el('div', { class: 'wbg' }), wbgB = el('div', { class: 'wbg' }), wshade = el('div', { class: 'wshade' }); wall.append(wbgA, wbgB, wshade, plane);
    const tiles = []; for (let k = 0; k < COLS * ROWS; k++) { const te = el('div', { class: 'tile' }), f = el('div', { class: 'face front' }), b = el('div', { class: 'face back' }); te.append(f, b); plane.appendChild(te); tiles.push({ el: te, f, b }); }
    stage.appendChild(wall);
    const srcOf = sh => { if (!sh._url) { const n = sh.node; sh._url = n.tagName === 'CANVAS' ? n.toDataURL('image/jpeg', .82) : (n.currentSrc || n.src); sh._iw = n.naturalWidth || n.width || 1920; sh._ih = n.naturalHeight || n.height || 1080; } return sh._url; };
    function rectOf(idx, k, W, H) { const sh = shots[idx]; srcOf(sh); const sw = W * 1.08, shh = H * 1.08; const cx = W / 2 + k.x / 100 * sw, cy = H / 2 + k.y / 100 * shh, bw = sw * k.z, bh = shh * k.z; const sc = Math.max(bw / sh._iw, bh / sh._ih); const dw = sh._iw * sc, dh = sh._ih * sc; return { l: cx - dw / 2, t: cy - dh / 2, w: dw, h: dh }; }
    const E = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    const EIO = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    let MO = null;
    function buildMosaic(key, curIdx, nextIdx, kCur, kNext) {
      const W = stage.clientWidth || innerWidth, H = stage.clientHeight || innerHeight, r = root.FX.rng(700 + key);
      const g = Math.max(6, W * .007), gy = g * H / W, tw = (W - g * (COLS + 1)) / COLS, th = (H - gy * (ROWS + 1)) / ROWS;
      const tc = 1 + Math.floor(r() * 3), tr = 1 + Math.floor(r() * 3), target = tr * COLS + tc;   // an inner card, so the dive travels
      const a = rectOf(curIdx, kCur, W, H), b = rectOf(nextIdx, kNext, W, H), f = tw / W, curU = srcOf(shots[curIdx]);
      tiles.forEach((tl, k) => {
        const c = k % COLS, rw = Math.floor(k / COLS); tl.c = c; tl.rw = rw; tl.isT = k === target;
        tl.f.style.backgroundImage = 'url("' + curU + '")'; tl.f.style.backgroundSize = a.w + 'px ' + a.h + 'px';
        if (tl.isT) { tl.b.style.backgroundImage = 'url("' + srcOf(shots[nextIdx]) + '")'; tl.b.style.backgroundSize = (b.w * f) + 'px ' + (b.h * f) + 'px'; tl.b.style.backgroundPosition = (b.l * f) + 'px ' + (b.t * f) + 'px'; }
        else { const o = (nextIdx + 1 + Math.floor(r() * Math.max(1, shots.length - 1))) % shots.length; tl.b.style.backgroundImage = 'url("' + srcOf(shots[o === curIdx && shots.length > 2 ? (o + 1) % shots.length : o]) + '")'; tl.b.style.backgroundSize = 'cover'; tl.b.style.backgroundPosition = '50% 50%'; }
        tl.rz = -(60 + r() * 260); tl.rx = (r() - .5) * 18; tl.ry = (r() - .5) * 18; tl.delay = Math.hypot(c - tc, rw - tr) / 4.25 * .2;
        tl.el.classList.toggle('tgt', tl.isT);
      });
      const setBg = (n, u, r0) => { n.style.backgroundImage = 'url("' + u + '")'; n.style.backgroundSize = r0.w + 'px ' + r0.h + 'px'; n.style.backgroundPosition = r0.l + 'px ' + r0.t + 'px'; };
      setBg(wbgA, curU, a); setBg(wbgB, srcOf(shots[nextIdx]), b);
      MO = { key, W, H, g, gy, a, tw, th, target, tc, tr };
      const sc = W / tw; MO.z = PERSP * (1 - 1 / sc); wall.style.display = 'block';
    }
    function drawMosaic(q) {
      const { W, H, g, gy, a, tw, th, tc, tr } = MO;
      const s1 = E(q / .22), d = EIO((q - .58) / .42);
      wbgA.style.opacity = String(1 - d); wbgB.style.opacity = String(d); wshade.style.opacity = String(.62 * s1 * (1 - d));
      // cards separate: the gap opens from 0 to its full width
      const gg = g * s1, ggy = gy * s1, cw = (W - gg * (COLS + 1)) / COLS, ch = (H - ggy * (ROWS + 1)) / ROWS;
      const tx = gg + tc * (cw + gg), ty = ggy + tr * (ch + ggy);
      const ox = (tx + cw / 2 - W / 2) * d, oy = (ty + ch / 2 - H / 2) * d, tilt = 8 * s1 * (1 - d), pull = 1 - .09 * s1 * (1 - d);
      plane.style.transform = 'translate3d(' + (-ox) + 'px,' + (-oy) + 'px,' + (MO.z * d) + 'px) rotateX(' + tilt + 'deg) rotateY(' + (-tilt * .6) + 'deg) scale(' + pull + ')';
      tiles.forEach(tl => {
        const x = gg + tl.c * (cw + gg), y = ggy + tl.rw * (ch + ggy); const st = tl.el.style;
        st.left = x + 'px'; st.top = y + 'px'; st.width = cw + 'px'; st.height = ch + 'px';
        tl.f.style.backgroundPosition = (a.l - x) + 'px ' + (a.t - y) + 'px';
        const fl = E((q - .18 - tl.delay) / .26), keep = tl.isT ? 1 - d : 1;
        st.transform = 'translateZ(' + (tl.rz * s1 * keep * (1 - fl * .35)) + 'px) rotateX(' + (tl.rx * s1 * keep) + 'deg) rotateY(' + (tl.ry * s1 * keep + 180 * fl) + 'deg)';
        const op = tl.isT ? '1' : String(1 - E((d - .45) / .5)); tl.f.style.opacity = tl.b.style.opacity = op;
      });
    }

    function frame(now) {
      if (finished && mode === 'ad') return;
      const tt = (now - t0) / 1000;
      if (mode === 'ad') {
        if (tt >= HERO_AT) return finish();
        if (tt >= END_AT && !end.classList.contains('go')) { slam.classList.remove('on'); word.textContent = ''; layoutEnd(); end.classList.add('go'); setTimeout(() => { const r = end.querySelector('.strikept'); if (r) { const b = r.getBoundingClientRect(); const pts = []; let x = b.left + b.width / 2 + 40, y = -10; while (y < b.top + b.height / 2) { pts.push([x, y]); y += 30 + Math.random() * 30; x += (Math.random() - .5) * 50; } pts.push([b.left + b.width / 2, b.top + b.height / 2]); drawBolt(pts, 1, 5); doFlash(tt + 1.15, .55); setTimeout(() => drawBolt([], 0), 260); end.classList.add('struck'); } }, 1150); }
        if (tt >= SLAM_AT && tt < END_AT && !slam.classList.contains('on')) { word.textContent = ''; countSlam(); }
      }
      const shotLen = mode === 'ad' ? SHOT : 6.2, trans = mode === 'ad' ? TRANS : 1.25;
      const ttl = mode === 'ad' ? tt : (now - t0) / 1000;
      let i = Math.floor(ttl / shotLen); if (mode === 'ad') i = Math.min(i, NSHOT - 1);
      const shotIdx = i % shots.length;
      if (i !== cur) { // new shot
        cur = i; front = 1 - front; const inL = layers[front], outL = layers[1 - front]; setShot(inL, shotIdx); st[front] = { shot: shotIdx, t: i * shotLen };
        inL.style.zIndex = 2; outL.style.zIndex = 1; inL.style.opacity = 1; inL.style.clipPath = 'none';
        const s = shots[shotIdx]; credit.textContent = s.credit; if (s.link) credit.href = s.link; else credit.removeAttribute('href');
        if (mode === 'ad') { showWord(t('ad_w' + (i + 1)), i === NSHOT - 1); inL._cut = CUTS[i]; inL._seed = 900 + i; if (CUTS[i] === 'bolt') { doFlash(tt, .5); if (opts.onShock) opts.onShock(); } }
        else { inL._cut = i % 2 ? 'glide' : 'dolly'; if (opts.onCaption) opts.onCaption(s.caption, shotIdx); }
      }
      const inL = layers[front], outL = layers[1 - front]; const local = ttl - st[front].t; const p = Math.min(1, local / trans); const e = p * p * (3 - 2 * p);
      const kIn = kb(st[front].shot, local / (shotLen + trans)), kOut = kb(st[1 - front].shot, (ttl - st[1 - front].t) / (shotLen + trans));
      let inX = 0, outX = 0, outZ = 1, inOp = 1, outOp = 1; const cut = RM ? (inL._cut || 'dolly') : 'none';
      inL.style.clipPath = 'none'; scanbar.style.opacity = 0; ring.style.opacity = 0;
      if (p < 1 && cur > 0) {
        if (cut === 'bolt') { const pts = boltPath(inL._seed, innerWidth, innerHeight); const wpx = e * innerWidth * 1.1; const L = pts.map(q => (q[0] - wpx) + 'px ' + q[1] + 'px'), Rr = pts.slice().reverse().map(q => (q[0] + wpx) + 'px ' + q[1] + 'px'); inL.style.clipPath = 'polygon(' + L.concat(Rr).join(',') + ')'; drawBolt(pts, Math.max(0, 1 - p * 3.5), 4); }
        else if (cut === 'scan') { inL.style.clipPath = 'inset(0 ' + ((1 - e) * 100).toFixed(2) + '% 0 0)'; scanbar.style.opacity = 1; scanbar.style.transform = 'translate3d(' + (e * innerWidth) + 'px,0,0)'; }
        else if (cut === 'wave') { inL.style.clipPath = 'circle(' + (e * 75).toFixed(2) + '% at 50% 50%)'; ring.style.opacity = 1 - p; ring.style.transform = 'translate(-50%,-50%) scale(' + (.05 + e * 1.6) + ')'; }
        else if (cut === 'glide') { inX = (1 - e) * 100; outX = -e * 35; outOp = 1 - e * .5; }
        else if (cut === 'dolly') { inOp = e; outZ = 1 + e * .07; }
      } else if (mode === 'ad' && p >= 1) drawBolt([], 0);
      inL.style.opacity = inOp; outL.style.opacity = p >= 1 ? 0 : outOp;
      // the God's-eye mosaic takes over the last stretch of every shot
      const MZ = mode === 'ad' ? MZ_AD : MZ_LOOP, local0 = ttl - i * shotLen;
      const canM = !RM && shots.length > 1 && (mode !== 'ad' || i < NSHOT - 1) && local0 >= shotLen - MZ;
      if (canM) {
        if (!MO || MO.key !== i) { const nx = (i + 1) % shots.length; buildMosaic(i, shotIdx, nx, kb(shotIdx, (shotLen - MZ) / (shotLen + trans)), kb(nx, 0)); }
        drawMosaic((local0 - (shotLen - MZ)) / MZ); inL.style.visibility = outL.style.visibility = 'hidden';
      } else { if (MO) { wall.style.display = 'none'; MO = null; } inL.style.visibility = outL.style.visibility = ''; }
      inL.style.transform = 'translate3d(' + (inX + kIn.x) + '%,' + kIn.y + '%,0) scale(' + kIn.z + ')';
      outL.style.transform = 'translate3d(' + (outX + kOut.x) + '%,' + kOut.y + '%,0) scale(' + (kOut.z * outZ) + ')';
      if (!frozen) requestAnimationFrame(frame);
    }

    function enableSound() { if (sounding || mode !== 'ad') return; sounding = true; root.FX.setSound(true); score = Score(); if (score) score.start((performance.now() - t0) / 1000); sound.classList.add('hidden'); }
    function finish() {
      if (finished) return; finished = true; try { sessionStorage.setItem('ss_ad', '1'); } catch (e) {}
      if (score) score.fade(2.5); drawBolt([], 0);
      document.body.classList.remove('reel-ad'); document.body.classList.add('ad-done');
      reel.classList.add('leaving'); end.classList.add('leaving');
      setTimeout(() => { heroBg.appendChild(stage); reel.remove(); end.remove(); mode = 'loop'; cur = -1; t0 = performance.now(); frozen = false; requestAnimationFrame(frame); if (opts.onHero) opts.onHero(); }, RM ? 0 : 700);
      removeEventListener('keydown', onKey); removeEventListener('wheel', onSkip); removeEventListener('touchmove', onSkip);
    }
    const onKey = e => { if (e.key === 'Escape' || e.key === 'PageDown' || e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); finish(); } else enableSound(); };
    const onSkip = () => { if (mode === 'ad') finish(); };
    skip.addEventListener('click', e => { e.stopPropagation(); finish(); });
    langSel.addEventListener('click', e => e.stopPropagation()); langSel.addEventListener('pointerdown', e => e.stopPropagation());
    // any click on the ad skips it (judges reach the product fast); only the 'Tap for sound' chip turns sound on
    reel.addEventListener('click', e => { if (e.target === langSel) return; if (sound.contains(e.target)) { enableSound(); return; } finish(); });

    // freeze the loop while scrolling / when the hero is off screen
    let st2 = 0; addEventListener('scroll', () => { if (mode !== 'loop') return; frozen = true; clearTimeout(st2); st2 = setTimeout(() => { if (scrollY < innerHeight * 1.1) { frozen = false; t0 += 0; requestAnimationFrame(frame); } }, 300); }, { passive: true });

    (async () => {
      shots = await loadPhotos();
      bench = root.SpecEngine.benchmark(); buildSlam(); if (opts.onBench) opts.onBench(bench);
      if (skipAd) { reel.remove(); end.remove(); document.body.classList.remove('reel-ad'); document.body.classList.add('ad-done'); heroBg.appendChild(stage); mode = 'loop'; finished = true; t0 = performance.now(); requestAnimationFrame(frame); if (opts.onHero) opts.onHero(true); return; }
      const go = () => {
        t0 = performance.now(); requestAnimationFrame(frame);
        addEventListener('keydown', onKey); addEventListener('wheel', onSkip, { passive: true }); addEventListener('touchmove', onSkip, { passive: true });
        try { if (navigator.userActivation && navigator.userActivation.hasBeenActive && root.FX.soundOn()) enableSound(); } catch (e) {}
      };
      if (document.body.classList.contains('done')) go(); else { const mo = new MutationObserver(() => { if (document.body.classList.contains('done')) { mo.disconnect(); go(); } }); mo.observe(document.body, { attributes: true }); setTimeout(() => { if (!t0) { mo.disconnect(); go(); } }, 6000); }
    })();
    return { finish };
  }
  root.SSAd = { run, scene, NAMES, BPM };
})(window);
