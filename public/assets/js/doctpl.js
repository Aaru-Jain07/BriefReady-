/* BriefReady document template — one branded, print-ready A4 layout for every download:
 * Brief, Proposal & invoice, Scope ledger, and the Sign-off certificate ("everything" pack).
 * Output = a self-contained HTML document. "PDF" prints it through a hidden frame (choose "Save as PDF");
 * "HTML" downloads the same beautiful page. All values are escaped. */
(function (root) {
  'use strict';
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LOGO = '<svg viewBox="0 0 64 64" width="34" height="34"><defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="#c9a227"/><stop offset="1" stop-color="#f2c94c"/></linearGradient></defs><path d="M32 3 57 17v30L32 61 7 47V17z" fill="#120c28" stroke="url(#lg)" stroke-width="4"/><path d="M36 12 22 36h10l-4 16 16-26H34z" fill="#f2c94c"/></svg>';
  const CSS = `
  @page{size:A4;margin:16mm 14mm 18mm}
  *{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{margin:0;font:10.5pt/1.5 "Space Grotesk","Noto Sans","Segoe UI",Arial,sans-serif;color:#1b1a17;background:#fff}
  .page{max-width:820px;margin:0 auto;padding:28px 30px 40px}
  .head{display:flex;justify-content:space-between;align-items:center;padding-bottom:14px;border-bottom:3px solid transparent;border-image:linear-gradient(90deg,#c9a227,#f2c94c) 1}
  .brand{display:flex;gap:10px;align-items:center;font:700 18pt/1 "Space Grotesk",Arial,sans-serif}.brand span{background:linear-gradient(90deg,#c9a227,#f2c94c);-webkit-background-clip:text;background-clip:text;color:transparent}
  .meta{text-align:right;font:8.5pt/1.5 "IBM Plex Mono",Consolas,monospace;color:#6e675b}
  .kicker{font:600 8pt "IBM Plex Mono",Consolas,monospace;letter-spacing:.14em;text-transform:uppercase;color:#7a5c00;margin:22px 0 4px}
  h1{font:700 24pt/1.1 "Space Grotesk",Arial,sans-serif;margin:4px 0 6px}
  h2{font:700 13pt "Space Grotesk",Arial,sans-serif;margin:22px 0 8px;padding-bottom:4px;border-bottom:1px solid #efe8d6;break-after:avoid}
  .lead{color:#57514a;margin:0 0 6px}
  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}
  .stat{border:1px solid #efe8d6;border-radius:8px;padding:10px 12px;background:linear-gradient(180deg,#fbf8f1,#fff)}
  .stat b{display:block;font:700 18pt/1.1 "Space Grotesk",Arial;font-variant-numeric:tabular-nums}.stat span{font:7.5pt "IBM Plex Mono",monospace;color:#6e675b;text-transform:uppercase;letter-spacing:.08em}
  table{width:100%;border-collapse:collapse;margin:6px 0;break-inside:auto}tr{break-inside:avoid}
  th,td{text-align:left;vertical-align:top;padding:7px 8px;border-bottom:1px solid #f1ead9;font-size:9.5pt}
  th{font:600 7.5pt "IBM Plex Mono",monospace;letter-spacing:.08em;text-transform:uppercase;color:#6e675b;background:#f8f4ea}
  td.num,th.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
  .pill{display:inline-block;font:600 7pt "IBM Plex Mono",monospace;letter-spacing:.08em;text-transform:uppercase;padding:2px 7px;border-radius:99px;border:1px solid}
  .ok{color:#0a8f55;border-color:#9fe3c3;background:#ecfbf3}.warn{color:#9a6a00;border-color:#f3d58b;background:#fff8e6}.bad{color:#c0234e;border-color:#f5b2c4;background:#fff0f4}
  q,.quote{color:#6e675b;font-style:italic}
  .orig{white-space:pre-wrap;border-left:3px solid #c9a227;background:#f8f4ea;padding:10px 12px;border-radius:0 8px 8px 0;font-size:9.5pt}
  mark.v{background:#fff1c2;border-bottom:2px solid #e0a800}mark.c{background:#dcf8ea;border-bottom:2px solid #18b26b}mark.u{background:#fff7dd;border-bottom:2px dashed #e0a800}
  .check{display:inline-block;width:12px;height:12px;border:1.5px solid #7a5c00;border-radius:3px;margin-right:6px;vertical-align:-1px;text-align:center;line-height:9px;font-size:9px;color:#fff}
  .check.on{background:#7a5c00}
  .bar{height:8px;border-radius:99px;background:#f1ead9;overflow:hidden;margin:6px 0}.bar i{display:block;height:100%;background:linear-gradient(90deg,#c9a227,#f2c94c)}
  .two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .box{border:1px solid #efe8d6;border-radius:10px;padding:12px 14px;break-inside:avoid}
  .seal{display:flex;gap:16px;align-items:center;border:2px solid #7a5c00;border-radius:12px;padding:14px 16px;margin:16px 0;background:linear-gradient(135deg,#fbf8f1,#f0fbff);break-inside:avoid}
  .seal .qr{width:110px;flex:none}.seal .qr svg{width:100%;height:auto}
  .fp{font:8pt "IBM Plex Mono",Consolas,monospace;word-break:break-all;color:#3b2a78}
  .sig{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:26px}.sig div{border-top:1.5px solid #1b1a17;padding-top:6px;font-size:9pt;color:#57514a}
  .foot{margin-top:28px;padding-top:10px;border-top:1px solid #efe8d6;display:flex;justify-content:space-between;font:7.5pt "IBM Plex Mono",monospace;color:#8a83a8}
  .watermark{position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;font:800 90pt "Space Grotesk";color:#7a5c000a;transform:rotate(-24deg)}
  ul{margin:4px 0;padding-left:18px}li{margin:2px 0}
  .small{font-size:8.5pt;color:#6e675b}
  @media screen{body{background:#eceaf4}.page{background:#fff;margin:24px auto;box-shadow:0 10px 40px #1b1a1722;border-radius:6px}}
  @media print{.noprint{display:none}}`;
  function shell(title, kind, inner, meta) {
    return '<!DOCTYPE html><html lang="' + esc(meta.lang || 'en') + '" dir="' + (meta.lang === 'ur' ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=Space+Grotesk:wght@400;600;700&display=swap"><style>' + CSS + '</style></head><body>' +
      (meta.watermark ? '<div class="watermark">' + esc(meta.watermark) + '</div>' : '') +
      '<div class="page"><div class="head"><div class="brand">' + LOGO + '<div>Brief<span>Ready</span><div class="small" style="font:8pt IBM Plex Mono,monospace;letter-spacing:.1em;color:#6e675b;margin-top:3px">' + esc(kind) + '</div></div></div>' +
      '<div class="meta">' + esc(meta.ref || '') + '<br>' + esc(new Date().toLocaleString()) + '<br>' + esc(meta.by || '') + '</div></div>' + inner +
      '<div class="foot"><span>BriefReady · Turn Project Chaos Into Crystal-Clear Specs</span><span>' + esc(meta.foot || 'Only confirmed details are agreed scope. "To be confirmed" items are excluded.') + '</span></div></div></body></html>';
  }
  const pill = s => '<span class="pill ' + (s === 'confirmed' ? 'ok' : s === 'unclear' ? 'warn' : 'bad') + '">' + esc(s === 'missing' ? 'To be confirmed' : s) + '</span>';
  const stat = (v, l) => '<div class="stat"><b>' + esc(v) + '</b><span>' + esc(l) + '</span></div>';
  function highlighted(r) {
    const marks = []; r.vague.forEach(v => marks.push([v.start, v.end, 'v'])); r.items.filter(i => i.quote && i.quote.start != null).forEach(i => marks.push([i.quote.start, i.quote.end, i.status === 'confirmed' ? 'c' : 'u']));
    marks.sort((a, b) => a[0] - b[0]); let pos = 0, out = ''; for (const m of marks) { if (m[0] < pos) continue; out += esc(r.original.slice(pos, m[0])) + '<mark class="' + m[2] + '">' + esc(r.original.slice(m[0], m[1])) + '</mark>'; pos = m[1]; }
    return out + esc(r.original.slice(pos));
  }
  function briefSection(d) {
    const r = d.res; const prog = d.progress;
    return '<div class="stats">' + stat(r.scores.clarity + '/100', 'clarity') + stat(r.counts.confirmed, 'confirmed') + stat(r.counts.unclear, 'unclear') + stat(r.counts.missing, 'to be confirmed') + '</div>' +
      '<h2>Original request</h2><div class="orig">' + highlighted(r) + '</div><p class="small"><mark class="c">green</mark> confirmed · <mark class="u">dashed</mark> unclear · <mark class="v">amber</mark> vague wording</p>' +
      '<h2>Brief</h2><table><tr><th>Field</th><th>Value</th><th>Status</th></tr>' + r.brief.map(f => { const ed = d.edits[f.slot]; return '<tr><td><b>' + esc(f.label) + '</b></td><td>' + esc(ed != null ? ed : f.value) + (f.cites.length ? '<br><span class="quote">“' + esc(f.cites.join('” · “')) + '”</span>' : '') + '</td><td>' + (ed != null ? '<span class="pill warn">edited</span>' : pill(f.confirmed ? 'confirmed' : 'missing')) + '</td></tr>'; }).join('') + '</table>' +
      '<h2>Deliverables checklist</h2><div class="bar"><i style="width:' + prog.pct + '%"></i></div><p class="small">' + prog.done + ' of ' + prog.total + ' delivered (' + prog.pct + '%)</p><ul style="list-style:none;padding:0">' + r.checklist.map(c => '<li><span class="check' + (d.checks[c.text] ? ' on' : '') + '">' + (d.checks[c.text] ? '✓' : '') + '</span>' + esc(c.text) + (c.cite ? ' <span class="quote small">“' + esc(c.cite) + '”</span>' : '') + '</li>').join('') + '</ul>' +
      '<h2>Open questions for the client</h2><ol>' + d.questions.map(q => '<li>' + esc(q.q) + ' <span class="small">· P' + q.pri + (d.answered[q.q] ? ' · answered' : '') + '</span></li>').join('') + '</ol>';
  }
  function proposalSection(d) {
    const p = d.prop; if (!p) return '';
    return '<h2>Price</h2><table><tr><th>Item</th><th class="num">Hours</th><th class="num">Rate</th><th class="num">Amount</th></tr>' +
      '<tr><td>Agreed scope (confirmed items above)</td><td class="num">' + esc(p.hours) + '</td><td class="num">' + esc(p.rate) + '</td><td class="num">' + esc(p.sub) + '</td></tr>' +
      (p.discount ? '<tr><td>Discount</td><td></td><td class="num">' + esc(p.discount) + '%</td><td></td></tr>' : '') + (p.tax ? '<tr><td>GST 18%</td><td></td><td></td><td class="num">' + esc(p.tax) + '</td></tr>' : '') +
      '<tr><th colspan="3">Total</th><th class="num" style="font-size:11pt;color:#1b1a17">' + esc(p.total) + '</th></tr></table>' +
      '<h2>Payment milestones</h2><table><tr><th>Milestone</th><th class="num">Share</th><th class="num">Amount</th><th>Due</th><th>Status</th></tr>' + p.milestones.map(m => '<tr><td>' + esc(m.name) + '</td><td class="num">' + esc(m.pct) + '%</td><td class="num">' + esc(m.amount) + '</td><td>' + esc(m.due) + '</td><td>' + (m.paid ? '<span class="pill ok">paid ' + esc(m.paid) + '</span>' : '<span class="pill warn">due</span>') + '</td></tr>').join('') + '</table>' +
      (p.upi ? '<div class="box" style="display:flex;gap:14px;align-items:center">' + (p.qr ? '<div style="width:110px">' + p.qr + '</div>' : '') + '<div><b>Pay the advance by UPI</b><br><span class="fp">' + esc(p.upi) + '</span><br><span class="small">Scan with any UPI app</span></div></div>' : '');
  }
  function ledgerSection(d) {
    if (!d.ledger || !d.ledger.length) return '<h2>Scope ledger</h2><p class="small">No entries yet.</p>';
    return '<h2>Scope ledger (hash-chained)</h2><table><tr><th>#</th><th>When</th><th>Memo</th><th>Debit</th><th>Credit</th><th class="num">Hours</th><th>Hash</th></tr>' +
      d.ledger.map(e => '<tr><td>' + e.seq + '</td><td>' + esc(e.at.slice(0, 16).replace('T', ' ')) + '</td><td>' + esc(e.memo) + '</td><td>' + esc(e.debit) + '</td><td>' + esc(e.credit) + '</td><td class="num">' + esc(e.hours) + '</td><td class="fp">' + esc(e.hash.slice(0, 16)) + '…</td></tr>').join('') + '</table>';
  }
  const DOC = {
    brief(d) { return shell(d.title + ' — Brief', 'PROJECT BRIEF', '<p class="kicker">Project brief</p><h1>' + esc(d.title) + '</h1><p class="lead">Client: ' + esc(d.client || '—') + ' · ' + esc(d.place || '') + '</p>' + briefSection(d), { ref: 'Brief · v' + (d.versions || 1), by: d.by, lang: d.lang }); },
    proposal(d) { return shell(d.title + ' — Proposal', 'PROPOSAL & INVOICE', '<p class="kicker">Proposal</p><h1>' + esc(d.title) + '</h1><p class="lead">For ' + esc(d.client || 'the client') + ' · from ' + esc(d.prop.from) + '</p><div class="stats">' + stat(d.prop.total, 'total') + stat(d.prop.hours + ' h', 'effort') + stat(d.res.scores.clarity + '/100', 'clarity') + stat(d.prop.milestones.filter(m => m.paid).length + '/' + d.prop.milestones.length, 'milestones paid') + '</div>' +
      '<h2>Agreed scope</h2><ul>' + d.res.brief.filter(f => f.confirmed).map(f => '<li><b>' + esc(f.label) + ':</b> ' + esc(f.value) + '</li>').join('') + '</ul><h2>Not included until confirmed</h2><ul>' + d.res.brief.filter(f => !f.confirmed).map(f => '<li>' + esc(f.label) + '</li>').join('') + '</ul>' + proposalSection(d), { ref: 'Proposal', by: d.by, lang: d.lang, foot: 'Prices exclude anything marked "To be confirmed". Valid for 15 days.' }); },
    ledger(d) { return shell(d.title + ' — Change log', 'CHANGE LOG', '<p class="kicker">Change log</p><h1>' + esc(d.title) + '</h1><p class="lead">Every hour recorded twice. Every entry contains the hash of the one before it, so any edit breaks the chain. Chain check: <b>' + esc(d.chain) + '</b></p>' + ledgerSection(d), { ref: 'Ledger', by: d.by, lang: d.lang }); },
    signoff(d) {
      const s = d.signed; const seal = '<div class="seal">' + (d.fpQR ? '<div class="qr">' + d.fpQR + '</div>' : '') + '<div><p class="kicker" style="margin:0">Agreement fingerprint · SHA-256</p><div class="fp" style="font-size:10pt;margin:4px 0">' + esc(s.fp) + '</div><div class="small">Re-compute this fingerprint in BriefReady (Sign-off → Verify) to prove this document has not changed since ' + esc(new Date(s.at).toLocaleString()) + '.</div></div></div>';
      return shell(d.title + ' — Sign-off', 'SIGN-OFF CERTIFICATE', '<p class="kicker">Sign-off certificate</p><h1>' + esc(d.title) + '</h1><p class="lead">Agreed by <b>' + esc(s.by) + '</b> on ' + esc(new Date(s.at).toLocaleString()) + ' · client ' + esc(d.client || '—') + ' (' + esc(d.place || '') + ')</p>' + seal +
        (s.openP1 ? '<div class="box bad" style="margin:10px 0">' + esc(s.openP1) + ' priority-1 question(s) were still open at signing. They stay "To be confirmed" and are excluded from the agreed scope.</div>' : '') +
        briefSection(d) + proposalSection(d) +
        (d.flags.length ? '<h2>Risks noted</h2><ul>' + d.flags.map(f => '<li><b>' + esc(f.title) + '</b> — ' + esc(f.advice) + (d.handled[f.title] ? ' <span class="pill ok">addressed</span>' : '') + '</li>').join('') + '</ul>' : '') +
        (d.hidden.length ? '<h2>Usually needed — status</h2><ul>' + d.hidden.map(h => '<li>' + esc(h.title) + ' ' + (d.handled[h.title] ? '<span class="pill ok">handled</span>' : '<span class="pill warn">open</span>') + '</li>').join('') + '</ul>' : '') +
        '<h2>Version history</h2><table><tr><th>When</th><th>Change</th><th class="num">Clarity</th></tr>' + (d.versionsList || []).map(v => '<tr><td>' + esc(new Date(v.at).toLocaleString()) + '</td><td>' + esc(v.label) + (v.changes && v.changes.length ? '<br><span class="small">' + esc(v.changes.map(c => c.slot + ': ' + c.from + ' → ' + c.to).join(' · ')) + '</span>' : '') + '</td><td class="num">' + esc(v.clarity) + '</td></tr>').join('') + '</table>' +
        ledgerSection(d) + '<div class="sig"><div>Freelancer / agency — ' + esc(s.by) + '</div><div>Client — ' + esc(d.client || '') + '</div></div>',
        { ref: 'Sign-off · ' + s.fp.slice(0, 12), by: s.by, lang: d.lang, watermark: 'AGREED', foot: 'Fingerprint ' + s.fp.slice(0, 24) + '… · anything "To be confirmed" is outside agreed scope' });
    }
  };
  function printDoc(html) {
    const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    f.srcdoc = html; f.onload = () => { setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); setTimeout(() => w.print(), 600); } } setTimeout(() => f.remove(), 60000); }, 700); };
  }
  function saveHTML(name, html) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = name.replace(/[^\w .-]/g, '_') + '.html'; document.body.appendChild(a); a.click(); a.remove(); }
  function preview(html) { const w = window.open('', '_blank'); if (!w) return false; w.document.write(html); w.document.close(); return true; }
  root.DOCS = { DOC, printDoc, saveHTML, preview, esc };
})(window);
