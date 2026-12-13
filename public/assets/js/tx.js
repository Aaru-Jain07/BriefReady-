/* BriefReady full-page translator. Every visible English string (text, placeholders, titles, aria-labels,
 * canvas labels via TX.str) is translated into the chosen language — except the project name, the client's
 * own words (verbatim quotes, the original request, anything typed) and codes/hashes.
 * Hand-written dictionary (i18n.js) first; everything else through the server's /api/translate
 * (Google Translate web endpoint → LLM fallback), cached per language in this browser and on the server. */
(function (root) {
  'use strict';
  const SKIP = 'script,style,noscript,textarea,input,select,option,code,kbd,.notranslate,[translate="no"],[contenteditable],.fp,.cur';
  const ATTRS = ['placeholder', 'title', 'aria-label'];
  const orig = new WeakMap(), shown = new WeakMap();
  let lang = 'en', mem = {}, queue = new Set(), timer = 0, offline = false, busy = false;
  const KEEP = ['BriefReady', 'CLARA', 'WhatsApp', 'UPI', 'GST', 'SHA-256', 'CSV', 'JSON', 'PDF'];
  const translatable = s => /[A-Za-z]{2,}/.test(s) && !/^[\s\d.,:;%+\-–—/#()|·•×→←✓✗★@]*$/.test(s) && !/^(https?:|mailto:|[a-f0-9]{16,})/.test(s.trim()) && !/^\S+@\S+\.\S+$/.test(s.trim()) && !KEEP.includes(s.trim());
  function load(l) { try { return JSON.parse(localStorage.getItem('br_tx_' + l) || '{}'); } catch (e) { return {}; } }
  function save() { try { localStorage.setItem('br_tx_' + lang, JSON.stringify(mem)); } catch (e) {} }
  function skipEl(e) { return !e || (e.closest && e.closest(SKIP)); }
  function get(s) { const k = s.trim(); if (lang === 'en' || !translatable(k)) return null; if (mem[k] != null) return mem[k]; if (!offline && !tried.has(lang + '|' + k)) { queue.add(k); schedule(); } return null; }
  const tried = new Set();   /* a text the server could not translate is asked once per page, not on every redraw */
  function wrap(src, tr) { const lead = src.match(/^\s*/)[0], tail = src.match(/\s*$/)[0]; return lead + tr + tail; }
  function textNode(n) {
    const cur = n.nodeValue;
    if (shown.has(n) && shown.get(n) === cur) {           // currently showing our translation
      const src = orig.get(n);
      if (lang === 'en') { shown.delete(n); n.nodeValue = src; return; }
      const tr = get(src); if (tr != null) { const v = wrap(src, tr); if (v !== cur) { shown.set(n, v); n.nodeValue = v; } }
      return;
    }
    orig.set(n, cur); shown.delete(n); if (lang === 'en') return;   // new text written by the app
    const tr = get(cur); if (tr != null) { const v = wrap(cur, tr); shown.set(n, v); n.nodeValue = v; }
  }
  function attrs(e) {
    for (const a of ATTRS) { if (!e.hasAttribute(a)) continue; const k = 'data-tx-' + a; let src = e.getAttribute(k); const cur = e.getAttribute(a);
      if (src == null || (e.getAttribute('data-tx-shown-' + a) !== cur)) { src = cur; e.setAttribute(k, src); }
      const v = lang === 'en' ? src : (get(src) || src); if (cur !== v) { e.setAttribute('data-tx-shown-' + a, v); e.setAttribute(a, v); } else e.setAttribute('data-tx-shown-' + a, v); }
  }
  function apply(rootNode) {
    const r = rootNode || document.body; if (!r) return;
    if (r.nodeType === 3) { if (!skipEl(r.parentElement)) textNode(r); return; }
    if (r.nodeType !== 1 || skipEl(r)) return;
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 ? (skipEl(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
    if (r.nodeType === 1) attrs(r); r.querySelectorAll && r.querySelectorAll('[placeholder],[title],[aria-label]').forEach(e => { if (!skipEl(e) || e.matches('input,textarea,select')) attrs(e); });
    let n; while ((n = w.nextNode())) textNode(n);
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(flush, 140); }
  async function flush() {
    if (busy || !queue.size || lang === 'en') return; busy = true; const l = lang; const batch = [...queue].slice(0, 80); batch.forEach(k => queue.delete(k));
    try {
      const r = await fetch('api/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: l, texts: batch }) });
      if (!r.ok) throw new Error(r.status); const j = await r.json();
      batch.forEach(k => tried.add(l + '|' + k)); if (l === lang) { Object.assign(mem, j.map || {}); save(); apply(); subs.forEach(f => { try { f(); } catch (e) {} }); }
    } catch (e) { offline = true; if (!/client\.html/.test(location.pathname)) status('Automatic translation is not available right now — some text stays in English.'); }
    busy = false; if (queue.size && !offline) schedule();
  }
  let note = null; function status(t) { if (lang === 'en' || note) return; note = document.createElement('div'); note.className = 'toast warn notranslate'; note.style.cssText = 'position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:9990;max-width:90vw'; note.textContent = t; document.body.appendChild(note); setTimeout(() => { note && note.remove(); }, 6000); }
  const subs = [];
  function setLang(l) { lang = l; mem = l === 'en' ? {} : load(l); queue.clear(); offline = false; if (note) { note.remove(); note = null; } apply(); }
  const mo = new MutationObserver(ms => { if (lang === 'en' && !ms.length) return; const seen = new Set(); for (const m of ms) { const t = m.type === 'characterData' ? m.target : m.target; if (m.type === 'childList') m.addedNodes.forEach(x => seen.add(x)); else if (m.type === 'attributes') seen.add(m.target); else seen.add(t); } seen.forEach(x => { if (x.isConnected) apply(x); }); });
  function start() { mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); setLang(root.I18N ? root.I18N.lang : 'en'); if (root.I18N) root.I18N.onChange(setLang); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  // canvas / string API: returns the translation if cached, else the English and fetches it
  root.TX = { str: s => (get(s) || s), onUpdate: f => subs.push(f), apply, get lang() { return lang; } };
})(window);
