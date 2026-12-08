/* BriefReady user guide — one source for the in-app guide (console), the public guide page (guide.html)
 * and docs/USER-GUIDE.md. Every section: what the tool is for, how to use it, and how it works inside. */
(function (root) {
  'use strict';
  const G = [
    // ---------------- start here ----------------
    { id: 'start', group: 'Start here', icon: '◎', title: 'How BriefReady works (the one rule)',
      what: 'BriefReady turns a messy client message into a project brief you can build from. The one rule: nothing becomes "Confirmed" unless the client\'s own words say it. Everything else is "Unclear" (said, but vaguely) or "Missing" (never said) — and each of those becomes a question for the client.',
      steps: ['Paste the client\'s message (or pick a sample / demo).', 'Read the three columns: Confirmed · Unclear · Missing.', 'Fix the brief, send the questions, let the client answer and review on their own link.', 'Price it, sign it off, and track every later change.'],
      how: ['The review runs in your browser with a rules engine: no AI is needed and nothing is invented.', 'It checks 14 decisions every project must settle (type, pages, features, deadline, content owner, definition of done, budget, devices, design, hosting, audience, approver, revisions, support).', 'Every finding keeps the exact position of the words it came from, so you can always click through to the evidence.'] },
    { id: 'signin', group: 'Start here', icon: '⎆', title: 'Sign in, demo account and your data',
      what: 'Use your own account, or press "Log in with the demo account" to explore with four ready-made projects.',
      steps: ['On the sign-in page press "Log in with the demo account" — you get your own private copy, so nobody else sees your edits.', 'Or create an account with email and password.', 'Or press "Just trying it? Continue without an account" — everything then stays in this browser only.'],
      how: ['Signed-in briefs are stored on the server (shared storage), so they survive a refresh and work on any device.', 'Passwords are hashed (PBKDF2) and sessions are stored only as hashes.', 'Demo copies are deleted automatically after 3 days.'] },
    { id: 'layout', group: 'Start here', icon: '▦', title: 'The command centre at a glance',
      what: 'Left: your briefs and the sidebar panels. Middle: the tools for the open brief, as tabs. Right: the CLARA thread (assistant and activity). Top: search, language, sound, alerts, guided tour, shortcuts and your account.',
      steps: ['Tabs 1–3 are the core: Analyze → Brief → Client questions.', 'Press "More tools" to show tabs 4–9: Timeline & effort, Proposal & invoice, Map, Change log, Sign-off, Test lab.', 'Press 1–9 on the keyboard to jump between tabs.'],
      how: ['Every tab works on the brief that is open on the left. Switching brief switches every tab.'] },

    // ---------------- core ----------------
    { id: 'analyze', group: 'Core workflow', icon: '1', title: 'Analyze request', open: 0,
      what: 'Paste a client message and get the three-colour review, risk gauges, red flags and "usually needed" items.',
      steps: ['Paste the message into the box (it analyses automatically on paste), or press a sample chip, or "Import file".', 'Optional: add the client\'s name and city (used for questions, time zones and holidays).', 'Read the gauges: Clarity (how much is decided) and three risks — scope, timeline, money.', 'Click any highlighted words in "Original wording" to see the evidence for that label.', 'On an Unclear or Missing item press "✓ Client confirmed…" to record what the client told you on a call.', 'Check "Red flags for you" and "Usually needed — not in the request", tick what you have handled, or add a suggested question.'],
      how: ['Vague words ("modern", "ASAP", "सस्ता") are matched from a list of 280+ vague words and 40+ hedges in English, Hinglish, Hindi and Marathi; each one makes its decision Unclear and adds a question.', 'Hedges ("maybe", "शायद") downgrade a Confirmed item to Unclear — a maybe is not a commitment.', 'Red flags are risky terms for you (unlimited revisions, payment only after launch, "exposure", equity instead of fee, free sample work, outcome guarantees, big product + small budget, rush, open-ended scope).', '"Usually needed" items (domain, hosting, SSL, privacy policy, DPDP consent, payment KYC, backups, analytics, accessibility) are suggestions only — they never become Confirmed.'] },
    { id: 'brief', group: 'Core workflow', icon: '2', title: 'Brief', open: 1,
      what: 'The editable brief and the deliverables checklist.',
      steps: ['Click any value to edit it — edits save automatically and show "edited by you" (press "revert" to undo).', 'Tick deliverables on the checklist as you build them; the progress bar and the sidebar update.', 'Red checklist lines are decisions the client still owes: press "✓ Client confirmed…" to settle them.', 'Export: "⬇ PDF", "⬇ Designed HTML", "Copy full draft brief", plain text, .md or .json.'],
      how: ['Only confirmed values are pre-filled; everything else reads "To be confirmed" until the client settles it.', 'The checklist is built from confirmed type, pages, features, devices, content, design and hosting.'] },
    { id: 'questions', group: 'Core workflow', icon: '3', title: 'Client questions and the answers loop', open: 2,
      what: 'The questions to send, a ready message, and the loop that checks the client\'s answers.',
      steps: ['Untick any question you do not want to send. "Must ask" questions come first.', 'Pick a tone — Friendly, Formal or WhatsApp short — and, for Hindi or Marathi requests, the language of the message.', 'Copy it, read it aloud, or open it in WhatsApp or email.', 'When the client replies, paste the answers into "Client answers loop" and press "Apply answers & re-check".', 'Answers that are not real answers ("idk", "ASAP", a past date, ₹50) are held back; press "Copy follow-up for the client" to ask again politely.', '"History" shows every version of the brief and what changed.'],
      how: ['Each answer line is matched to a decision and validated (a deadline must be a real future date, a budget must be a sensible number, a page answer needs a count or a list) before it can confirm anything.', 'A newer answer replaces an older value, and the old value is kept as history.'] },

    // ---------------- Round 3 ----------------
    { id: 'evidence', group: 'Round 3 improvements', icon: '⚖', title: 'Evidence Engine: contradictions and "why this label"', open: 0,
      what: 'Catches a client saying two different things — two budgets, two deadlines, two page counts — and shows the reason behind every line.',
      steps: ['Open Demo 4 (or the "two budgets" sample).', 'The card "The client said two different things" shows both quotes side by side, with the words around them.', 'If you already know which is final, press "✓ This one is final". Otherwise the question goes first in the client message.', 'Click any line to open its evidence: Source (the request, the client\'s answer, AI, or you), Rule, Evidence, and any contradiction.', 'When the client later answers with a new value, "Updated by the client\'s answers" shows old → new.'],
      how: ['The engine collects every amount (₹, $, k, lakh, हज़ार), every delivery date and every page count, and compares them.', 'Two different values inside the request = a contradiction: both stay Unclear, nothing is guessed.', 'A different value inside the client\'s answers = an update: the newer one wins and the old one is kept as history.', 'Hosting costs, monthly fees, percentages and ranges are not mistaken for a second budget (0 false alarms on the test set).'] },
    { id: 'indic', group: 'Round 3 improvements', icon: 'अ', title: 'Hindi and Marathi requests', open: 0,
      what: 'Requests written in Devanagari are understood — and the questions go back in the client\'s language.',
      steps: ['Paste a Hindi or Marathi message (or press the "हिन्दी" / "मराठी" sample).', 'A note says which language was detected. Quotes stay in the client\'s own script.', 'On Client questions, switch the message between English and हिन्दी / मराठी.', 'The client workspace link opens in that language too.'],
      how: ['Reads dates like "15 मार्च 2027 तक" and "अगले शुक्रवार तक", amounts like "40 हज़ार", "डेढ़ लाख", "30-40 हज़ार", Devanagari digits (५), pages ("5 पेजची"), features, who provides content, approver and revisions.', '150 Hindi/Marathi vague words and hedges ("जल्दी", "सस्ता", "शायद", "लवकर").', 'Tamil, Bengali, Gujarati and other scripts are detected and named honestly; their numbers and ₹ amounts are read, but their words are not understood yet.'] },
    { id: 'workspace', group: 'Round 3 improvements', icon: '⇄', title: 'Client workspace — your side', open: 2,
      what: 'Give the client their own link, then follow everything they do from the Client questions tab.',
      steps: ['On Client questions, scroll to "Client workspace" and press "Create client workspace link" (Demo 4 already has one).', 'Send it with "Copy link" or "Send on WhatsApp". Press "Open as the client ↗" to see their side.', 'Watch the status: opened (how many times), answered, and the line-by-line review (agreed / questions / changes).', '"The client asked about these lines" lists their questions and change notes.', 'Change requests: press "✓ Accept (+hours)" or "✕ Decline" (with a reason the client sees). Accepted hours go into the Change log.', 'Set the shared status: "Mark In progress", "Mark Delivered" or "Automatic".', 'After you edit the brief, press "Share latest brief" — any line that changed must be reviewed again.'],
      how: ['The status the client sees is computed: Needs answers → In review (they answered or reviewed) → Agreed (every line agreed and no change pending) → In progress → Delivered (set by you).', 'The client never sees your private labels, red flags or notes — only the brief values and their own words.', 'You get a live alert when the client opens, answers, reviews or asks for a change. The panel also refreshes every 30 seconds.', 'Links last 30 days; each answer, review and change request is rate-limited.'] },
    { id: 'clientpage', group: 'Round 3 improvements', icon: '☺', title: 'Client workspace — the client\'s side',
      what: 'What your client sees when they open the link. No account and no app needed.',
      steps: ['A status tracker at the top: Needs your answers → In review → Agreed → In progress → Delivered.', '1 · Answer the questions — by typing, by speaking (🎙), or with "I don\'t know yet", which stays open instead of being guessed.', '2 · Check the brief, line by line — ✓ Agree, ? Question or ✎ Change (a note is required for a question or change).', '3 · Ask for a change — they see straight away "about N h of extra work", then whether you accepted or declined it.'],
      how: ['The page is written in English, Hindi or Marathi (the client can switch language at the top).', 'The extra-work estimate uses the same engine: named features carry hours; otherwise a page adds about 6 h and anything else about 4 h.'] },

    // ---------------- more tools ----------------
    { id: 'timeline', group: 'More tools', icon: '4', title: 'Timeline & effort', open: 3,
      what: 'Is the deadline realistic, how many hours should you quote, and what is the budget in your currency?',
      steps: ['Set the client\'s city on the Analyze tab (for their country\'s public holidays).', '"Deadline reality check" shows working days until the deadline, holidays in between, and whether your hours fit.', 'Choose the hours to quote with − / +, by typing, or with the slider: Lean = best case, Plan = most likely, Safe = with a buffer.', '"Budget · live exchange rates" converts the client\'s budget into other currencies.'],
      how: ['Effort band: a base for the project type + extra pages + each named feature, widened for every Unclear or Missing decision. Lean is the optimistic end, Plan the most likely, Safe includes a buffer.', 'Capacity = working days × 6 focused hours. Weekends and public holidays (from date.nager.at, for the client\'s country) are skipped.', 'It warns if the deadline is on a weekend or a holiday, already past, or too tight for the likely hours.', 'Exchange rates are live (open.er-api.com, frankfurter.app); with no internet it says so instead of guessing.'] },
    { id: 'proposal', group: 'More tools', icon: '5', title: 'Proposal & invoice', open: 4,
      what: 'Turn the brief into a priced proposal with GST, three payment milestones and a scan-to-pay UPI code.',
      steps: ['Enter your hourly rate, currency and any discount; tick GST 18% if you are GST-registered.', 'Add your name and UPI ID (for example name@okbank) to get a QR code for the advance.', 'Check the milestones table: Advance (30%) when the brief is signed, Design approved (40%), Launch & handover (30%) on the deadline.', 'Tick a milestone when the client pays — you get a "Payment received" alert and the progress bar moves.', 'Add milestones to Google Calendar or download them as a calendar file (.ics).', 'Export: "⬇ PDF", "⬇ Designed HTML", "Copy proposal".'],
      how: ['Total = hours (from Timeline) × rate − discount, + 18% GST when INR and ticked.', 'It warns when your total is above the budget the client stated, so you can trim scope or explain the gap.', 'The proposal lists only confirmed scope; everything else is listed as "Not included until confirmed".', 'The UPI QR is a standard upi:// payment link that any UPI app can open. (Automatic payment confirmation through Razorpay is planned once keys are added.)'] },
    { id: 'map', group: 'More tools', icon: '6', title: 'Client time zones — map and best call times', open: 5,
      what: 'See where your clients are, who you can call right now, and the best times for a call this week.',
      steps: ['The world map plots cities on every continent, plus any city you pick for a client on the Analyze tab.', '"Clients you can call right now" lists clients currently inside their working hours.', '"Best times to call" gives the next three one-hour slots inside both working days.', '"Change since yesterday" shows whether today is a better or worse day to reach each client.'],
      how: ['Call score = the overlap between your working day (9:00–19:00) and theirs (9:00–18:00), from 0 to 100.', 'Weekends and public holidays in the client\'s country cut the score to a quarter.', 'Time zones come from the browser\'s own time-zone data, so daylight-saving changes are handled.'] },
    { id: 'ledger', group: 'More tools', icon: '7', title: 'Change log — scope creep and hours', open: 6,
      what: 'After the brief is signed, check every new client request against it, and keep a tamper-proof log of extra hours.',
      steps: ['Paste a new client message into "Is this new request extra work?" and press "Check against the signed brief".', 'Anything new (a feature, pages, a device) is listed with an hours estimate. Press "+ post change request" to log it.', 'Accepted change requests from the client workspace are logged automatically.', '"Check nothing was altered" verifies the whole log; "Download CSV" exports it.'],
      how: ['Signing the brief posts the baseline hours; every later change is a new entry.', 'Each entry is recorded twice — where the hours went and who approved them — so the totals always balance.', 'Each entry also stores a SHA-256 hash of the entry before it. Editing any old line breaks the chain, and the check shows exactly where.'] },
    { id: 'sign', group: 'More tools', icon: '8', title: 'Sign-off — proof of agreement', open: 7,
      what: 'Approve the agreed brief and get a fingerprint that proves later that nothing changed.',
      steps: ['Check the readiness note: it warns if any must-ask decision is still open.', 'Hold "Hold to approve" for 1.2 seconds (or hold the A key). Letting go early cancels, so nothing is approved by accident.', 'Download the sign-off certificate (PDF or designed HTML), or copy the sign-off text.', 'Later, press "Verify fingerprint" to prove the brief is unchanged.'],
      how: ['The fingerprint is a SHA-256 hash of the title, the request, the answers, the brief values and your edits.', 'Changing even one character gives a completely different fingerprint, so any later edit is detected.', 'Signing also posts the baseline hours to the Change log. (Client e-sign with a one-time code is planned once an email service is connected.)'] },
    { id: 'lab', group: 'More tools', icon: '9', title: 'Test lab — proof the engine works', open: 8,
      what: 'Runs 100 hand-labelled client messages (English, Hinglish, Hindi, Marathi) live in your browser and shows the scores.',
      steps: ['Read the gauges: vague words flagged correctly / caught, missing details caught, contradictions caught, stated details found, and speed.', '"Accuracy by language" splits the same tests by the language of the message.', 'The table shows every test message with its results.', 'Try the Assumption Firewall: type a detail the client never said and press "Inject" — it is blocked.'],
      how: ['Each test message has the correct answers written by hand. The engine\'s output is compared with them every time you open the tab.', 'Honest note: the tests were also used to improve the rules. The last 55 were labelled before the engine saw them, and their first unseen score is shown separately.', 'The Firewall accepts a proposed detail only if its quote is found word for word in the request.'] },

    // ---------------- helpers ----------------
    { id: 'clara', group: 'Helpers', icon: '☻', title: 'CLARA, the assistant', open: 'clara',
      what: 'The robot in the corner (and the box on the right). Ask it about the open brief in plain words.',
      steps: ['Press the robot or "/" and ask, for example: "what is missing?", "vague words?", "effort?", "deadline?", "first question?".', 'Its answers and the app\'s activity appear in the CLARA thread on the right.'],
      how: ['CLARA only answers with numbers the engine computed. A built-in critic rejects any reply that contains a number the engine did not produce.', 'It answers in English or Hindi, following the interface language.'] },
    { id: 'palette', group: 'Helpers', icon: '⌘', title: 'Command palette and keyboard shortcuts', open: 'palette',
      what: 'Do almost anything from the keyboard.',
      steps: ['Ctrl/⌘ K opens the palette: paste a long request to analyse it at once, or type to find an action — go to a tab, load a sample, open a brief, copy the client questions, new or delete brief, download the brief / proposal / sign-off PDF, ask CLARA, change language, toggle sound, replay the tour.', 'Shortcuts: 1–9 switch tabs · / ask CLARA · j / k move through findings · Enter open the evidence · hold A to approve on Sign-off · Esc close · ? show the list.'],
      how: ['The "⌨ Shortcuts" button in the top bar shows the same list.'] },
    { id: 'import', group: 'Helpers', icon: '⇪', title: 'Import a WhatsApp chat, email or file',
      what: 'Bring in a real conversation instead of copying it by hand.',
      steps: ['Press "Import file" (Analyze tab) or "⇪ Import chat / email file" (sidebar), or drop a file anywhere on the page.', 'WhatsApp: in the chat, choose "Export chat" (without media) and import the .txt.', 'Email: import the .eml file. Plain .txt and .md also work.'],
      how: ['For a WhatsApp export, timestamps are removed and only the client\'s messages are kept (yours are dropped); the client\'s name is filled in.', 'For an email, the subject and body are kept and HTML is stripped.'] },
    { id: 'templates', group: 'Helpers', icon: '✦', title: 'Samples, templates and demos',
      what: 'Ways to start without a real client message.',
      steps: ['Sample chips on the Analyze tab: vague, clear, app, hinglish, हिन्दी, मराठी, two budgets.', '"✦ Start from a template" in the sidebar creates a new brief from a typical request: Restaurant website, Clinic booking site, Online store, Portfolio, Mobile app.', 'The demo account includes four complete projects: Sweet Crumbs (answers loop), Dr. Mehta (Hinglish app), Thread & Wick (signed, with a change log) and Sharma Sweets (Hindi, two budgets, client workspace in use).'],
      how: ['Demo projects are added once per account. A demo you delete stays deleted.'] },
    { id: 'sidebar', group: 'Helpers', icon: '☰', title: 'Sidebar panels',
      what: 'Live summaries of your work, under the brief list.',
      steps: ['Workspace: number of briefs, average clarity, signed briefs, urgent questions.', 'Your clients usually forget: the decisions most often missing across all your briefs — worth asking every new client up front.', 'Upcoming deadlines: days left for each brief with an exact deadline.', 'This brief: delivered, paid, questions answered, warnings dealt with, signed.', 'Client\'s local time: their time now and the working hours you share today.', 'Quick actions and Activity (recent analyses with their clarity).'],
      how: ['Everything is recalculated from your briefs whenever something changes.'] },
    { id: 'alerts', group: 'Helpers', icon: '🔔', title: 'Alerts and notifications', open: 'bell',
      what: 'Know when something happens without watching the screen.',
      steps: ['Press the bell to open the Notification centre: recent alerts (client opened the link, answered, reviewed the brief, asked for a change, payment received, all deliverables done) and which delivery channels are on.', 'When the server has push keys, press "Enable phone alerts" to get alerts even when the tab is closed (web push).'],
      how: ['In-app alerts arrive live while the app is open; push messages are encrypted to your browser (Web Push standard).', 'Email alerts and a signed webhook (Slack, Discord or any URL) switch on when their keys are added on the server.'] },
    { id: 'lang', group: 'Helpers', icon: '🌐', title: 'Language, voice and sound',
      what: 'Use the app in your language and by voice.',
      steps: ['The language selector (top bar) switches the interface between 17 languages; Urdu reads right to left.', 'Press 🎙 to dictate a request in any language your browser supports.', '"🔊 Read aloud" (Client questions) reads the message out loud.', '♪ turns the interface sounds on or off.'],
      how: ['Interface translations are stored per language; anything not yet translated falls back to English instead of showing a broken label.', 'Client quotes are never translated — they always stay in the client\'s own words.'] }
  ];

  function render(box, opts) {
    opts = opts || {}; const el = (t, a, ...k) => { const n = document.createElement(t); for (const x in (a || {})) { const v = a[x]; if (v == null) continue; if (x === 'text') n.textContent = v; else if (x === 'class') n.className = v; else if (x.startsWith('on')) n.addEventListener(x.slice(2), v); else n.setAttribute(x, v); } for (const c of k.flat()) if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); return n; };
    box.textContent = ''; const groups = [...new Set(G.map(s => s.group))];
    const nav = el('nav', { class: 'ug-nav', 'aria-label': 'Guide sections' }), body = el('div', { class: 'ug-body' });
    const show = id => { const s = G.find(x => x.id === id) || G[0]; nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', String(b.dataset.id === s.id))); body.textContent = '';
      body.append(...[el('p', { class: 'kicker', text: s.group }), el('h2', { text: s.icon + '  ' + s.title }), el('p', { class: 'ug-what', text: s.what }),
        el('h3', { text: 'How to use it' }), el('ol', null, s.steps.map(x => el('li', { text: x }))),
        el('h3', { text: 'How it works' }), el('ul', null, s.how.map(x => el('li', { text: x }))),
        opts.onOpen && s.open != null ? el('button', { class: 'btn pri', type: 'button', text: 'Open this tool →', onclick: () => opts.onOpen(s.open) }) : null,
        el('div', { class: 'row ug-pn' }, G.indexOf(s) > 0 ? el('button', { class: 'btn ghost sm', type: 'button', text: '← ' + G[G.indexOf(s) - 1].title, onclick: () => show(G[G.indexOf(s) - 1].id) }) : null, G.indexOf(s) < G.length - 1 ? el('button', { class: 'btn ghost sm', type: 'button', text: G[G.indexOf(s) + 1].title + ' →', onclick: () => show(G[G.indexOf(s) + 1].id) }) : null)].filter(Boolean));
      body.scrollTop = 0; if (opts.onShow) opts.onShow(s.id); };
    for (const g of groups) { nav.appendChild(el('p', { class: 'ug-g', text: g })); for (const s of G.filter(x => x.group === g)) nav.appendChild(el('button', { type: 'button', 'data-id': s.id, onclick: () => show(s.id) }, el('i', { text: s.icon }), s.title)); }
    box.append(nav, body); show(opts.start || 'start'); return { show };
  }
  function markdown() {
    const L = ['# BriefReady — user guide', '', 'Every tool in BriefReady: what it is for, how to use it, and how it works inside. The same guide is in the app (📖 User guide) and at `/guide.html`.', ''];
    for (const g of [...new Set(G.map(s => s.group))]) { L.push('## ' + g, ''); for (const s of G.filter(x => x.group === g)) { L.push('### ' + s.icon + ' ' + s.title, '', s.what, '', '**How to use it**', ''); s.steps.forEach((x, i) => L.push((i + 1) + '. ' + x)); L.push('', '**How it works**', ''); s.how.forEach(x => L.push('- ' + x)); L.push(''); } }
    return L.join('\n');
  }
  const api = { SECTIONS: G, render, markdown };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BRGuide = api;
})(typeof self !== 'undefined' ? self : globalThis);
