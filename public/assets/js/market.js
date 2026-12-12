/* BriefReady marketplace — clients post a project, the rules engine checks it before it goes live,
 * freelancers apply with a proposal and their questions, the client decides, and an accepted
 * application lands in the freelancer's command centre as a brief. Chats are private to the two people. */
(function () {
  'use strict';
  try { localStorage.setItem('ss_seen_market_at', String(Date.now())); } catch (e) {}   // the command centre's feature checklist ticks 'Marketplace' once you have been here
  const { el, api, toast, session } = window.FX, E = window.SpecEngine;
  const $ = id => document.getElementById(id), sess = session(), signed = !!(sess && sess.token && sess.mode === 'server');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TABS = [['browse', 'Browse projects'], ['people', 'Find a freelancer'], ['post', 'Post a project'], ['mine', 'My posts'], ['apps', 'My applications']];
  let tab = (location.hash.slice(1) || 'browse'), mine = null, pollT = 0;
  $('who').textContent = signed ? '● ' + (sess.name || '').split(' ')[0] : '';
  $('profLink').href = signed ? 'console.html#profile' : 'signin.html?next=console.html%23profile';
  if (!signed) $('who').replaceWith(el('a', { href: 'signin.html?next=market.html', class: 'btn sm', text: 'Sign in' }));
  const ago = t => { const s = (Date.now() - t) / 1000; return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 129600 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' d ago'; };
  const gate = what => el('div', { class: 'gate' }, el('div', null, el('b', { text: 'Sign in to ' + what }), el('p', { class: 'dim', style: 'margin:4px 0 0', text: 'Free. Your account also gives you the command centre and client links.' })), el('a', { class: 'btn pri', href: 'signin.html?next=market.html%23' + tab, text: 'Sign in →' }));
  const clar = v => el('div', { class: 'clar', 'aria-label': 'Clarity ' + v + ' out of 100' }, el('span', { class: 'mono dim', style: 'font-size:11px', text: 'CLARITY' }), el('span', { class: 'tr' }, el('i', { style: 'transform:scaleX(' + (v / 100).toFixed(2) + ')' })), el('b', { text: v + '/100' }));

  // highlight the request with the engine: vague words amber, confirmed quotes green
  function marked(text) {
    const r = E.analyze(text), spans = [];
    r.vague.forEach(v => spans.push([v.start, v.end, 'v'])); r.items.filter(i => i.status === 'confirmed' && i.quote).forEach(i => spans.push([i.quote.start, i.quote.end, 'c']));
    spans.sort((a, b) => a[0] - b[0]); const out = el('div', { class: 'reqbox notranslate', translate: 'no' }); let pos = 0;
    for (const [a, b, k] of spans) { if (a < pos) continue; out.append(text.slice(pos, a), el('mark', { class: k, text: text.slice(a, b), title: k === 'v' ? 'Vague — ask what this means' : 'Stated by the client' })); pos = b; }
    out.append(text.slice(pos)); return out;
  }

  function tabs() {
    const n = $('tabs'); n.textContent = '';
    const unread = mine ? mine.applications.reduce((a, x) => a + (x.unread || 0), 0) : 0;
    TABS.forEach(([k, name]) => n.appendChild(el('button', { role: 'tab', type: 'button', 'aria-selected': String(tab === k), onclick: () => go(k) }, name, k === 'apps' && unread ? el('b', { text: String(unread) }) : null)));
  }
  function go(k) { tab = k; history.replaceState(null, '', '#' + k); render(); }
  async function render() {
    tabs(); const v = $('view'); v.textContent = ''; clearInterval(pollT);
    if (tab === 'browse') return browse(v);
    if (tab === 'people') return people(v);
    if (!signed) return v.appendChild(gate(tab === 'post' ? 'post a project' : 'see your projects'));
    if (tab === 'post') return post(v);
    try { mine = await api('market/mine'); tabs(); } catch (e) { return v.appendChild(el('p', { class: 'err', text: e.message })); }
    if (tab === 'mine') return v.appendChild(mine.listings.length ? el('ul', { class: 'lst' }, mine.listings.map(L => el('li', null,
      el('div', null, el('b', { text: L.title }), el('div', { class: 'mono dim', style: 'font-size:12px', text: (L.status === 'open' ? '● open' : '○ closed') + ' · ' + L.apps + ' application' + (L.apps === 1 ? '' : 's') + ' · clarity ' + L.clarity + '/100 · ' + ago(L.created) })),
      el('div', { class: 'acts' }, el('button', { class: 'btn sm', type: 'button', text: 'Review applications', onclick: () => detail(L.id) }), el('button', { class: 'btn ghost sm', type: 'button', text: L.status === 'open' ? 'Close' : 'Reopen', onclick: async () => { await api('market/' + L.id, { status: L.status === 'open' ? 'closed' : 'open' }, 'PUT'); render(); } }))))) : el('div', { class: 'empty' }, 'No projects posted yet. ', el('button', { class: 'btn sm', type: 'button', text: 'Post one →', onclick: () => go('post') })));
    if (tab === 'apps') return v.appendChild(mine.applications.length ? el('ul', { class: 'lst' }, mine.applications.map(A => el('li', null,
      el('div', null, el('b', { text: A.listing ? A.listing.title : 'Project removed' }), el('div', { class: 'mono dim', style: 'font-size:12px', text: 'applied ' + ago(A.created) + (A.unread ? ' · ' + A.unread + ' new message' + (A.unread === 1 ? '' : 's') : '') })),
      el('div', { class: 'acts' }, el('span', { class: 'st ' + A.status, text: A.status }), A.listing ? el('button', { class: 'btn sm', type: 'button', text: 'Open', onclick: () => detail(A.listing.id) }) : null, A.status === 'accepted' ? el('a', { class: 'btn ghost sm', href: 'console.html', text: 'Open the brief →' }) : null)))) : el('div', { class: 'empty' }, 'You have not applied to a project yet. ', el('button', { class: 'btn sm', type: 'button', text: 'Browse →', onclick: () => go('browse') })));
  }

  async function browse(v) {
    const q = el('input', { class: 'inp', type: 'search', placeholder: 'Search: website, logo, Hindi, Webflow…', 'aria-label': 'Search projects' }), grid = el('div', { class: 'grid' });
    v.append(el('div', { class: 'bar' }, q), grid);
    const load = async () => { let j; try { j = await api('market?q=' + encodeURIComponent(q.value)); } catch (e) { grid.replaceChildren(el('div', { class: 'empty', text: e.message === 'offline' ? 'The marketplace needs the server — you are offline.' : e.message })); return; }
      grid.replaceChildren(...(j.listings.length ? j.listings.map((L, i) => el('button', { class: 'lc', type: 'button', style: '--d:' + (RM ? 0 : Math.min(i, 8) * .05) + 's', onclick: () => detail(L.id) },
        el('div', { class: 'meta', text: (L.type ? L.type + ' · ' : '') + 'by ' + L.by + ' · ' + ago(L.created) + (L.mine ? ' · yours' : '') }), el('h3', { text: L.title }), el('p', { class: 'req', text: L.request }), clar(L.clarity),
        el('div', { class: 'chips' }, L.budget ? el('span', { class: 'money', text: L.budget }) : null, L.deadline ? el('span', { text: '⏱ ' + L.deadline }) : null, L.missing.length ? el('span', { class: 'm', text: L.missing.length + ' missing' }) : null, (L.files || []).length ? el('span', { text: '📎 ' + L.files.length }) : null, ...L.skills.slice(0, 4).map(s => el('span', { text: s })), el('span', { text: L.apps + ' applied' })))) : [el('div', { class: 'empty', text: q.value ? 'No projects match “' + q.value + '”.' : 'No open projects yet — be the first to post one.' })])); };
    let t = 0; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); }); load();
  }

  // Find a freelancer: public BriefReady profiles, each with what the person has actually done here (briefs signed, average clarity)
  function people(v) {
    const q = el('input', { class: 'inp', type: 'search', placeholder: 'Search: name, skill, city — e.g. Flutter, logo, Pune', 'aria-label': 'Search freelancers' }), chipRow = el('div', { class: 'chips skillpick' }), grid = el('div', { class: 'grid' });
    let skill = '';
    v.append(el('p', { class: 'dim', style: 'margin:0 0 12px', text: 'Freelancers who made their BriefReady profile public. The numbers come from their real work in BriefReady, not from what they say about themselves.' }), el('div', { class: 'bar' }, q), chipRow, grid);
    const card = (F, i) => { const st = F.stats || {}; const yrs = st.since ? new Date(st.since).toLocaleDateString([], { month: 'short', year: 'numeric' }) : '';
      return el('article', { class: 'lc fl', style: '--d:' + (RM ? 0 : Math.min(i, 8) * .05) + 's' },
        el('div', { class: 'meta', text: [F.role, F.location, F.availability].filter(Boolean).join(' · ') + (F.sample ? ' · sample profile' : '') }),
        el('h3', null, el('span', { class: 'av', 'aria-hidden': 'true', text: (F.name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() }), F.name || F.slug),
        F.headline ? el('p', { class: 'req', text: F.headline }) : null,
        el('div', { class: 'flstats' }, el('div', null, el('b', { text: String(st.signed || 0) }), el('span', { text: 'briefs signed' })), el('div', null, el('b', { text: st.avgClarity != null ? String(st.avgClarity) : '—' }), el('span', { text: 'avg clarity' })), el('div', null, el('b', { text: yrs || '—' }), el('span', { text: 'on BriefReady since' }))),
        el('div', { class: 'chips' }, F.rate ? el('span', { class: 'money', text: F.rate }) : null, ...F.skills.slice(0, 5).map(s => el('span', { text: s }))),
        el('div', { class: 'acts' }, el('a', { class: 'btn sm', href: 'profile.html?u=' + encodeURIComponent(F.slug), target: '_blank', rel: 'noopener', text: 'View profile ↗' }), el('button', { class: 'btn ghost sm', type: 'button', text: 'Post a project for them', onclick: () => { sessionStorage.setItem('br_post_skills', F.skills.slice(0, 3).join(', ')); go('post'); } }))); };
    const load = async () => { let j; try { j = await api('freelancers?q=' + encodeURIComponent(q.value) + '&skill=' + encodeURIComponent(skill)); } catch (e) { grid.replaceChildren(el('div', { class: 'empty', text: e.message === 'offline' ? 'Finding freelancers needs the server — you are offline.' : e.message })); return; }
      chipRow.replaceChildren(...j.skills.map(s => el('button', { type: 'button', class: 'chip' + (s === skill ? ' on' : ''), 'aria-pressed': String(s === skill), text: s, onclick: () => { skill = skill === s ? '' : s; load(); } })));
      grid.replaceChildren(...(j.freelancers.length ? j.freelancers.map(card) : [el('div', { class: 'empty', text: 'No public profiles match. Freelancers can make theirs public from the command centre → account → Profile.' })])); };
    let t = 0; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); }); load();
  }
  // attachments: read a picked file as base64 and send it with the post
  const FILE_OK = /^(image\/(png|jpe?g|webp|gif)|application\/pdf|text\/plain)$/;
  const readB64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(new Error('Could not read ' + f.name)); r.readAsDataURL(f); });
  async function uploadFiles(id, files) { let n = 0; for (const f of files) { if (!FILE_OK.test(f.type)) { toast(f.name + ': only photos, PDFs and text files', 'warn'); continue; } if (f.size > 1000000) { toast(f.name + ' is over 1 MB', 'warn'); continue; }
    try { await api('market/' + id + '/files', { name: f.name, type: f.type, data: await readB64(f) }); n++; } catch (x) { toast(f.name + ': ' + x.message, 'warn'); } } return n; }
  async function openFile(L, f) { if (!signed) return toast('Sign in to open attachments', 'warn');
    try { const r = await fetch('api/market/' + L.id + '/files/' + f.id, { headers: { authorization: 'Bearer ' + sess.token } }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Could not open the file');
      const u = URL.createObjectURL(await r.blob()); const a = el('a', { href: u, target: '_blank', rel: 'noopener', download: /^image\/|pdf$/.test(f.type) ? null : f.name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } catch (x) { toast(x.message, 'warn'); } }
  function filesBox(L, onChange) {
    const kb = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
    const box = el('div', { class: 'mfiles' }, el('p', { class: 'kicker', text: 'Attachments · ' + L.files.length }));
    box.append(el('ul', null, L.files.map(f => el('li', null, el('button', { class: 'linkish', type: 'button', onclick: () => openFile(L, f) }, (f.type === 'application/pdf' ? '📎 ' : /^image/.test(f.type) ? '▦ ' : '📎 ') + f.name), el('small', { class: 'dim', text: ' · ' + kb(f.size) }),
      L.mine ? el('button', { class: 'chip', type: 'button', 'aria-label': 'Remove ' + f.name, text: '✕', onclick: async () => { try { await api('market/' + L.id + '/files/' + f.id, null, 'DELETE'); onChange(); } catch (x) { toast(x.message, 'warn'); } } }) : null))));
    if (!signed && L.files.length) box.append(el('p', { class: 'mono dim', style: 'font-size:11px', text: 'Sign in to open attachments.' }));
    if (L.mine && L.files.length < 6) { const inp = el('input', { type: 'file', multiple: true, accept: 'image/*,application/pdf,text/plain', hidden: true, onchange: async () => { const n = await uploadFiles(L.id, [...inp.files].slice(0, 6 - L.files.length)); if (n) { toast(n + ' file' + (n === 1 ? '' : 's') + ' added', 'ok'); onChange(); } } });
      box.append(inp, el('button', { class: 'btn ghost sm', type: 'button', text: '📎 Add files', onclick: () => inp.click() })); }
    return L.files.length || L.mine ? box : null;
  }
  function post(v) {
    const f = { title: el('input', { class: 'inp', maxlength: 90, placeholder: 'e.g. Website for my bakery in Pune' }), request: el('textarea', { class: 'inp', placeholder: 'Describe it the way you would on WhatsApp — what you need, pages or features, when, budget, who gives the photos…' }),
      budget: el('input', { class: 'inp', placeholder: '₹40,000 (or a range)' }), deadline: el('input', { class: 'inp', placeholder: '15 March 2027' }), skills: el('input', { class: 'inp', placeholder: 'Webflow, SEO, Hindi copy', value: sessionStorage.getItem('br_post_skills') || '' }), files: el('input', { class: 'inp', type: 'file', multiple: true, accept: 'image/*,application/pdf,text/plain' }),
      type: el('select', { class: 'inp' }, ['Website', 'Online store', 'Mobile app', 'Logo & branding', 'Video / reel', 'Social media', 'Other'].map(x => el('option', { text: x }))) };
    const ring = el('div', { class: 'ring', style: '--v:0' }, el('b', { text: '0' })), ql = el('ul', { class: 'qlist' }), sum = el('p', { class: 'dim', style: 'margin:0', text: 'Start typing — the check runs as you write.' }), err = el('p', { class: 'err', role: 'alert' });
    const check = () => { const text = f.request.value + (f.budget.value ? '\nBudget ' + f.budget.value : '') + (f.deadline.value ? '\nBy ' + f.deadline.value : ''); if (text.trim().length < 8) return;
      const r = E.analyze(text), miss = E.SLOTS.filter(s => r.slotStatus[s.id] === 'missing'), vag = r.vague.length; ring.style.setProperty('--v', r.scores.clarity); ring.firstChild.textContent = r.scores.clarity;
      sum.textContent = r.scores.clarity >= 70 ? 'Clear enough to quote on. Freelancers will still confirm details with you.' : miss.length + ' decision' + (miss.length === 1 ? '' : 's') + ' missing' + (vag ? ' · ' + vag + ' vague word' + (vag === 1 ? '' : 's') : '') + '. Answering these now gets you better quotes:';
      ql.replaceChildren(...r.questions.slice(0, 5).map(q => el('li', { text: q.q })), ...(r.questions.length ? [] : [el('li', { class: 'ok', text: 'Nothing important is missing.' })])); };
    let t = 0; [f.request, f.budget, f.deadline].forEach(x => x.addEventListener('input', () => { clearTimeout(t); t = setTimeout(check, 150); }));
    v.appendChild(el('div', { class: 'post' },
      el('div', { class: 'stack' }, el('label', { class: 'f' }, 'Title', f.title), el('label', { class: 'f' }, 'What do you need?', f.request), el('div', { class: 'row2' }, el('label', { class: 'f' }, 'Budget', f.budget), el('label', { class: 'f' }, 'Deadline', f.deadline)),
        el('div', { class: 'row2' }, el('label', { class: 'f' }, 'Kind of project', f.type), el('label', { class: 'f' }, 'Skills (comma separated)', f.skills)),
        el('label', { class: 'f' }, 'Attachments (optional) · photos, PDFs or text · up to 6, 1 MB each', f.files), err,
        el('button', { class: 'btn pri', type: 'button', text: 'Post the project', onclick: async e => { err.textContent = ''; e.target.disabled = true;
          try { const body = { title: f.title.value, request: f.request.value + (f.budget.value ? '\nBudget: ' + f.budget.value : '') + (f.deadline.value ? '\nDeadline: ' + f.deadline.value : ''), budget: f.budget.value, deadline: f.deadline.value, skills: f.skills.value, type: f.type.value };
            const j = await api('market', body); sessionStorage.removeItem('br_post_skills'); const nf = f.files.files.length ? await uploadFiles(j.listing.id, [...f.files.files].slice(0, 6)) : 0; toast('Posted — clarity ' + j.listing.clarity + '/100' + (nf ? ' · ' + nf + ' file' + (nf === 1 ? '' : 's') + ' attached' : ''), 'ok'); go('mine'); } catch (x) { err.textContent = x.message; e.target.disabled = false; } } })),
      el('aside', { class: 'check', 'aria-live': 'polite' }, el('p', { class: 'kicker', text: 'Brief check · before it goes live' }), el('div', { style: 'display:flex;gap:14px;align-items:center' }, ring, sum), ql,
        el('p', { class: 'mono dim', style: 'font-size:11px;margin:12px 0 0', text: 'Same rules engine as the command centre · runs in your browser · nothing is invented' }))));
  }

  // one project: the request, highlighted; what is missing; apply (freelancer) or review applications (client)
  async function detail(id) {
    let j; try { j = await api('market/' + id); } catch (e) { return toast(e.status === 401 ? 'Sign in to open projects' : e.message, 'warn'); }
    const L = j.listing, close = () => { clearInterval(pollT); d.remove(); };
    const body = el('div', { class: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': L.title });
    const d = el('div', { class: 'dlg', onclick: e => { if (e.target === d) close(); } }, body); d.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    body.append(el('div', { style: 'display:flex;justify-content:space-between;gap:10px' }, el('p', { class: 'kicker', text: (L.type || 'Project') + ' · by ' + L.by + ' · ' + ago(L.created) }), el('button', { class: 'btn ghost sm', type: 'button', text: 'Close', onclick: close })),
      el('h2', { text: L.title }), clar(L.clarity), el('div', { class: 'chips', style: 'margin:10px 0' }, L.budget ? el('span', { class: 'money', text: L.budget }) : null, L.deadline ? el('span', { text: '⏱ ' + L.deadline }) : null, ...L.skills.map(s => el('span', { text: s }))),
      marked(L.request), el('p', { class: 'mono dim', style: 'font-size:11px', text: 'Green = stated by the client · amber = vague, needs a question' }),
      L.missing.length ? el('div', null, el('p', { class: 'kicker', text: 'Still missing · ' + L.missing.length }), el('div', { class: 'chips' }, L.missing.map(m => el('span', { class: 'm', text: m })))) : null,
      filesBox(L, () => { close(); detail(id); }));
    if (L.mine) body.append(el('p', { class: 'kicker', style: 'margin-top:20px', text: 'Applications · ' + j.apps.length }), ...(j.apps.length ? j.apps.map(A => appCard(A, true, L)) : [el('div', { class: 'empty', text: 'No applications yet.' })]));
    else if (j.apps.length) body.append(el('p', { class: 'kicker', style: 'margin-top:20px', text: 'Your application' }), appCard(j.apps[0], false, L));
    else if (L.status === 'open') body.append(applyForm(L, () => { close(); detail(id); }));
    document.body.appendChild(d); (body.querySelector('button') || body).focus();
  }
  function applyForm(L, done) {
    const prop = el('textarea', { class: 'inp', placeholder: 'How you would do it, what you have built before, what is included…' }), price = el('input', { class: 'inp', placeholder: '₹38,000' }), days = el('input', { class: 'inp', placeholder: '14 days' }), err = el('p', { class: 'err', role: 'alert' });
    const picks = L.questions.map(q => { const c = el('input', { type: 'checkbox', checked: true }); return [c, q]; });
    return el('div', { class: 'stack', style: 'margin-top:20px;display:flex;flex-direction:column;gap:10px' }, el('p', { class: 'kicker', text: 'Apply' }), el('label', { class: 'f' }, 'Your proposal', prop), el('div', { class: 'row2' }, el('label', { class: 'f' }, 'Your price', price), el('label', { class: 'f' }, 'Time needed', days)),
      picks.length ? el('fieldset', { style: 'border:1px solid var(--line2);padding:10px 12px' }, el('legend', { class: 'mono dim', style: 'font-size:11px;padding:0 6px', text: 'Ask the client (suggested by BriefReady)' }), picks.map(([c, q]) => el('label', { style: 'display:flex;gap:8px;align-items:flex-start;font-size:14px;margin:6px 0' }, c, q))) : null, err,
      signed ? el('button', { class: 'btn pri', type: 'button', text: 'Send application', onclick: async e => { err.textContent = ''; e.target.disabled = true; try { await api('market/' + L.id + '/apply', { proposal: prop.value, price: price.value, days: days.value, questions: picks.filter(([c]) => c.checked).map(([, q]) => q) }); toast('Application sent', 'ok'); done(); } catch (x) { err.textContent = x.message; e.target.disabled = false; } } }) : gate('apply'));
  }
  function appCard(A, own, L) {
    const box = el('div', { class: 'app' }), chatBox = el('div', { class: 'chat', hidden: true }), inp = el('input', { class: 'inp', placeholder: 'Message…', 'aria-label': 'Message' });
    const loadChat = async () => { try { const j = await api('market/app/' + A.id + '/msgs'); chatBox.replaceChildren(...(j.msgs.length ? j.msgs.map(m => el('p', { class: m.mine ? 'me' : '' }, el('small', { text: (m.mine ? 'You' : m.name) + ' · ' + ago(m.at) }), m.text)) : [el('p', { class: 'dim', text: 'No messages yet — say hello.' })])); chatBox.scrollTop = 1e9; } catch (e) {} };
    const send = async () => { const t = inp.value.trim(); if (!t) return; inp.value = ''; try { await api('market/app/' + A.id + '/msgs', { text: t }); loadChat(); } catch (x) { toast(x.message, 'warn'); } };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
    const setSt = async st => { try { const r = await api('market/app/' + A.id + '/status', { status: st }); toast(st === 'accepted' ? 'Accepted — the brief is now in their command centre' : 'Marked ' + st, 'ok'); A.status = r.status; box.replaceWith(appCard(A, own, L)); } catch (x) { toast(x.message, 'warn'); } };
    const NEXT = { pending: ['shortlisted', 'changes', 'accepted', 'declined'], shortlisted: ['changes', 'accepted', 'declined'], changes: ['shortlisted', 'accepted', 'declined'] }[A.status] || [];
    const LAB = { shortlisted: '☆ Shortlist', changes: '✎ Ask for changes', accepted: '✓ Accept', declined: '✕ Decline' };
    box.append(el('header', null, el('div', null, el('b', { text: own ? A.name : 'Sent ' + ago(A.created) }), own && A.profile ? el('a', { href: 'profile.html?u=' + A.profile.slug, target: '_blank', rel: 'noopener', class: 'mono', style: 'font-size:12px;margin-left:8px', text: 'profile ↗' }) : null, own && A.profile && A.profile.headline ? el('div', { class: 'dim', style: 'font-size:13px', text: A.profile.headline }) : null), el('span', { class: 'st ' + A.status, text: A.status })),
      el('p', { style: 'margin:8px 0;white-space:pre-wrap;line-height:1.5', text: A.proposal }), el('div', { class: 'chips' }, A.price ? el('span', { class: 'money', text: A.price }) : null, A.days ? el('span', { text: '⏱ ' + A.days }) : null),
      A.questions && A.questions.length ? el('div', { style: 'margin-top:8px' }, el('p', { class: 'mono dim', style: 'font-size:11px;margin:0 0 4px', text: 'QUESTIONS FOR THE CLIENT' }), el('ul', { class: 'qlist' }, A.questions.map(q => el('li', { text: q })))) : null,
      el('div', { class: 'acts' }, own ? NEXT.map(st => el('button', { class: 'btn sm' + (st === 'accepted' ? ' pri' : st === 'declined' ? ' ghost' : ''), type: 'button', text: LAB[st], onclick: () => st === 'accepted' && !confirm('Accept ' + A.name + ' for “' + L.title + '”? The project becomes a brief in their command centre.') ? null : setSt(st) })) : null,
        el('button', { class: 'btn ghost sm', type: 'button', text: '💬 Chat' + (A.unread ? ' (' + A.unread + ')' : ''), onclick: () => { chatBox.hidden = !chatBox.hidden; comp.hidden = chatBox.hidden; clearInterval(pollT); if (!chatBox.hidden) { loadChat(); pollT = setInterval(() => { if (!document.hidden) loadChat(); }, 5000); inp.focus(); } } })),
      chatBox);
    const comp = el('div', { class: 'comp', hidden: true }, inp, el('button', { class: 'btn sm', type: 'button', text: 'Send', onclick: send })); box.append(comp);
    return box;
  }
  addEventListener('hashchange', () => { const k = location.hash.slice(1); if (TABS.some(t => t[0] === k) && k !== tab) { tab = k; render(); } });
  if (!TABS.some(t => t[0] === tab)) tab = 'browse';
  render();
})();
