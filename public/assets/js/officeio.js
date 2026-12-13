/* BriefReady office I/O — no libraries.
 * readFile(file)      : a client's request from .docx / .pdf (text-based) / text files → plain text.
 * docxFromHTML(html)  : any BriefReady document (brief, proposal, change log, sign-off) → a real Word .docx.
 * Uses the browser's built-in DecompressionStream for zip/PDF streams and a tiny store-only zip writer. */
(function (root) {
  'use strict';
  class ReadError extends Error {}
  const fail = m => { throw new ReadError(m); };

  // ---------- shared ----------
  async function inflate(bytes, fmt) {
    // tolerant: keeps everything decoded before any trailing-junk error
    const ds = new DecompressionStream(fmt); const w = ds.writable.getWriter(); const r = ds.readable.getReader();
    w.write(bytes).catch(() => {}); w.close().catch(() => {});
    const parts = []; let n = 0;
    try { for (;;) { const { value, done } = await r.read(); if (done) break; parts.push(value); n += value.length; } } catch (e) { if (!n) throw e; }
    const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
  }
  const latin1 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; };
  const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ' };
  const unent = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] != null ? ENT[e] : m));

  // ---------- zip reader ----------
  async function unzip(bytes, want) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let e = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65600); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) fail('This Word file looks damaged — open it and save it again, or paste the text.');
    let p = dv.getUint32(e + 16, true); const count = dv.getUint16(e + 10, true); const out = {};
    for (let k = 0; k < count && dv.getUint32(p, true) === 0x02014b50; k++) {
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      if (!want.test(name)) continue;
      const ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true); const data = bytes.subarray(ds, ds + csize);
      out[name] = method === 0 ? data : method === 8 ? await inflate(data, 'deflate-raw') : null;
    }
    return out;
  }
  async function readDocx(bytes) {
    const f = await unzip(bytes, /^word\/(document|footnotes)\.xml$/);
    if (!f['word/document.xml']) fail('No text found in this Word file.');
    const xml = new TextDecoder().decode(f['word/document.xml']);
    const body = xml.replace(/<w:tr[ >][\s\S]*?<\/w:tr>/g, row => { let k = 0; return row.replace(/<\/w:p>\s*<\/w:tc>/g, () => k++ ? '\u0001, \u0002' : '\u0001: \u0002').replace(/<\/w:p>/g, ' '); }).replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<\/w:tc>/g, '').replace(/<\/w:tr>/g, '\n')
      .replace(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g, (m, t) => '\u0001' + t + '\u0002').replace(/<[^>]+>/g, '');
    let text = ''; let inT = false;
    for (const ch of body) { if (ch === '\u0001') inT = true; else if (ch === '\u0002') inT = false; else if (inT || ch === '\n' || ch === '\t') text += ch; }
    return unent(text).replace(/(?:: |, )\n/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  // ---------- PDF reader (text-based PDFs) ----------
  function balanced(s, i, open, close) { let d = 0; for (let j = i; j < s.length; j++) { if (s.startsWith(open, j)) { d++; j += open.length - 1; } else if (s.startsWith(close, j)) { d--; j += close.length - 1; if (!d) return s.slice(i, j + 1); } } return s.slice(i); }
  async function readPdf(bytes) {
    const s = latin1(bytes);
    if (!s.startsWith('%PDF')) fail('This file is not a PDF.');
    if (/\/Encrypt\s+\d+\s+\d+\s+R|\/Encrypt\s*<</.test(s)) fail('This PDF is password-protected — remove the password or paste the text.');
    const objs = {}; const re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
    while ((m = re.exec(s))) {
      const start = re.lastIndex; let end = s.indexOf('endobj', start); if (end < 0) end = s.length;
      let body = s.slice(start, end); const o = { dict: body };
      const si = body.search(/\bstream\r?\n/);
      if (si >= 0) {
        const ds = start + si + (body[si + 6] === '\r' ? 8 : 7); let de = s.indexOf('endstream', ds); if (de < 0) de = end;
        let e2 = de; if (s[e2 - 1] === '\n') e2--; if (s[e2 - 1] === '\r') e2--;
        o.dict = body.slice(0, si); o.raw = bytes.subarray(ds, e2);
        if (de > end) { end = s.indexOf('endobj', de); re.lastIndex = end < 0 ? s.length : end; }
      }
      objs[+m[1]] = o;
    }
    const data = async o => {
      if (!o || !o.raw) return null; if (o.dec !== undefined) return o.dec;
      if (/\/(DCTDecode|JPXDecode|CCITTFaxDecode|JBIG2Decode)/.test(o.dict)) return (o.dec = null);
      if (/\/FlateDecode/.test(o.dict)) { try { o.dec = latin1(await inflate(o.raw, 'deflate')); } catch (e) { try { o.dec = latin1(await inflate(o.raw.subarray(2), 'deflate-raw')); } catch (e2) { o.dec = null; } } }
      else o.dec = /\/Filter/.test(o.dict) ? null : latin1(o.raw);
      return o.dec;
    };
    // objects packed inside object streams
    for (const k of Object.keys(objs)) {
      const o = objs[k]; if (!/\/Type\s*\/ObjStm/.test(o.dict)) continue; const c = await data(o); if (!c) continue;
      const n = +(o.dict.match(/\/N\s+(\d+)/) || [])[1], first = +(o.dict.match(/\/First\s+(\d+)/) || [])[1]; const nums = c.slice(0, first).trim().split(/\s+/).map(Number);
      for (let i = 0; i < n; i++) { const num = nums[2 * i], off = nums[2 * i + 1], nx = i + 1 < n ? nums[2 * i + 3] : c.length - first; if (!objs[num]) objs[num] = { dict: c.slice(first + off, first + nx) }; }
    }
    const ref = str => { const r = /^\s*(\d+)\s+\d+\s+R/.exec(str); return r ? objs[+r[1]] : null; };
    const key = (dict, k) => {
      const r = new RegExp('/' + k + '(?![A-Za-z0-9])\\s*').exec(dict || ''); if (!r) return null; const i = r.index + r[0].length; const rest = dict.slice(i);
      if (rest.startsWith('<<')) return balanced(dict, i, '<<', '>>'); if (rest.startsWith('[')) return balanced(dict, i, '[', ']');
      const o = ref(rest); if (o) return o; const v = /^[^\s/<>\[\]]*|^\/[^\s/<>\[\]]+/.exec(rest); return v ? v[0] : null;
    };
    const dictOf = v => v == null ? '' : typeof v === 'string' ? v : v.dict;
    const refsIn = str => [...String(str).matchAll(/(\d+)\s+\d+\s+R/g)].map(x => objs[+x[1]]).filter(Boolean);
    // pages in reading order
    const pages = [];
    const cat = Object.values(objs).find(o => /\/Type\s*\/Catalog/.test(o.dict));
    const walk = (node, res, depth) => {
      if (!node || depth > 40) return; const d = node.dict; const r = key(d, 'Resources'); const rs = r == null ? res : dictOf(r);
      if (/\/Type\s*\/Pages/.test(d)) { for (const k of refsIn(dictOf(key(d, 'Kids')))) walk(k, rs, depth + 1); } else pages.push({ o: node, res: rs });
    };
    if (cat) walk(key(cat.dict, 'Pages'), '', 0);
    if (!pages.length) Object.keys(objs).sort((a, b) => a - b).forEach(k => { if (/\/Type\s*\/Page(?![s\w])/.test(objs[k].dict)) pages.push({ o: objs[k], res: dictOf(key(objs[k].dict, 'Resources')) }); });
    const fontCache = new Map();
    async function font(res, name) {
      const fd = dictOf(key(res, 'Font')); const fo = key(fd, name.replace(/^\//, '')); const fdict = dictOf(fo);
      if (fontCache.has(fdict)) return fontCache.get(fdict);
      const f = { two: /\/Subtype\s*\/Type0/.test(fdict), map: null, w: 1, wd: new Map(), dw: 500 };
      const nums = v => (dictOf(v).match(/[-\d.]+/g) || []).map(Number);
      if (f.two) {
        f.dw = 1000; const df = key(fdict, 'DescendantFonts'); const d0 = df ? (typeof df === 'string' ? refsIn(df)[0] : df) : null; const dd = d0 ? d0.dict : '';
        const dw = /\/DW\s+(\d+)/.exec(dd); if (dw) f.dw = +dw[1];
        const W = key(dd, 'W'); if (W) { const toks = [...dictOf(W).replace(/^\[|\]$/g, '').matchAll(/\[([^\]]*)\]|(-?[\d.]+)/g)]; for (let k = 0; k < toks.length;) { const c0 = +toks[k][2]; const nx = toks[k + 1]; if (!nx) break; if (nx[1] != null) { nx[1].trim().split(/\s+/).filter(Boolean).forEach((w, j) => f.wd.set(c0 + j, +w)); k += 2; } else { const c1 = +nx[2], w = +(toks[k + 2] || [])[2]; for (let c = c0; c <= c1 && c - c0 < 65536; c++) f.wd.set(c, w); k += 3; } } }
      } else { const fc = +((/\/FirstChar\s+(\d+)/.exec(fdict) || [])[1] || 0); const ws = key(fdict, 'Widths'); if (ws) nums(ws).forEach((w, j) => f.wd.set(fc + j, w)); }
      const tu = key(fdict, 'ToUnicode'); const cm = tu && typeof tu !== 'string' ? await data(tu) : null;
      if (cm) {
        f.map = new Map(); const csr = /begincodespacerange\s*<([0-9a-fA-F]+)>/.exec(cm); f.w = csr ? csr[1].length / 2 : (f.two ? 2 : 1);
        const u16 = h => { h = h.replace(/\s/g, ''); let out = ''; for (let i = 0; i + 4 <= h.length; i += 4) out += String.fromCharCode(parseInt(h.slice(i, i + 4), 16)); return out; };
        for (const b of cm.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const x of b[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g)) f.map.set(parseInt(x[1], 16), u16(x[2]));
        for (const b of cm.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const x of b[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g)) {
          const lo = parseInt(x[1], 16), hi = parseInt(x[2], 16); if (hi - lo > 65535) continue;
          if (x[3][0] === '[') { const arr = [...x[3].matchAll(/<([0-9a-fA-F]*)>/g)]; for (let c = lo; c <= hi && c - lo < arr.length; c++) f.map.set(c, u16(arr[c - lo][1])); }
          else { const base = x[3].slice(1, -1); const last = parseInt(base.slice(-4), 16); for (let c = lo; c <= hi; c++) f.map.set(c, u16(base.slice(0, -4)) + String.fromCharCode(last + c - lo)); }
        }
      } else f.w = f.two ? 2 : 1;
      fontCache.set(fdict, f); return f;
    }
    const decodeStr = (bytesStr, f) => {
      if (!f) return { t: bytesStr, codes: [...bytesStr].map(ch => ch.charCodeAt(0)) }; let out = ''; const codes = [];
      for (let i = 0; i + f.w <= bytesStr.length; i += f.w) { let c = 0; for (let j = 0; j < f.w; j++) c = c * 256 + bytesStr.charCodeAt(i + j); codes.push(c); out += f.map ? (f.map.has(c) ? f.map.get(c) : (f.w === 1 ? String.fromCharCode(c) : '')) : (f.w === 1 ? String.fromCharCode(c) : ''); }
      return { t: out, codes };
    };
    const lit = (c, i) => { let d = 0, out = ''; for (let j = i; j < c.length; j++) { const ch = c[j]; if (ch === '\\') { const n = c[++j]; const E = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }; if (E[n]) out += E[n]; else if (/[0-7]/.test(n)) { let o = n; while (o.length < 3 && /[0-7]/.test(c[j + 1])) o += c[++j]; out += String.fromCharCode(parseInt(o, 8) & 255); } else if (n === '\r') { if (c[j + 1] === '\n') j++; } else if (n !== '\n') out += n; continue; } if (ch === '(') { if (d++) out += ch; continue; } if (ch === ')') { if (--d === 0) return [out, j + 1]; out += ch; continue; } out += ch; } return [out, c.length]; };
    const hex = h => { h = h.replace(/[^0-9a-fA-F]/g, ''); if (h.length % 2) h += '0'; let o = ''; for (let i = 0; i < h.length; i += 2) o += String.fromCharCode(parseInt(h.slice(i, i + 2), 16)); return o; };
    const texts = [];
    for (const pg of pages.slice(0, 60)) {
      let c = ''; const cv = key(pg.o.dict, 'Contents');
      for (const co of cv == null ? [] : typeof cv === 'string' ? refsIn(cv) : [cv]) { const d = await data(co); if (d) c += d + '\n'; }
      let out = '', f = null, fs = 12, ops = [], i = 0; let Tc = 0, Tw = 0, Th = 1, TL = 0; let tm = [1, 0, 0, 1, 0, 0], tlm = [1, 0, 0, 1, 0, 0]; let px = null, py = null;
      const nl = () => { if (out && !out.endsWith('\n')) out += '\n'; };
      const sp = () => { if (out && !/[\s]$/.test(out)) out += ' '; };
      const td = (tx, ty) => { tlm = [tlm[0], tlm[1], tlm[2], tlm[3], tx * tlm[0] + ty * tlm[2] + tlm[4], tx * tlm[1] + ty * tlm[3] + tlm[5]]; tm = tlm.slice(); };
      const adv = tx => { tm[4] += tx * tm[0]; tm[5] += tx * tm[1]; };
      const show = st => {
        const d = decodeStr(st, f); const ex = Math.hypot(tm[0], tm[1]) * fs || 1, ey = Math.hypot(tm[2], tm[3]) * fs || 1;
        if (px != null) { if (Math.abs(tm[5] - py) > ey * 0.5) nl(); else if (tm[4] - px > ex * 0.18 || tm[4] < px - ex * 3) sp(); }
        out += d.t;
        for (const c of d.codes) { const w = f ? (f.wd.has(c) ? f.wd.get(c) : f.dw) : 500; adv(((w / 1000) * fs + Tc + (c === 32 && (!f || f.w === 1) ? Tw : 0)) * Th); }
        px = tm[4]; py = tm[5];
      };
      while (i < c.length) {
        const ch = c[i];
        if (/\s/.test(ch)) { i++; continue; }
        if (ch === '%') { while (i < c.length && c[i] !== '\n' && c[i] !== '\r') i++; continue; }
        if (ch === '(') { const [v, j] = lit(c, i); ops.push({ s: v }); i = j; continue; }
        if (ch === '<' && c[i + 1] !== '<') { const j = c.indexOf('>', i); ops.push({ s: hex(c.slice(i + 1, j)) }); i = j + 1; continue; }
        if (ch === '<' || ch === '>') { i += 2; continue; }
        if (ch === '[') { ops.push({ a: [] }); i++; continue; }
        if (ch === ']') { const items = []; while (ops.length && !ops[ops.length - 1].a) items.unshift(ops.pop()); const a = ops.pop(); if (a) { a.a = items; ops.push(a); } i++; continue; }
        if (ch === '/') { const mm = /^\/[^\s/<>\[\]()%{}]*/.exec(c.slice(i, i + 128)); ops.push({ n: mm[0] }); i += mm[0].length; continue; }
        const mm = /^[^\s/<>\[\]()%{}]+/.exec(c.slice(i, i + 64)); if (!mm) { i++; continue; } const t = mm[0]; i += t.length;
        if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) { ops.push({ v: +t }); continue; }
        const nv = ops.filter(o => o.v != null).map(o => o.v); const num = k => nv[nv.length - k] || 0;
        switch (t) {
          case 'Tf': { const nm = ops.find(o => o.n); f = nm ? await font(pg.res, nm.n) : null; fs = num(1) || fs; break; }
          case 'Tc': Tc = num(1); break; case 'Tw': Tw = num(1); break; case 'Tz': Th = num(1) / 100; break; case 'TL': TL = num(1); break;
          case 'Td': td(num(2), num(1)); break;
          case 'TD': TL = -num(1); td(num(2), num(1)); break;
          case 'T*': td(0, -TL); break;
          case 'Tm': if (nv.length >= 6) { tm = nv.slice(-6); tlm = tm.slice(); } break;
          case 'BT': tm = [1, 0, 0, 1, 0, 0]; tlm = tm.slice(); break;
          case 'Tj': { const st = ops.filter(o => o.s != null).pop(); if (st) show(st.s); break; }
          case "'": case '"': { if (t === '"') { Tw = num(2); Tc = num(1); } td(0, -TL); const st = ops.filter(o => o.s != null).pop(); if (st) show(st.s); break; }
          case 'TJ': { const a = ops.filter(o => o.a).pop(); if (a) for (const it of a.a) { if (it.s != null) show(it.s); else if (it.v != null) { adv(-it.v / 1000 * fs * Th); } } break; }
          case 'ID': { const j = c.indexOf('EI', i); i = j < 0 ? c.length : j + 2; break; }
        }
        ops = [];
      }
      texts.push(out.replace(/\u0000/g, '').replace(/[ \t ]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim());
    }
    const C = '\u0915-\u0939\u0958-\u095F\u0995-\u09B9\u09DC-\u09DF\u0A15-\u0A39\u0A95-\u0AB9\u0B95-\u0BB9\u0D15-\u0D3A';
    const PRE = new RegExp('([\u093F\u09BF\u09C7\u09C8\u0A3F\u0ABF\u0BC6-\u0BC8\u0D46-\u0D48])((?:[' + C + '][\u093C\u09BC]?[\u094D\u09CD\u0A4D\u0ACD\u0BCD\u0D4D])*[' + C + '][\u093C\u09BC\u0ABC]?)', 'g');
    const text = texts.filter(Boolean).join('\n\n').replace(PRE, '$2$1').normalize('NFC');
    if (text.replace(/\s/g, '').length < 12) fail('No text found in this PDF — it looks scanned or is an image. Copy the text from it, or paste the message instead.');
    // re-join lines that a PDF wrapped mid-sentence
    const L = text.split('\n'); const J = [];
    for (const l of L) { const prev = J[J.length - 1]; if (prev != null && prev.length >= 45 && !/[.!?:;।॥|)]$/.test(prev) && /^[a-z0-9\u0900-\u0DFF(₹]/.test(l)) J[J.length - 1] = prev + ' ' + l; else J.push(l); }
    return J.join('\n');
  }

  async function readFile(file) {
    const name = (file.name || '').toLowerCase(); const type = file.type || '';
    if (file.size > 15e6) fail('This file is too large (over 15 MB). Paste the request text instead.');
    if (/\.docx$/.test(name) || /officedocument\.wordprocessingml/.test(type)) return { text: await readDocx(new Uint8Array(await file.arrayBuffer())), kind: 'Word' };
    if (/\.pdf$/.test(name) || type === 'application/pdf') return { text: await readPdf(new Uint8Array(await file.arrayBuffer())), kind: 'PDF' };
    if (/\.doc$/.test(name)) fail('Old .doc files cannot be read here — save it as .docx or PDF, or paste the text.');
    if (/^image\//.test(type) || /\.(png|jpe?g|webp|heic)$/.test(name)) fail('Screenshots cannot be read yet — paste the message text instead.');
    return { text: await file.text(), kind: 'Text' };
  }

  // ---------- .docx writer ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(); const parts = []; const cen = []; let off = 0;
    for (const [name, content] of files) {
      const nb = enc.encode(name), data = typeof content === 'string' ? enc.encode(content) : content, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
      parts.push(new Uint8Array(h.buffer), nb, data); cen.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + data.length;
    }
    const cl = cen.reduce((a, b) => a + b.length, 0); const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
    const all = parts.concat(cen, [new Uint8Array(e.buffer)]); const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let o = 0; for (const p of all) { out.set(p, o); o += p.length; } return out;
  }
  const X = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const BLOCK = /^(P|DIV|H[1-6]|UL|OL|LI|TABLE|THEAD|TBODY|TR|TD|TH|SECTION|HEADER|FOOTER|BLOCKQUOTE|PRE)$/;
  const SKIP = el => /^(STYLE|SCRIPT|SVG|HEAD|TITLE|LINK|META|NOSCRIPT|IFRAME)$/.test(el.nodeName) || (el.classList && (el.classList.contains('watermark') || el.classList.contains('noprint') || el.classList.contains('qr')));
  function docxFromHTML(html, opts) {
    opts = opts || {}; const doc = new DOMParser().parseFromString(html, 'text/html'); const rtl = (doc.documentElement.getAttribute('dir') || '') === 'rtl';
    const PILL = { ok: '1E7B45', warn: '9A6700', bad: 'B42318' };
    const runs = (node, fmt) => {
      let x = '';
      for (const n of node.childNodes) {
        if (n.nodeType === 3) {
          const pre = fmt.pre; let t = pre ? n.nodeValue : n.nodeValue.replace(/\s+/g, ' '); if (!t) continue;
          const rp = '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Nirmala UI" w:eastAsia="Nirmala UI"/>' + (fmt.b ? '<w:b/><w:bCs/>' : '') + (fmt.i ? '<w:i/>' : '') + (fmt.mono ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>' : '') + (fmt.color ? '<w:color w:val="' + fmt.color + '"/>' : '') + '<w:sz w:val="' + (fmt.sz || 21) + '"/><w:szCs w:val="' + (fmt.sz || 21) + '"/>' + (fmt.hl ? '<w:highlight w:val="' + fmt.hl + '"/>' : '') + (rtl ? '<w:rtl/>' : '') + '</w:rPr>';
          x += t.split('\n').map((seg, k) => (k ? '<w:r>' + rp + '<w:br/></w:r>' : '') + (seg ? '<w:r>' + rp + '<w:t xml:space="preserve">' + X(seg) + '</w:t></w:r>' : '')).join('');
        } else if (n.nodeType === 1 && !SKIP(n)) {
          if (n.nodeName === 'BR') { x += '<w:r><w:br/></w:r>'; continue; }
          const f = Object.assign({}, fmt), cl = n.classList;
          if (/^(B|STRONG|TH)$/.test(n.nodeName)) f.b = true; if (/^(I|EM)$/.test(n.nodeName) || cl.contains('quote')) f.i = true;
          if (n.nodeName === 'MARK') f.hl = cl.contains('c') ? 'green' : cl.contains('u') ? 'cyan' : 'yellow';
          if (cl.contains('small')) { f.sz = 17; f.color = '6E675B'; } if (cl.contains('fp') || cl.contains('mono')) { f.mono = true; f.sz = 16; }
          if (cl.contains('pill')) { f.b = true; f.sz = 16; f.color = PILL[['ok', 'warn', 'bad'].find(k => cl.contains(k))] || '57514A'; }
          if (cl.contains('check')) { x += runs(n, f) || ''; x += '<w:r><w:t xml:space="preserve">' + (n.textContent.trim() ? ' ' : '☐ ') + '</w:t></w:r>'; continue; }
          x += runs(n, f);
        }
      }
      return x;
    };
    const para = (inner, style) => inner.replace(/<w:r><w:t xml:space="preserve"> <\/w:t><\/w:r>/g, '').trim() ? '<w:p><w:pPr>' + (style || '') + (rtl ? '<w:bidi/>' : '') + '</w:pPr>' + inner + '</w:p>' : '';
    const HEAD = { H1: ['<w:spacing w:before="120" w:after="120"/>', { b: true, sz: 40, color: '1B1A17' }], H2: ['<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="EFE8D6"/></w:pBdr><w:spacing w:before="280" w:after="100"/><w:keepNext/>', { b: true, sz: 27, color: '3B2A78' }], H3: ['<w:spacing w:before="200" w:after="80"/>', { b: true, sz: 23 }] };
    const blocks = (node, fmt, ctx) => {
      let x = ''; let inl = null;
      const flush = () => { if (inl) { x += para(inl, ctx.li); inl = null; } };
      const hasBlock = n => [...n.children].some(c => BLOCK.test(c.nodeName) && !SKIP(c));
      for (const n of node.childNodes) {
        if (n.nodeType === 1 && SKIP(n)) continue;
        const isBlock = n.nodeType === 1 && BLOCK.test(n.nodeName);
        if (!isBlock) { const wrap = n.nodeType === 3 ? { childNodes: [n] } : { childNodes: [n] }; inl = (inl || '') + runs(wrap, fmt); continue; }
        flush(); const f = Object.assign({}, fmt), cl = n.classList;
        if (cl.contains('small')) { f.sz = 17; f.color = '6E675B'; } if (cl.contains('kicker')) { f.b = true; f.sz = 16; f.color = '7A5C00'; } if (cl.contains('lead')) { f.sz = 23; f.color = '57514A'; }
        if (cl.contains('orig')) f.pre = true;
        if (HEAD[n.nodeName]) { const [ps, hf] = HEAD[n.nodeName]; x += para(runs(n, Object.assign({}, f, hf)), ps); continue; }
        if (n.nodeName === 'UL' || n.nodeName === 'OL') { let k = 0; for (const li of n.children) { if (li.nodeName !== 'LI') continue; k++; const mark = n.nodeName === 'OL' ? k + '. ' : (n.getAttribute('style') || '').includes('list-style:none') ? '' : '• '; const p = '<w:ind w:left="360" w:hanging="' + (mark ? 260 : 0) + '"/><w:spacing w:after="40"/>'; x += hasBlock(li) ? blocks(li, f, { li: p }) : para((mark ? '<w:r><w:t xml:space="preserve">' + mark + '</w:t></w:r>' : '') + runs(li, f), p); } continue; }
        if (n.nodeName === 'TABLE') {
          const rows = [...n.querySelectorAll('tr')]; const cols = Math.max(1, ...rows.map(r => [...r.children].reduce((a, c) => a + (+c.getAttribute('colspan') || 1), 0)));
          const bd = v => '<w:' + v + ' w:val="single" w:sz="4" w:space="0" w:color="DED6C2"/>';
          x += '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(bd).join('') + '</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + '<w:gridCol w:w="' + Math.floor(9600 / cols) + '"/>'.repeat(cols) + '</w:tblGrid>';
          for (const r of rows) {
            x += '<w:tr>';
            for (const c of r.children) { const span = +c.getAttribute('colspan') || 1; const th = c.nodeName === 'TH'; const inner = blocks(c, Object.assign({}, f, th ? { b: true, sz: 17, color: '57514A' } : {}), { li: '<w:spacing w:before="40" w:after="40"/>' + (c.classList.contains('num') ? '<w:jc w:val="right"/>' : '') }); x += '<w:tc><w:tcPr>' + (span > 1 ? '<w:gridSpan w:val="' + span + '"/>' : '') + (th ? '<w:shd w:val="clear" w:color="auto" w:fill="F7F3E8"/>' : '') + '</w:tcPr>' + (inner || '<w:p/>') + '</w:tc>'; }
            x += '</w:tr>';
          }
          x += '</w:tbl><w:p/>'; continue;
        }
        if (cl.contains('box') || cl.contains('orig') || cl.contains('seal')) { const inner = hasBlock(n) ? blocks(n, f, ctx) : para(runs(n, f), '<w:pBdr><w:left w:val="single" w:sz="18" w:space="6" w:color="' + (cl.contains('bad') ? 'B42318' : 'E3B341') + '"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="FBF8F0"/><w:spacing w:before="80" w:after="80"/>'); x += inner; continue; }
        if (cl.contains('stats')) { const st = [...n.children].map(s0 => { const b = s0.querySelector('b'), l = s0.querySelector('span'); return '<w:r><w:rPr><w:b/><w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">' + X(b ? b.textContent : '') + '</w:t></w:r><w:r><w:rPr><w:color w:val="6E675B"/><w:sz w:val="17"/></w:rPr><w:t xml:space="preserve"> ' + X(l ? l.textContent : '') + '     </w:t></w:r>'; }).join(''); x += para(st, '<w:spacing w:before="80" w:after="120"/>'); continue; }
        if (cl.contains('bar')) continue;
        if (cl.contains('foot') || cl.contains('meta')) { x += para([...n.childNodes].filter(c0 => c0.nodeName !== 'BR').map(c0 => runs({ childNodes: [c0] }, { sz: 15, color: '8A83A8' })).filter(Boolean).join('<w:r><w:rPr><w:sz w:val="15"/></w:rPr><w:t xml:space="preserve">  ·  </w:t></w:r>'), cl.contains('foot') ? '<w:pBdr><w:top w:val="single" w:sz="4" w:space="6" w:color="EFE8D6"/></w:pBdr><w:spacing w:before="360"/>' : ''); continue; }
        x += hasBlock(n) ? blocks(n, f, ctx) : para(runs(n, f), ctx.li || '<w:spacing w:after="80"/>');
      }
      flush(); return x;
    };
    const page = doc.querySelector('.page') || doc.body;
    const title = (doc.querySelector('title') || {}).textContent || 'BriefReady';
    const bodyXml = blocks(page, {}, {}) + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    return zip([
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
      ['docProps/core.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + X(title) + '</dc:title><dc:creator>' + X(opts.by || 'BriefReady') + '</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created></cp:coreProperties>'],
      ['word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['word/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ' + W + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Nirmala UI" w:eastAsia="Nirmala UI"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>'],
      ['word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + W + '><w:body>' + bodyXml + '</w:body></w:document>']
    ]);
  }
  function saveDocx(name, html, opts) { const b = docxFromHTML(html, opts); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })); a.download = name.replace(/[^\w .-]/g, '_') + '.docx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }

  root.OFFICE = { readFile, readDocx, readPdf, docxFromHTML, saveDocx, zip, ReadError };
})(typeof window !== 'undefined' ? window : globalThis);
