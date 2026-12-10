/* BriefReady icons — one line-icon set (24-grid, 1.75 stroke, currentColor) that replaces the emoji and text glyphs
   used as icons across the app. Text keeps its glyphs in the code and the translations; this file swaps a leading
   (or trailing arrow) glyph for an inline SVG wherever it appears in a control, list or label, including content added later. */
(function () {
  'use strict';
  const P = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    clip: '<path d="m21 11.5-8.6 8.6a5 5 0 0 1-7-7l9-9a3.4 3.4 0 0 1 4.8 4.8l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.1-8.1"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    checksq: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>',
    alert: '<path d="M10.3 4 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4M12 17h.01"/>',
    sign: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 15V3M7 8l5-5 5 5M4 21h16"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    compare: '<path d="M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    cart: '<path d="M3 4h2l2.4 11h11L21 7H6.3"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18h2"/>',
    pen: '<path d="m12 19 7-7 3 3-7 7z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18zM2 2l7.6 7.6"/><circle cx="11" cy="11" r="2"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18M8 4v16M16 4v16"/>',
    megaphone: '<path d="M3 10v4h3l8 5V5l-8 5zM17 9a3.5 3.5 0 0 1 0 6"/>',
    play: '<path d="M7 4.5v15l12.5-7.5z"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.6"/><path d="M20 3.5v5.1h-5.1"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H20"/><path d="M8 7h8"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
    msg: '<path d="M4 5h16v11H9l-5 4z"/>',
    star: '<path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.5l6.3-.7z"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    sparkle: '<path d="M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8z"/>',
    scale: '<path d="M12 3v18M6 21h12M4 7h16"/><path d="M7 7 4 14a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    board: '<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="11" rx="1"/><rect x="17" y="4" width="4" height="7" rx="1"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>'
  };
  const MAP = { '✓': 'check', '✔': 'check', '✕': 'x', '✗': 'x', '✎': 'pencil', '🎙': 'mic', '📎': 'clip', '👁': 'eye', '☑': 'checksq', '⚠': 'alert', '✍': 'sign',
    '⬇': 'download', '⇩': 'download', '⇪': 'upload', '↗': 'external', '◎': 'link', '👥': 'users', '⇄': 'compare', '⇆': 'compare', '🌐': 'globe', '🛒': 'cart', '📱': 'phone',
    '✒': 'pen', '🎬': 'film', '📣': 'megaphone', '▶': 'play', '↻': 'refresh', '🔔': 'bell', '📖': 'book', '♪': 'music', '➤': 'send', '▦': 'grid', '☺': 'smile', '☻': 'smile',
    '💬': 'msg', '☆': 'star', '★': 'star', '⚡': 'zap', '→': 'right', '←': 'left', '▾': 'down', '▴': 'up', '🔊': 'sound', '✦': 'sparkle', '⚖': 'scale', '☰': 'menu', '■': 'stop', '🕘': 'history', '⌨': 'keyboard', '≡': 'menu' };
  const svg = (name, cls) => '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || '') + '</svg>';
  const make = (name, cls) => { const t = document.createElement('template'); t.innerHTML = svg(name, cls); return t.content.firstChild; };
  const G = Object.keys(MAP).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const LEAD = new RegExp('^(\\s*)(' + G + ')\\uFE0F?(?:\\s+|\\s*$)'), TRAIL = new RegExp('\\s+(→|↗)\\s*$');
  const HOST = 'button,a,.chip,.pill,li,summary,label,.note,.kicker,th,td,small,h3,h4,.btn,.badge,.s-ok,.tag';
  const SKIP = 'script,style,textarea,input,select,option,code,pre,svg,canvas,.notranslate,[data-noicon],.addemo,.adui,.kword,#endcard,.boot,#boot,.mk,.cur,.fp';
  function fixText(n) {
    const p = n.parentElement; if (!p || p.closest(SKIP) || !p.closest(HOST)) return;
    let s = n.nodeValue; if (!s || s.length > 400) return;
    const m = s.match(LEAD); const prev = n.previousSibling;
    if (m && !(prev && prev.nodeType === 1 && prev.classList && prev.classList.contains('ic')) && (!prev || (prev.nodeType === 3 && !prev.nodeValue.trim()) || p.firstChild === n)) {
      n.nodeValue = s = m[1] + s.slice(m[0].length); p.insertBefore(make(MAP[m[2]]), n);
    }
    const t = s.match(TRAIL);
    if (t && s.trim().length > 1 && !(n.nextSibling && n.nextSibling.classList && n.nextSibling.classList.contains('ic'))) { n.nodeValue = s.slice(0, t.index); p.insertBefore(make(MAP[t[1]], 'tr'), n.nextSibling); }
  }
  function walk(root) {
    if (!root) return; if (root.nodeType === 3) return fixText(root); if (root.nodeType !== 1 || root.closest && root.closest(SKIP)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = []; let n; while ((n = w.nextNode())) list.push(n); list.forEach(fixText);
  }
  let queue = new Set(), raf = 0;
  const flush = () => { raf = 0; const q = queue; queue = new Set(); q.forEach(x => { if (x.isConnected) walk(x); }); };
  function start() {
    walk(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') queue.add(m.target); else m.addedNodes.forEach(x => queue.add(x)); } if (!raf) raf = requestAnimationFrame(flush); })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  window.ICON = { svg, make, walk, P };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
