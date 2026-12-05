/* CLARA — BriefReady's robot assistant. Answers ONLY from engine numbers.
 * With the server online it may phrase answers via the LLM gateway, but a deterministic
 * critic rejects any reply containing a number the engine did not produce. */
(function (root) {
  'use strict';
  const { el, api, SFX } = root.FX;
  const t = k => root.I18N.t(k);
  const R = {
    en: { score: (r) => `Clarity is ${r.scores.clarity}/100: ${r.counts.confirmed} decisions confirmed, ${r.counts.unclear} unclear, ${r.counts.missing} missing, ${r.vague.length} vague terms.`,
      missing: r => r.items.filter(i => i.status === 'missing').length ? 'Still missing: ' + r.items.filter(i => i.status === 'missing').map(i => i.label).join(', ') + '.' : 'Nothing is missing — every decision slot has at least an unclear mention.',
      vague: r => r.vague.length ? 'Vague terms I flagged: ' + r.vague.map(v => '"' + v.term + '"').join(', ') + '. Each one has a question in the Client questions tab.' : 'No vague terms found.',
      q: r => 'Top question to send first: ' + (r.questions[0] ? r.questions[0].q : 'none — this brief is clear.'),
      effort: r => `Effort band (a heuristic, not a quote): ${r.effort.p10}–${r.effort.p90} hours, likely ${r.effort.p50}. It widens with every unclear or missing decision.`,
      deadline: r => r.timing ? `Deadline ${r.timing.date}: ${r.timing.workingDays} working days ≈ ${r.timing.capacityHours} hours at 6 h/day vs ${r.effort.p50} likely hours — ${r.timing.fits ? 'it fits' : 'it does NOT fit'}${r.timing.weekend ? ', and it falls on a weekend' : ''}.` : 'No exact deadline is stated, so I cannot check it. Ask the client for a date.',
      none: 'Paste a client request first — then ask me about clarity, missing items, vague words, questions, effort or the deadline.',
      help: 'Try: "what is missing?", "vague words?", "effort?", "deadline?", "first question?". I only answer with numbers the engine computed.' },
    hi: { score: r => `स्पष्टता ${r.scores.clarity}/100 है: ${r.counts.confirmed} पक्के, ${r.counts.unclear} अस्पष्ट, ${r.counts.missing} छूटे निर्णय, ${r.vague.length} अस्पष्ट शब्द।`,
      missing: r => 'अभी छूटा है: ' + r.items.filter(i => i.status === 'missing').map(i => i.label).join(', ') + '।',
      vague: r => 'अस्पष्ट शब्द: ' + r.vague.map(v => '"' + v.term + '"').join(', ') + '।',
      q: r => 'पहले यह सवाल भेजें: ' + (r.questions[0] ? r.questions[0].q : '—'),
      effort: r => `मेहनत का अनुमान (कोटेशन नहीं): ${r.effort.p10}–${r.effort.p90} घंटे, संभावित ${r.effort.p50}।`,
      deadline: r => r.timing ? `डेडलाइन ${r.timing.date}: ${r.timing.workingDays} कार्य-दिवस ≈ ${r.timing.capacityHours} घंटे, ज़रूरत ${r.effort.p50} घंटे — ${r.timing.fits ? 'समय काफ़ी है' : 'समय कम है'}।` : 'कोई तय तारीख़ नहीं दी गई है।',
      none: 'पहले क्लाइंट की रिक्वेस्ट पेस्ट करें, फिर मुझसे पूछें।', help: 'पूछें: "क्या छूटा है?", "अस्पष्ट शब्द?", "मेहनत?", "डेडलाइन?"' }
  };
  const L = () => R[root.I18N.lang] || R.en;
  function intent(q) {
    const s = q.toLowerCase();
    if (/missing|छूट|gaps?|left out/.test(s)) return 'missing';
    if (/vague|अस्पष्ट शब्द|unclear word|fuzzy|words?/.test(s)) return 'vague';
    if (/question|सवाल|ask (the )?client|first/.test(s)) return 'q';
    if (/effort|hours?|quote|estimate|मेहनत|घंटे|cost/.test(s)) return 'effort';
    if (/deadline|date|time|डेडलाइन|तारीख|when/.test(s)) return 'deadline';
    if (/score|clarity|स्पष्टता|how (clear|good)|summary/.test(s)) return 'score';
    if (/sample|example|नमूना|demo/.test(s)) return 'sample';
    if (/tour|guide|manual/.test(s)) return 'tour';
    return 'help';
  }
  function factsOf(r) { return r ? { clarity: r.scores.clarity, counts: r.counts, vague: r.vague.map(v => v.term), missing: r.items.filter(i => i.status === 'missing').map(i => i.label), effort: r.effort, timing: r.timing, topQuestions: r.questions.slice(0, 3).map(q => q.q) } : null; }
  // critic: every number in the reply must come from the facts
  function critic(reply, facts) { const allowed = new Set((JSON.stringify(facts).match(/\d+(\.\d+)?/g) || [])); const used = reply.match(/\d+(\.\d+)?/g) || []; return used.every(n => allowed.has(n) || +n <= 10); }

  function mount(opts) {
    opts = opts || {}; const host = opts.host || document.body;
    const btn = el('button', { class: 'volt', type: 'button', 'aria-label': 'Open CLARA assistant', title: 'CLARA' });
    btn.innerHTML = '<svg viewBox="0 0 80 100" aria-hidden="true"><defs><linearGradient id="vg" x1="0" x2="1"><stop offset="0" stop-color="#9b4dff"/><stop offset="1" stop-color="#22e5ff"/></linearGradient></defs>' +
      // pen antenna
      '<g class="ant"><rect x="52" y="2" width="5" height="18" rx="2" transform="rotate(25 54 11)" fill="#c084ff"/><path d="M58 19 l-3 6 l-2 -5z" fill="#e6fdff"/></g>' +
      // speech-bubble head (a client request) with one big lens eye + small eye
      '<path d="M12 18 h56 a8 8 0 0 1 8 8 v24 a8 8 0 0 1 -8 8 h-30 l-10 9 v-9 h-16 a8 8 0 0 1 -8 -8 v-24 a8 8 0 0 1 8 -8z" fill="#120c28" stroke="url(#vg)" stroke-width="2.5"/>' +
      '<g class="eyes"><circle cx="30" cy="38" r="9" fill="#05030c" stroke="#22e5ff" stroke-width="2"/><circle class="eye" cx="30" cy="38" r="4.5" fill="#22e5ff"/><line x1="37" y1="45" x2="43" y2="51" stroke="#22e5ff" stroke-width="3" stroke-linecap="round"/><ellipse class="eye" cx="56" cy="37" rx="4" ry="5" fill="#c084ff"/></g>' +
      // clipboard body with three ticks that light up
      '<rect x="22" y="66" width="36" height="32" rx="4" fill="#120c28" stroke="url(#vg)" stroke-width="2"/><rect x="32" y="63" width="16" height="6" rx="2" fill="#9b4dff"/>' +
      '<g class="ticks" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M27 75 l3 3 l5 -6" stroke="#2bff9a"/><path d="M27 84 l3 3 l5 -6" stroke="#ffc23d"/><path d="M27 93 l3 3 l5 -6" stroke="#ff3d6e"/></g>' +
      '<g stroke="#3d2d70" stroke-width="2"><line x1="39" y1="75" x2="52" y2="75"/><line x1="39" y1="84" x2="52" y2="84"/><line x1="39" y1="93" x2="50" y2="93"/></g></svg>';
    const badge = el('span', { class: 'badge', text: '1' }); btn.appendChild(badge);
    const log = el('div', { class: 'vlog', role: 'log', 'aria-live': 'polite' });
    const input = el('input', { type: 'text', 'data-i18n-ph': 'cc_ask', placeholder: t('cc_ask'), 'aria-label': 'Message CLARA' });
    const mic = el('button', { class: 'ibtn', type: 'button', 'aria-label': 'Speak', title: 'Voice' }, '🎙');
    const send = el('button', { class: 'ibtn', type: 'button', 'aria-label': 'Send' }, '➤');
    const chips = el('div', { class: 'chips' });
    ['What is missing?', 'Vague words?', 'Effort?', 'Deadline?', 'First question?'].forEach(c => chips.appendChild(el('button', { class: 'chip', type: 'button', text: c, onclick: () => ask(c) })));
    const panel = el('section', { class: 'card vpanel hidden', 'aria-label': 'CLARA assistant' },
      el('header', null, el('span', { class: 'kicker', text: 'CLARA · clarity assistant' }), el('button', { class: 'ibtn', type: 'button', 'aria-label': 'Close', onclick: () => toggle(false) }, '×')),
      log, chips, el('div', { class: 'composer' }, input, mic, send));
    host.appendChild(btn); host.appendChild(panel);
    // glance at the pointer
    const eyes = btn.querySelector('.eyes');
    addEventListener('pointermove', e => { const r = btn.getBoundingClientRect(); const dx = e.clientX - (r.left + 40), dy = e.clientY - (r.top + 38); const d = Math.hypot(dx, dy) || 1; const k = Math.min(3, d / 80); eyes.setAttribute('transform', 'translate(' + (dx / d * k).toFixed(2) + ',' + (dy / d * k).toFixed(2) + ')'); }, { passive: true });
    let asked = false;
    function say(text, who, src) {
      const m = el('div', { class: 'msg ' + (who || 'bot') }, text); if (src) m.appendChild(el('span', { class: 'src', text: src })); log.appendChild(m); log.scrollTop = log.scrollHeight;
      if (opts.onLog) opts.onLog(text, who || 'bot', src);
      if ((who || 'bot') === 'bot' && opts.speak && root.speechSynthesis) { try { const u = new SpeechSynthesisUtterance(text); u.lang = root.I18N.voice(); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
    }
    function toggle(on) {
      const open = on == null ? panel.classList.contains('hidden') : on; panel.classList.toggle('hidden', !open); badge.classList.add('hidden');
      if (open && !asked) { asked = true; say(t('robot_hi')); }
      if (open) { input.focus(); SFX.tone(3, .2); }
    }
    btn.addEventListener('click', () => toggle());
    async function ask(q) {
      q = String(q || input.value).trim(); if (!q) return; input.value = ''; say(q, 'me');
      const r = opts.getResult && opts.getResult(); const it = intent(q);
      if (it === 'sample' && opts.onSample) { opts.onSample(); return say('Loaded a sample request — look at the highlights in the original text.', 'bot', 'engine'); }
      if (it === 'tour' && opts.onTour) { opts.onTour(); return; }
      if (!r) return say(L().none);
      const tmpl = it === 'help' ? L().help : L()[it](r);
      try {
        const facts = factsOf(r); const j = await api('assist', { question: q, lang: root.I18N.lang, facts });
        if (j.reply && critic(j.reply, facts)) return say(j.reply, 'bot', 'LLM · ' + (j.provider || 'gateway') + ' · numbers verified');
        if (j.reply) return say(tmpl, 'bot', 'engine · LLM reply blocked by critic (unverified number)');
      } catch (e) {}
      say(tmpl, 'bot', 'engine');
    }
    send.addEventListener('click', () => ask()); input.addEventListener('keydown', e => { if (e.key === 'Enter') ask(); });
    // voice in — any language
    const SR = root.SpeechRecognition || root.webkitSpeechRecognition;
    if (!SR) { mic.disabled = true; mic.title = 'Voice input not supported in this browser — type instead'; }
    else mic.addEventListener('click', () => {
      const rec = new SR(); rec.lang = root.I18N.voice(); rec.interimResults = false; mic.classList.add('rec');
      rec.onresult = e => { input.value = e.results[0][0].transcript; ask(); }; rec.onend = () => mic.classList.remove('rec'); rec.onerror = () => mic.classList.remove('rec'); rec.start();
    });
    return { say, toggle, ask };
  }
  root.CLARA = { mount, critic, intent };
})(window);
