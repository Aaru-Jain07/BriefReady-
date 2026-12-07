/* BriefReady brief engine — deterministic, no network, runs in browser AND Node.
 * Rule: CODE decides status. Nothing becomes "Confirmed" unless a verbatim quote
 * from the original request backs it (the Assumption Firewall / grounding gate).
 * Any AI suggestion must pass gate() before it can touch the brief.            */
(function (root) {
  'use strict';

  // ---------- decision slots (what a buildable brief must settle) ----------
  const SLOTS = [
    { id: 'type',      label: 'Project type',           pri: 1, w: 8,  q: 'What exactly are we building — a website, a mobile app, an online store, something else?' },
    { id: 'scope',     label: 'Pages / screens',        pri: 1, w: 12, q: 'How many pages or screens are needed, and what are they called (e.g. Home, About, Contact)?' },
    { id: 'features',  label: 'Features',               pri: 1, w: 12, q: 'Which features must work on day one (e.g. contact form, booking, payments, login)?' },
    { id: 'deadline',  label: 'Deadline',               pri: 1, w: 12, q: 'What is the exact delivery date, and is it a hard launch date or a target?' },
    { id: 'content',   label: 'Content owner',          pri: 1, w: 10, q: 'Who will provide the text, photos and logo — you, or should we create them?' },
    { id: 'done',      label: 'Definition of done',     pri: 1, w: 10, q: 'How will we both know the project is finished — who approves it and against what checklist?' },
    { id: 'budget',    label: 'Budget',                 pri: 1, w: 9,  q: 'What budget range have you set for this project?' },
    { id: 'platform',  label: 'Platforms / devices',    pri: 2, w: 6,  q: 'Which devices must it work on — phones, desktops, iOS, Android?' },
    { id: 'design',    label: 'Design & branding',      pri: 2, w: 6,  q: 'Do you have brand colours, a logo or reference designs we must follow?' },
    { id: 'tech',      label: 'Hosting / domain / tech',pri: 2, w: 5,  q: 'Do you already have a domain and hosting, or a platform you want (WordPress, Shopify, custom)?' },
    { id: 'audience',  label: 'Audience',               pri: 2, w: 4,  q: 'Who is the main audience, and what should they do on it?' },
    { id: 'approver',  label: 'Decision maker',         pri: 2, w: 3,  q: 'Who gives final approval on design and launch?' },
    { id: 'revisions', label: 'Revisions',              pri: 3, w: 2,  q: 'How many rounds of revisions are included?' },
    { id: 'support',   label: 'Support after launch',   pri: 3, w: 1,  q: 'Do you need maintenance or support after launch, and for how long?' }
  ];
  const SLOT = Object.fromEntries(SLOTS.map(s => [s.id, s]));

  // ---------- vague-term dictionary (term → why it is unclear + what to ask) ----------
  const V = (terms, slot, why, q) => ({ terms, slot, why, q });
  const VAGUE = [
    V(['modern', 'contemporary', 'trendy', 'fresh look', 'latest'], 'design', 'Means different things to different people.', 'Can you share 2–3 websites whose look you like, and what exactly you like about each?'),
    V(['simple', 'basic', 'minimal', 'minimalist', 'clean', 'simple sa'], 'scope', 'Does not fix the number of pages or features.', 'When you say "simple", how many pages and which features does that mean?'),
    V(['sleek', 'beautiful', 'attractive', 'nice', 'pretty', 'eye-catching', 'stunning', 'cool', 'fancy', 'premium', 'classy', 'sundar', 'accha', 'mast', 'badhiya'], 'design', 'A taste word, not a checkable requirement.', 'What would make you say the design is right — a reference, colours, or a style to avoid?'),
    V(['professional', 'world-class', 'best', 'high quality', 'high-quality', 'top notch', 'top-notch'], 'done', 'Cannot be tested on delivery.', 'What specific standard should the finished work meet for you to approve it?'),
    V(['asap', 'quickly', 'quick', 'fast delivery', 'urgent', 'urgently', 'soon', 'right away', 'immediately', 'jaldi', 'jald', 'at the earliest', 'as soon as possible'], 'deadline', 'No date is stated.', 'What is the latest date this must be live, and why that date?'),
    V(['fast', 'speedy', 'lightning fast', 'blazing'], 'done', 'Performance target not measurable as written.', 'Is there a measurable speed target, e.g. page loads under 2 seconds on 4G?'),
    V(['user-friendly', 'user friendly', 'easy to use', 'intuitive', 'easy'], 'done', 'Usability goal without a test.', 'Who must be able to do what, in how many steps, for it to count as easy to use?'),
    V(['cheap', 'affordable', 'low budget', 'low-budget', 'reasonable', 'budget-friendly', 'sasta', 'not too expensive', 'thoda kam', 'budget kam', 'kam budget', 'kam paise', 'tight budget', 'budget tight', 'limited budget', 'small budget'], 'budget', 'No amount is stated.', 'What is the maximum you can spend, in rupees or dollars?'),
    V(['some', 'a few', 'few', 'several', 'many', 'a lot of', 'lots of', 'multiple', 'various'], 'scope', 'Quantity not specified.', 'Exactly how many do you need?'),
    V(['etc', 'etc.', 'and so on', 'and more', 'stuff like that', 'things like that', 'whatever', 'everything', 'all features', 'all the features', 'and all'], 'features', 'Open-ended list — scope can grow without limit.', 'Please list every item you expect; anything not listed will be quoted separately.'),
    V(['standard', 'normal', 'usual', 'typical', 'regular'], 'features', 'Assumes a shared default that may not exist.', 'What do you consider "standard" here — please list it.'),
    V(['scalable', 'secure', 'robust', 'future-proof', 'flexible', 'dynamic'], 'tech', 'Technical goal without a measurable target.', 'What scale or security requirement should we design for (users, data, compliance)?'),
    V(['engaging', 'interactive', 'unique', 'creative', 'innovative', 'pop', 'wow', 'stand out'], 'design', 'An outcome feeling, not a feature.', 'What specific interaction or element would make it feel that way to you?'),
    V(['seo friendly', 'seo-friendly', 'good seo', 'rank on google'], 'features', 'SEO scope undefined.', 'Is SEO limited to on-page basics, or do you expect keyword research and ongoing work?'),
    V(['like amazon', 'like apple', 'like airbnb', 'like flipkart', 'like zomato', 'like swiggy', 'like uber', 'like netflix', 'like instagram'], 'scope', 'Reference to a huge product — only some parts are realistic.', 'Which specific parts of that product do you actually need?')
  ];
  const HEDGES = ['maybe', 'might', 'possibly', 'perhaps', 'probably', 'could also', 'would be nice', 'nice to have', 'if possible', 'optional', 'not sure', 'i think', 'ideally', 'or something', 'kind of', 'sort of', 'shayad', 'dekh lena', 'tbd', 'later we can', 'around', 'approx', 'approx.', 'approximately', 'roughly', 'lagbhag', 'ish'];

  const PROJECT_TYPES = [
    ['e-commerce store', /\b(e-?commerce|online (store|shop)|webshop|shopify store|sell (products|online))\b/i, 80],
    ['mobile app', /\b(mobile app|android app|ios app|iphone app|app for (android|ios)|play ?store|app ?store)\b/i, 140],
    ['landing page', /\b(landing page|one[- ]page(r)?|single[- ]page (site|website))\b/i, 14],
    ['dashboard / web app', /\b(dashboard|admin panel|web app|portal|saas|crm)\b/i, 90],
    ['logo / branding', /\b(logo|brand identity|branding kit)\b/i, 12],
    ['video', /\b(video|reel|animation|explainer)\b/i, 24],
    ['blog', /\bblog\b/i, 24],
    ['website', /\b(web ?site|site|webpage|web page)\b/i, 32],
    ['app (platform not stated)', /\b(app|application)\b/i, 120]
  ];
  const PAGE_NAMES = ['home', 'homepage', 'about', 'about us', 'contact', 'contact us', 'services', 'pricing', 'blog', 'gallery', 'portfolio', 'faq', 'shop', 'store', 'checkout', 'cart', 'careers', 'team', 'testimonials', 'menu', 'products', 'product page', 'login', 'signup', 'dashboard', 'privacy policy', 'terms'];
  const FEATURES = [
    ['contact form', /\b(contact|enquiry|inquiry|lead) form\b/i, 3], ['online ordering', /\b(online orders?|order online|ordering|order food)\b/i, 14], ['booking / appointments', /\b(book(ing)?s?|appointment|reservation|scheduling)\b/i, 14],
    ['online payments', /\b(payments?|razorpay|stripe|paypal|upi|checkout)\b/i, 14], ['user login / accounts', /\b(log ?in|sign ?up|sign ?in|accounts?|registration|otp)\b/i, 12],
    ['search', /\bsearch\b/i, 6], ['live chat / WhatsApp', /\b(live chat|chatbot|whatsapp)\b/i, 5], ['newsletter', /\b(newsletter|mailing list|subscribe)\b/i, 3],
    ['photo gallery', /\bgallery\b/i, 4], ['map / location', /\b(google maps?|map|location)\b/i, 2], ['blog / CMS', /\b(blog|cms|edit (the )?content)\b/i, 8],
    ['admin panel', /\badmin\b/i, 16], ['analytics', /\b(analytics|google analytics|tracking)\b/i, 2], ['multilingual', /\b(multilingual|hindi and english|english and hindi|multiple languages|translation)\b/i, 10],
    ['notifications', /\b(notifications?|sms alerts?|email alerts?)\b/i, 6], ['shopping cart', /\bcart\b/i, 10], ['reviews / testimonials', /\b(reviews?|testimonials?|ratings?)\b/i, 4],
    ['social media links', /\b(instagram|facebook|linkedin|social (media|links))\b/i, 1], ['dark mode', /\bdark mode\b/i, 4], ['file upload', /\bupload\b/i, 5],
    ['invoices / billing', /\b(invoice|billing)\b/i, 10], ['inventory', /\b(inventory|stock)\b/i, 12], ['video embed', /\b(youtube|video embed)\b/i, 1]
  ];
  const NUMWORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, ek: 1, do: 2, teen: 3, char: 4, paanch: 5 };
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

  // ---------- helpers ----------
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function sentences(text) {
    const out = []; const re = /[^.!?\n]+[.!?]*\n?/g; let m;
    while ((m = re.exec(text))) { const s = m[0].trim(); if (s) out.push({ start: m.index + m[0].indexOf(s), end: m.index + m[0].indexOf(s) + s.length, text: s }); }
    return out;
  }
  // the clause around position i: hedges like "maybe" only cover their own clause (split at , ; and "but"), never the next item
  function clauseAt(text, sent, i) { const s = sent.text, off = i - sent.start; let a = 0, b = s.length; const re = /[,;]|\bbut\b/gi; let m; while ((m = re.exec(s))) { if (m.index < off) a = m.index + m[0].length; else { b = m.index; break; } } return s.slice(a, b); }
  function sentenceAt(sents, i) { return sents.find(s => i >= s.start && i < s.end) || { start: i, end: i, text: '' }; }
  function quote(text, start, end) { return { start, end, text: text.slice(start, end) }; }
  function hedged(t) { const l = t.toLowerCase(); return HEDGES.find(h => new RegExp('(^|\\W)' + esc(h) + '(\\W|$)').test(l)); }
  function findAll(text, re) { const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); const out = []; let m; while ((m = r.exec(text))) { out.push(m); if (m[0] === '') r.lastIndex++; } return out; }

  function parseDate(str, now) {
    const s = str.toLowerCase(); now = now || new Date();
    let m = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]{3})[a-z]*\.?,?\s*(\d{4})?/);
    if (m && MONTHS.includes(m[2])) return roll(new Date(m[3] ? +m[3] : now.getFullYear(), MONTHS.indexOf(m[2]), +m[1]), !m[3], now);
    m = s.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})?/);
    if (m && MONTHS.includes(m[1])) return roll(new Date(m[3] ? +m[3] : now.getFullYear(), MONTHS.indexOf(m[1]), +m[2]), !m[3], now);
    m = s.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/); if (m) return new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]);
    return null;
  }
  function roll(d, noYear, now) { if (noYear && d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d.setFullYear(d.getFullYear() + 1); return d; }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function workingDays(from, to, holidays) {
    const hs = new Set(holidays || []); let n = 0; const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    while (d < to) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w && w !== 6 && !hs.has(ymd(d))) n++; }
    return n;
  }

  // ---------- core analysis ----------
  function analyze(text, opts) {
    opts = opts || {}; const now = opts.now ? new Date(opts.now) : new Date();
    text = String(text || '').replace(/\r/g, '');
    const sents = sentences(text); const items = []; const vague = []; let uid = 0;
    const add = (slot, value, q, status, reason, extra) => {
      const cl = clauseAt(text, sentenceAt(sents, q.start), q.start); const st = status === 'confirmed' && hedged(cl) ? 'unclear' : status;
      items.push(Object.assign({ id: 'i' + (++uid), slot, label: SLOT[slot].label, value, status: st, quote: q, reason: st !== status ? 'Hedged wording ("' + hedged(cl) + '") — not a commitment yet.' : reason, source: 'rules' }, extra || {}));
    };

    // vague terms
    for (const v of VAGUE) for (const term of v.terms) {
      for (const m of findAll(text, new RegExp('(^|[^a-z])(' + esc(term) + ')(?![a-z])', 'gi'))) {
        const s = m.index + m[1].length, e = s + m[2].length;
        if (vague.some(x => s < x.end && e > x.start)) continue;
        vague.push({ term: m[2], start: s, end: e, slot: v.slot, why: v.why, q: v.q, g: VAGUE.indexOf(v) });
      }
    }
    vague.sort((a, b) => a.start - b.start);

    // project type
    let ptype = null;
    { let best = null; for (const [name, re, hrs] of PROJECT_TYPES) { const m = text.match(re); if (m && (!best || m.index < best.m.index)) best = { name, hrs, m }; }
      if (best) { ptype = { name: best.name, hrs: best.hrs }; add('type', best.name, quote(text, best.m.index, best.m.index + best.m[0].length), 'confirmed', 'Stated in the request.'); } }

    // pages / scope
    let pageCount = null;
    const pc = text.match(new RegExp('\\b(\\d{1,3}|' + Object.keys(NUMWORDS).join('|') + ')\\s*(?:-\\s*)?(pages?|screens?|sections?|panne?)\\b', 'i'));
    if (pc) { pageCount = /\d/.test(pc[1]) ? +pc[1] : NUMWORDS[pc[1].toLowerCase()]; add('scope', pageCount + ' ' + pc[2].toLowerCase().replace(/s$/, '') + (pageCount > 1 ? 's' : ''), quote(text, pc.index, pc.index + pc[0].length), 'confirmed', 'Explicit count.'); }
    const named = [];
    for (const p of PAGE_NAMES) { for (const m of text.matchAll(new RegExp('\\b' + esc(p) + '(\\s+(page|section|screen))?\\b(?!\\s+(form|forms|details|number|no\\.?|info|information|email|button|delivery|made|based|us form))' + (p === 'about' ? '(?!\\s+(\\d|(a|an|the|our|my|your|it|this|that|how|what|which|who|when|why|\\w+ing)\\b))' : ''), 'gi'))) if (!named.some(n => n.q.start <= m.index && n.q.end >= m.index + m[0].length)) named.push({ p, q: quote(text, m.index, m.index + m[0].length) }); }
    for (let k = named.length - 1; k >= 0; k--) if (named.some(o => o !== named[k] && o.q.start <= named[k].q.start && o.q.end >= named[k].q.end && (o.q.end - o.q.start) > (named[k].q.end - named[k].q.start))) named.splice(k, 1);
    const isReal = n => !(['login', 'signup', 'checkout', 'cart', 'blog', 'dashboard', 'store', 'shop', 'menu', 'products'].includes(n.p) && !/page|section|screen/i.test(n.q.text));
    const core = named.filter(isReal);
    // a word like "store" or "checkout" only counts as a page when it sits inside the client's own list of pages ("Home, Shop, About and Contact")
    const inList = (n, c) => { const [x, y] = n.q.start < c.q.start ? [n, c] : [c, n]; const gap = text.slice(x.q.end, y.q.start); return gap.length < 25 && /^[\s,&\/]*(and|aur|&)?[\s,]*$/i.test(gap.replace(/\b(pages?|sections?|screens?)\b/gi, '')); };
    const realNamed = named.filter(n => isReal(n) || core.some(c => inList(n, c))).sort((x, y) => x.q.start - y.q.start).filter((n, k, arr) => arr.findIndex(o => o.p === n.p) === k);
    if (realNamed.length) {
      const first = Math.min(...realNamed.map(n => n.q.start)), last = Math.max(...realNamed.map(n => n.q.end));
      const span = last - first < 140 ? quote(text, first, last) : realNamed[0].q;
      add('scope', 'Named pages: ' + realNamed.map(n => n.p.replace(/^\w/, c => c.toUpperCase())).join(', '), span, pageCount || (realNamed.length >= 2 && /\b(pages|screens|sections)\b/i.test(text.slice(first, Math.min(text.length, last + 12)))) ? 'confirmed' : 'unclear', pageCount ? 'Pages named and counted.' : realNamed.length >= 2 && /\b(pages|screens|sections)\b/i.test(text.slice(first, Math.min(text.length, last + 12))) ? 'Pages listed by name.' : 'Pages named, but the full list is not confirmed as complete.', { pages: realNamed.map(n => n.p) });
      if (!pageCount && realNamed.length) pageCount = realNamed.length;
    }

    // features
    const feats = [];
    for (const [name, re, hrs] of FEATURES) {
      const m = text.match(re); if (!m) continue;
      if (name === 'map / location' && /\blocation\b/i.test(m[0]) && !/map|address|directions/i.test(sentenceAt(sents, m.index).text)) continue;
      if (name === 'blog / CMS' && ptype && ptype.name === 'blog') continue;
      if (name === 'shopping cart' && !ptype) continue;
      feats.push({ name, hrs });
      add('features', name, quote(text, m.index, m.index + m[0].length), 'confirmed', 'Feature named in the request.', { hrs });
    }

    // deadline
    const dateRe = /\b(\d{4}-\d{2}-\d{2}|\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?(?:,?\s*\d{4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?|\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4})\b/i;
    const dm = text.match(dateRe); let deadline = null;
    if (dm) {
      const d = parseDate(dm[0], now); const ctx = sentenceAt(sents, dm.index).text;
      const isDeadline = /\b(by|before|deadline|due|launch|live|deliver|ready|until|till|on|ends?|complete)\b/i.test(ctx);
      if (d) { deadline = d; add('deadline', ymd(d) + ' (' + d.toDateString().slice(0, 3) + ')', quote(text, dm.index, dm.index + dm[0].length), isDeadline ? 'confirmed' : 'unclear', isDeadline ? 'Absolute date given.' : 'A date appears, but it is not clear it is the delivery date.', { date: ymd(d) }); }
    } else {
      const rel = text.match(/\b(by|before|within|in)\s+(next\s+(week|month)|(\d+|one|two|three|four|a)\s+(days?|weeks?|months?)|(this|next)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)|end of (the )?(month|week|year)|diwali|holi|christmas|new year)\b/i);
      if (rel) add('deadline', rel[0], quote(text, rel.index, rel.index + rel[0].length), 'unclear', 'Relative timeframe — the exact date depends on when work starts.');
    }

    // budget
    let bm = text.match(/(₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s?\d[\d,]*(\.\d+)?\s?(k|lakh|lakhs|lac|crore|thousand)?|\b\d[\d,]*(\.\d+)?\s?(k|lakh|lakhs|lac|thousand)?\s?(₹|rupees|rs\.?|inr|usd|dollars|euros?|pounds)\b/i);
    if (!bm) { const bw = text.match(/\b(budget|cost|price|pay|spend|kharcha)\b[^.?!\d\n]{0,25}?(\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lac|crore|thousand)\b|\d{4,}[\d,]*)/i);
      if (bw) { const st = bw.index + bw[0].length - bw[2].length; bm = [bw[2]]; bm.index = st; } }
    if (bm) { const ctx = sentenceAt(sents, bm.index).text; const range = /\b(to|-|–|around|approx|about|upto|up to|max|maximum)\b/i.test(ctx); add('budget', bm[0].trim(), quote(text, bm.index, bm.index + bm[0].length), 'confirmed', range ? 'Amount given (check whether it is a cap or an estimate).' : 'Amount given.', { amount: parseMoney(bm[0]) }); }

    // responsibilities
    const respRe = /\b(i|we|i'll|we'll|our team|my team|client)\s*(will|shall|can|'ll)?\s*(provide|send|share|give|supply|write|handle|arrange)\s+([^.,;\n]{2,60})/gi;
    for (const m of findAll(text, respRe)) {
      const what = m[4].trim(); const slot = /\b(text|content|copy|photos?|images?|pictures?|logo|videos?)\b/i.test(what) ? 'content' : /\b(domain|hosting|server)\b/i.test(what) ? 'tech' : /\b(design|mockup|figma|brand)\b/i.test(what) ? 'design' : 'content';
      add(slot, 'Client provides: ' + what, quote(text, m.index, m.index + m[0].length), 'confirmed', 'Responsibility stated — client side.', { owner: 'client' });
    }
    for (const m of findAll(text, /\b(you|your team)\s*(will|should|need to|must|can|'ll)?\s*(write|create|design|provide|handle|take care of|make|source)\s+([^.,;\n]{2,60})/gi)) {
      const what = m[4].trim(); const slot = /\b(text|content|copy|photos?|images?|logo)\b/i.test(what) ? 'content' : /\b(domain|hosting)\b/i.test(what) ? 'tech' : 'content';
      add(slot, 'Builder provides: ' + what, quote(text, m.index, m.index + m[0].length), /\bcan\b/i.test(m[2] || '') ? 'unclear' : 'confirmed', 'Responsibility stated — builder side.', { owner: 'builder' });
    }

    // platforms
    // every device the client names (e.g. "Android aur iPhone dono", "mobile and desktop"), quoted from first to last mention
    const pre = /\b(mobile[- ]friendly|responsive|works? on (phones?|mobile)|android|ios|iphone|ipad|desktop|laptop|tablet|mobile)\b/gi; const pm = [...text.matchAll(pre)];
    if (pm.length) { const a0 = pm[0].index, last = pm.filter(m => m.index - a0 < 80); const b0 = last[last.length - 1].index + last[last.length - 1][0].length;
      const names = [...new Set(last.map(m => m[0].toLowerCase().replace(/^works? on /, '').replace('iphone', 'iPhone (iOS)').replace(/^ios$/, 'iOS').replace(/^android$/, 'Android')))];
      add('platform', names.join(', '), quote(text, a0, b0), 'confirmed', 'Target devices named.'); }
    // design
    const des = text.match(/\b(brand colou?rs?|our logo|figma|mockups?|wireframes?|style guide|reference (site|website)|colou?rs? (should|must) be [a-z ]+|(blue|red|green|black|white|purple|orange|yellow) (theme|colou?r))\b/i);
    if (des) add('design', des[0], quote(text, des.index, des.index + des[0].length), 'confirmed', 'Design input mentioned.');
    const likeRef = text.match(/\b(like|similar to|same as|inspired by)\s+((?:[a-z0-9-]+\.)+[a-z]{2,}|[A-Z][a-zA-Z]+(?:'s)?(?:\s+(?:site|website|app))?)/);
    if (likeRef && !/^(I|We|It|This|That)$/.test(likeRef[2])) add('design', 'Reference: ' + likeRef[2], quote(text, likeRef.index, likeRef.index + likeRef[0].length), 'unclear', 'A reference is given, but which parts to copy is not.');
    // tech
    const tech = text.match(/\b(wordpress|shopify|wix|webflow|squarespace|react|next\.?js|flutter|laravel|django|node|firebase|aws|vercel|godaddy|hostinger|domain|hosting)\b/i);
    if (tech) add('tech', tech[0], quote(text, tech.index, tech.index + tech[0].length), 'confirmed', 'Platform / hosting named.');
    // audience
    const aud = text.match(/\b(for (our |my )?(customers|clients|students|patients|parents|members|users|visitors|guests|shoppers|buyers|tourists|small businesses|kids|doctors)|target audience[^.]*|aimed at [^.,]+)/i);
    if (aud) add('audience', aud[0], quote(text, aud.index, aud.index + aud[0].length), 'confirmed', 'Audience named.');
    // definition of done
    const done = text.match(/\b(done when|acceptance criteria|sign[- ]off|signoff|approved by|must pass|success (means|is)|considered (done|complete)|ready when)\b[^.\n]*/i);
    if (done) add('done', done[0], quote(text, done.index, done.index + done[0].length), 'confirmed', 'Completion condition stated.');
    // approver
    const appr = text.match(/\b((my|our) (boss|manager|founder|ceo|partner|director|owner)|the (founder|ceo|owner|board)) (will )?(approve|decide|sign off|review)s?\b|\b(final (say|approval|decision) (is|rests) with [^.,]+)|\b(final )?approv(al|ed) (by|from) (our |my |the )?[^.,\n]{2,40}|\b(doctor|owner|founder|ceo|manager|boss|client) will (approve|sign off|decide)[^.,\n]*/i);
    if (appr) add('approver', appr[0], quote(text, appr.index, appr.index + appr[0].length), 'confirmed', 'Approver named.');
    // revisions
    const rev = text.match(/\b(\d+|one|two|three|four|five|unlimited)\s+(rounds? of )?(revisions?|changes|iterations)\b/i);
    if (rev) add('revisions', rev[0], quote(text, rev.index, rev.index + rev[0].length), /unlimited/i.test(rev[0]) ? 'unclear' : 'confirmed', /unlimited/i.test(rev[0]) ? '"Unlimited" revisions has no end point.' : 'Revision count stated.');
    // support
    const sup = text.match(/\b(maintenance|ongoing support|support for \d+ (months?|years?)|amc|after[- ]launch support|monthly updates)\b/i);
    if (sup) add('support', sup[0], quote(text, sup.index, sup.index + sup[0].length), 'confirmed', 'Post-launch support mentioned.');

    // vague terms downgrade confirmed items whose quote contains them
    for (const it of items) if (it.status === 'confirmed') { const v = vague.find(v => v.start >= it.quote.start && v.end <= it.quote.end); if (v) { it.status = 'unclear'; it.reason = 'Contains the vague term "' + v.term + '".'; } }
    // a vague term in a slot with no item makes the slot unclear (cited)
    for (const v of vague) if (!items.some(i => i.slot === v.slot)) { items.push({ id: 'i' + (++uid), slot: v.slot, label: SLOT[v.slot].label, value: '"' + v.term + '"', status: 'unclear', quote: quote(text, v.start, v.end), reason: v.why, source: 'rules' }); }

    // missing slots
    const missing = [];
    for (const s of SLOTS) if (!items.some(i => i.slot === s.id)) missing.push({ id: 'm_' + s.id, slot: s.id, label: s.label, status: 'missing', value: 'To be confirmed', quote: null, reason: 'The request does not settle this.', source: 'rules' });

    const all = gate(text, items).accepted.concat(missing);
    return finish(text, all, vague, { ptype, pageCount, feats, deadline, now, sents });
  }

  function parseMoney(s) {
    const l = s.toLowerCase(); let n = parseFloat(l.replace(/[^\d.]/g, '')) || 0;
    if (/lakh|lac/.test(l)) n *= 1e5; else if (/crore/.test(l)) n *= 1e7; else if (/\d\s?k\b|thousand/.test(l)) n *= 1e3;
    const cur = /\$|usd|dollar/.test(l) ? 'USD' : /€|eur/.test(l) ? 'EUR' : /£|gbp|pound/.test(l) ? 'GBP' : 'INR';
    return { value: n, currency: cur };
  }

  // ---------- the Assumption Firewall: verbatim-quote grounding gate ----------
  function gate(text, items) {
    const accepted = [], rejected = [];
    for (const it of items) {
      if (it.status === 'missing') { accepted.push(it); continue; }
      const q = it.quote;
      let ok = q && typeof q.text === 'string' && q.text.trim().length > 1;
      if (ok && !(typeof q.start === 'number' && text.slice(q.start, q.end) === q.text)) {
        const i = text.toLowerCase().indexOf(q.text.toLowerCase().trim());
        if (i >= 0) { q.start = i; q.end = i + q.text.trim().length; q.text = text.slice(q.start, q.end); } else ok = false;
      }
      if (ok && !SLOT[it.slot]) ok = false;
      // second check: the VALUE must be grounded in the quote too. A real quote attached to an interpreted value
      // ("for my bakery" -> "local customers") is an assumption, so it can only enter as Unclear, never Confirmed.
      if (ok && it.status === 'confirmed' && it.source !== 'rules') { const words = w => String(w).toLowerCase().match(/[a-z0-9\u0900-\u097f]{3,}|\d+/g) || []; const qw = new Set(words(q.text)); const vw = words(it.value).filter(x => !/^(the|and|for|with|page|pages|our|your)$/.test(x));
        if (vw.length && !vw.some(x => qw.has(x) || [...qw].some(y => y.startsWith(x.slice(0, 5)) || x.startsWith(y.slice(0, 5))))) { it.status = 'unclear'; it.reason = 'AI interpretation of "' + q.text + '" — the client did not say this directly. Confirm before relying on it.'; } }
      if (ok) accepted.push(it); else rejected.push(Object.assign({}, it, { rejectedBecause: q && q.text ? 'Quote "' + String(q.text).slice(0, 60) + '" does not appear in the request — that would be an assumption.' : 'No supporting quote — assumptions cannot enter the brief.' }));
    }
    return { accepted, rejected };
  }

  // Merge AI-proposed items (from the LLM) — every one must pass the gate.
  function mergeProposals(result, proposals) {
    const clean = (proposals || []).map((p, i) => ({ id: 'ai' + i, slot: p.slot, label: (SLOT[p.slot] || {}).label || p.slot, value: String(p.value || '').slice(0, 160), status: p.status === 'confirmed' ? 'confirmed' : 'unclear', quote: { text: String(p.quote || '') }, reason: 'Suggested by AI, verified against the request text.', source: 'ai' }));
    const g = gate(result.original, clean);
    const items = result.items.filter(i => !(i.status === 'missing' && g.accepted.some(a => a.slot === i.slot)));
    for (const a of g.accepted) if (!items.some(i => i.slot === a.slot && i.value.toLowerCase() === a.value.toLowerCase())) items.push(a);
    const out = finish(result.original, items, result.vague, result._ctx);
    out.firewall = (result.firewall || []).concat(g.rejected.map(r => ({ at: Date.now(), value: r.value, slot: r.slot, why: r.rejectedBecause })));
    return out;
  }

  function finish(text, items, vague, ctx) {
    const order = { confirmed: 0, unclear: 1, missing: 2 };
    items.sort((a, b) => SLOTS.findIndex(s => s.id === a.slot) - SLOTS.findIndex(s => s.id === b.slot) || order[a.status] - order[b.status]);
    // clarity score: per slot best status
    let got = 0, tot = 0; const slotStatus = {};
    for (const s of SLOTS) {
      const its = items.filter(i => i.slot === s.id);
      const st = its.some(i => i.status === 'confirmed') ? 'confirmed' : its.some(i => i.status === 'unclear') ? 'unclear' : 'missing';
      slotStatus[s.id] = st; tot += s.w; got += s.w * (st === 'confirmed' ? 1 : st === 'unclear' ? 0.4 : 0);
    }
    const vaguePenalty = Math.min(20, vague.length * 2);
    const clarity = Math.max(0, Math.round(got / tot * 100 - vaguePenalty));
    const counts = { confirmed: 0, unclear: 0, missing: 0 }; for (const s of SLOTS) counts[slotStatus[s.id]]++;
    // risks
    const scopeRisk = Math.min(100, Math.round((slotStatus.scope !== 'confirmed') * 30 + (slotStatus.features !== 'confirmed') * 25 + vague.filter(v => v.slot === 'scope' || v.slot === 'features').length * 12 + (slotStatus.done !== 'confirmed') * 20));
    const timeRisk = Math.min(100, Math.round((slotStatus.deadline === 'missing' ? 45 : slotStatus.deadline === 'unclear' ? 30 : 0) + vague.filter(v => v.slot === 'deadline').length * 25 + (slotStatus.content !== 'confirmed') * 20));
    const moneyRisk = Math.min(100, Math.round((slotStatus.budget === 'missing' ? 45 : slotStatus.budget === 'unclear' ? 30 : 0) + (slotStatus.revisions !== 'confirmed') * 20 + (slotStatus.done !== 'confirmed') * 20));
    // effort band (heuristic; widened by unknowns)
    const pt = ctx.ptype || { name: 'unspecified', hrs: 32 };
    const base = pt.hrs + (ctx.pageCount ? Math.max(0, ctx.pageCount - 3) * 4 : 0) + (ctx.feats || []).reduce((a, f) => a + f.hrs, 0);
    const p10 = Math.round(base * 0.85), p50 = Math.round(base * (1 + 0.04 * counts.unclear + 0.07 * counts.missing)), p90 = Math.round(base * (1.25 + 0.12 * counts.missing + 0.06 * counts.unclear + 0.02 * vague.length));
    // deadline reality
    let timing = null;
    if (ctx.deadline) { const wd = workingDays(ctx.now, ctx.deadline); timing = { date: ymd(ctx.deadline), workingDays: wd, capacityHours: wd * 6, fits: wd * 6 >= p50, weekend: [0, 6].includes(ctx.deadline.getDay()), past: ctx.deadline < ctx.now }; }
    // questions: missing P1 first, then vague, then unclear, then missing P2/P3
    const qs = []; const seen = new Set();
    const push = (q, pri, why, slot, cite) => { if (seen.has(q)) return; seen.add(q); qs.push({ q, pri, why, slot, cite }); };
    for (const s of SLOTS) if (slotStatus[s.id] === 'missing' && s.pri === 1) push(s.q, 1, 'Missing: ' + s.label, s.id);
    const gs = {}; for (const v of vague) (gs[v.g] = gs[v.g] || []).push(v.term);
    for (const g in gs) { const v = vague.find(x => String(x.g) === g); const terms = gs[g].map(t => '"' + t + '"').join(' / '); push(v.q.replace('"simple"', terms), SLOT[v.slot].pri === 1 ? 1 : 2, 'Vague: ' + terms, v.slot, gs[g][0]); }
    for (const it of items) if (it.status === 'unclear' && !vague.some(v => v.start >= it.quote.start && v.end <= it.quote.end)) push('You mentioned "' + it.quote.text + '" — is it a must-have for launch, and what exactly should it include?', SLOT[it.slot].pri, 'Unclear: ' + it.label, it.slot, it.quote.text);
    for (const s of SLOTS) if (slotStatus[s.id] === 'missing' && s.pri > 1) push(s.q, s.pri, 'Missing: ' + s.label, s.id);
    qs.sort((a, b) => a.pri - b.pri);
    // brief fields — ONLY confirmed values; everything else "To be confirmed"
    const brief = SLOTS.map(s => { const c = items.filter(i => i.slot === s.id && i.status === 'confirmed'); const u = items.filter(i => i.slot === s.id && i.status === 'unclear' && i.quote); return { slot: s.id, label: s.label, value: c.length ? c.map(i => i.value).join('; ') : 'To be confirmed', confirmed: c.length > 0, cites: c.map(i => i.quote.text), unclear: u.map(i => i.quote.text) }; });
    const checklist = [];
    for (const it of items.filter(i => i.status === 'confirmed' && ['type', 'scope', 'features', 'platform', 'content', 'design', 'tech'].includes(i.slot))) checklist.push({ text: it.value, cite: it.quote.text, done: false });
    if (ctx.pages || (items.find(i => i.pages))) for (const p of (items.find(i => i.pages) || {}).pages || []) if (!checklist.some(c => c.text.toLowerCase().includes(p))) checklist.push({ text: p.replace(/^\w/, c => c.toUpperCase()) + ' page', cite: p, done: false });
    for (const s of SLOTS) if (slotStatus[s.id] !== 'confirmed' && s.pri === 1) checklist.push({ text: s.label + ' — To be confirmed', cite: null, tbc: true, done: false });
    return {
      original: text, items, vague, questions: qs.slice(0, 12), brief, checklist, slotStatus, counts,
      scores: { clarity, scopeRisk, timeRisk, moneyRisk, vaguePenalty, coverage: Math.round(got / tot * 100) },
      effort: { type: pt.name, p10, p50, p90, basis: 'heuristic: project-type base + pages + named features, widened by each unclear/missing decision' },
      timing, firewall: [], _ctx: ctx, version: 1
    };
  }

  // ---------- client answers loop: re-run with answers appended ----------
  function applyAnswers(original, answers) { return analyze(original + '\n\nClient answers:\n' + answers); }

  // ---------- diff between two analyses ----------
  function diff(a, b) {
    const out = [];
    for (const s of SLOTS) if (a.slotStatus[s.id] !== b.slotStatus[s.id]) out.push({ slot: s.label, from: a.slotStatus[s.id], to: b.slotStatus[s.id] });
    return { changes: out, clarity: [a.scores.clarity, b.scores.clarity] };
  }

  // ---------- exports ----------
  function toMarkdown(r, title, extra) {
    extra = extra || {}; const by = st => r.items.filter(i => i.status === st);
    const L = ['# ' + (title || 'Project brief'), '_Draft brief generated by BriefReady. Only details the client actually stated are filled in; everything else is **To be confirmed**._', '', '## Original request (quoted exactly)', '> ' + String(r.original || '').split('\n').join('\n> '), ''];
    L.push('## Confirmed requirements'); const c = by('confirmed'); if (c.length) c.forEach(i => L.push('- **' + i.label + ':** ' + i.value + (i.quote ? ' — _"' + i.quote.text + '"_' : ''))); else L.push('- None yet: the request states no requirement clearly.');
    L.push('', '## Unclear wording (needs the client to clarify)'); const u = by('unclear'); if (u.length) u.forEach(i => L.push('- **' + i.label + ':** _"' + (i.quote ? i.quote.text : i.value) + '"_ — ' + (i.reason || 'not specific enough to build from'))); else L.push('- None found.');
    if (r.vague && r.vague.length) L.push('- Vague terms: ' + r.vague.map(v => '"' + v.term + '"').join(', '));
    L.push('', '## Decisions still missing'); const m = by('missing'); if (m.length) m.forEach(i => L.push('- **' + i.label + ':** To be confirmed')); else L.push('- None: every decision is covered.');
    L.push('', '## Editable brief'); for (const f of r.brief) L.push('- **' + f.label + ':** ' + f.value + (f.cites && f.cites.length ? ' — _quote:_ "' + f.cites.join('" · "') + '"' : ''));
    L.push('', '## Deliverables checklist'); for (const ck of r.checklist) L.push('- [' + (ck.done ? 'x' : ' ') + '] ' + ck.text);
    L.push('', '## Questions for the client'); r.questions.forEach((q, i) => L.push((i + 1) + '. ' + q.q + ' _(P' + q.pri + ')_'));
    (extra.extraQs || []).forEach((q, i) => L.push((r.questions.length + i + 1) + '. ' + q + ' _(suggested)_'));
    L.push('', '## Clarity', 'Clarity score ' + r.scores.clarity + '/100 · ' + r.counts.confirmed + ' confirmed · ' + r.counts.unclear + ' unclear · ' + r.counts.missing + ' missing · ' + (r.vague || []).length + ' vague terms');
    return L.join('\n');
  }
  function questionsMessage(r, tone, name) {
    const qs = r.questions.slice(0, tone === 'short' ? 5 : 8);
    if (tone === 'short') return 'Hi' + (name ? ' ' + name : '') + '! Quick questions before I start:\n' + qs.map((q, i) => (i + 1) + ') ' + q.q).join('\n') + '\nThanks!';
    if (tone === 'formal') return 'Dear ' + (name || 'Client') + ',\n\nThank you for your request. To make sure we deliver exactly what you expect, could you please confirm the following:\n\n' + qs.map((q, i) => (i + 1) + '. ' + q.q).join('\n') + '\n\nOnce we have your answers we will share a confirmed brief and timeline.\n\nKind regards';
    return 'Hi ' + (name || 'there') + ',\n\nThanks for reaching out — excited to work on this! Before I start, a few things so we expect the same result:\n\n' + qs.map((q, i) => (i + 1) + '. ' + q.q).join('\n') + '\n\nNothing gets built on a guess — once you answer, I will send a short confirmed brief.\n\nCheers';
  }

  // ---------- benchmark corpus (Ambiguity Stress Lab) ----------
  const CORPUS = [
    { t: 'Build a modern website quickly.', vague: ['modern', 'quickly'], missing: ['scope', 'features', 'deadline', 'content', 'budget', 'done'] },
    { t: 'Need a simple landing page for my cafe, something clean and attractive. ASAP please.', vague: ['simple', 'clean', 'attractive', 'ASAP'], missing: ['deadline', 'budget', 'done', 'content'] },
    { t: 'We want a 5 page website (Home, About, Services, Gallery, Contact) with a contact form. Launch by 15 March 2027. Budget ₹40,000. We will provide all text and photos.', vague: [], missing: ['done', 'approver', 'revisions'] },
    { t: 'Make an app like Uber for our town, with payments and login. Should be scalable and secure.', vague: ['like Uber', 'scalable', 'secure'], missing: ['deadline', 'budget', 'content', 'done'] },
    { t: 'Online store for handmade candles, maybe 20 products, Razorpay checkout, affordable.', vague: ['affordable'], missing: ['deadline', 'done', 'content'] },
    { t: 'Logo for my startup. Professional and unique. Two rounds of revisions. Need it in 2 weeks.', vague: ['Professional', 'unique'], missing: ['budget', 'done'] },
    { t: 'Dashboard for our sales team with some charts, a few filters, etc. Users are our managers.', vague: ['some', 'a few', 'etc'], missing: ['deadline', 'budget', 'done'] },
    { t: 'Website for clinic, booking appointments, Hindi and English, works on mobile. Doctor will approve final design. Deadline 2027-01-31. Rs 60000.', vague: [], missing: ['revisions', 'support'] },
    { t: 'Bhai ek website bana do jaldi, simple sa, sasta.', vague: ['jaldi', 'simple sa', 'sasta'], missing: ['scope', 'features', 'deadline', 'budget', 'done'] },
    { t: 'Redesign our blog so it looks fresh look and loads fast. You will write the new copy.', vague: ['fresh look', 'fast'], missing: ['deadline', 'budget', 'done'] },
    { t: 'Portfolio site, 3 pages, dark mode, done when my mentor signs off. Hosting on Vercel. $500.', vague: [], missing: ['content', 'revisions'] },
    { t: 'Need a user-friendly booking site, standard features, beautiful design, soon.', vague: ['user-friendly', 'standard', 'beautiful', 'soon'], missing: ['budget', 'done', 'content'] },
    { t: 'Mobile app for android and ios for our students to see timetables and notifications. Deadline 20 June 2027.', vague: [], missing: ['budget', 'done', 'content'] },
    { t: 'Ecommerce website with cart, payments, inventory and reviews. I think 30 products. Budget around 1.5 lakh.', vague: [], missing: ['deadline', 'done'] },
    { t: 'Can you make something cool and engaging for our launch, kind of interactive, whatever you think is best?', vague: ['cool', 'engaging', 'interactive', 'whatever', 'best'], missing: ['type', 'scope', 'deadline', 'budget'] },
    { t: 'Landing page with newsletter signup and Instagram links, brand colours are black and gold, by next Friday.', vague: [], missing: ['budget', 'done', 'content'] }
  ];
  function benchmark() {
    let tp = 0, fp = 0, fn = 0, mtp = 0, mfp = 0, mfn = 0; const rows = []; const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const fixedNow = new Date(2026, 11, 1);
    for (const c of CORPUS) {
      const r = analyze(c.t, { now: fixedNow }); const got = r.vague.map(v => v.term.toLowerCase()); const exp = c.vague.map(v => v.toLowerCase());
      const a = exp.filter(e => got.includes(e)).length; tp += a; fn += exp.length - a; fp += got.filter(g => !exp.includes(g)).length;
      const gm = Object.keys(r.slotStatus).filter(k => r.slotStatus[k] === 'missing'); const b = c.missing.filter(m => gm.includes(m)).length; mtp += b; mfn += c.missing.length - b;
      mfp += c.missing.length ? 0 : 0;
      rows.push({ text: c.t, clarity: r.scores.clarity, vagueFound: got.length, vagueExpected: exp.length, missingHit: b, missingExpected: c.missing.length });
    }
    const ms = (typeof performance !== 'undefined' ? performance : Date).now() - t0;
    const pr = tp / Math.max(1, tp + fp), rc = tp / Math.max(1, tp + fn);
    return { n: CORPUS.length, vaguePrecision: Math.round(pr * 100), vagueRecall: Math.round(rc * 100), vagueF1: Math.round(2 * pr * rc / Math.max(1e-9, pr + rc) * 100), missingRecall: Math.round(mtp / Math.max(1, mtp + mfn) * 100), ms: Math.round(ms), rows };
  }

  const SAMPLES = {
    vague: 'Hi! We need a modern website for our bakery quickly. Something simple and clean, with online orders maybe, and Instagram links. Budget is affordable. Can you also make it SEO friendly etc? Thanks — Priya',
    clear: 'Please build a 5 page website (Home, About, Menu, Gallery, Contact) for our cafe in Pune. It needs a contact form, Google Maps and Instagram links, and must be mobile-friendly. We will provide all photos and text. Launch by 20 March 2027. Budget ₹45,000. Two rounds of revisions. Done when the owner signs off on the staging site.',
    app: 'We want an app like Zomato for our college canteen — students should log in, order food and pay by UPI. Admin panel for the canteen staff. Should be fast and user-friendly. Need it before Diwali if possible.',
    hinglish: 'Bhai mere gym ke liye ek website bana do, jaldi chahiye. Simple sa, accha dikhe. Booking aur WhatsApp chat ho. Budget Rs 15000.'
  };


  // ---------- random request generator (fresh words for every Brief Prism round) ----------
  function randomRequest(seed) {
    let a = (seed || Date.now()) >>> 0; const r = () => { a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; const pick = a => a[Math.floor(r() * a.length)];
    const who = ['Hi! We run a bakery', 'Hello, I own a gym', 'Hey, our clinic', 'Namaste, my coaching institute', 'Hi team, our startup', 'Hello, my boutique', 'Hey, our NGO', 'Hi, my cafe in Pune', 'Hello, our dental practice', 'Hi, my wedding photography studio'];
    const what = ['needs a modern website', 'wants a simple landing page', 'needs an app like Zomato', 'needs an online store', 'wants a sleek dashboard', 'needs a basic portfolio site', 'wants a professional blog', 'needs a booking website'];
    const feat = ['with online orders maybe', 'with a contact form', 'with payments and login', 'with WhatsApp chat', 'with a photo gallery', 'with booking and reviews', 'with Instagram links', 'with a newsletter signup', 'with search etc'];
    const when = ['quickly', 'ASAP', 'by next Friday', 'before Diwali if possible', 'soon', 'by 15 March 2027', 'in 2 weeks', 'jaldi'];
    const money = ['Budget is affordable.', 'Budget ₹25,000.', 'Keep it cheap.', 'Around $800.', 'Budget is reasonable.', ''];
    const extra = ['Make it pop.', 'Something clean and attractive.', 'We will send the photos.', 'You can write the content.', 'Should be user-friendly.', 'Like Apple but simpler.', 'Two rounds of revisions.', ''];
    return pick(who) + ' — ' + pick(what) + ' ' + pick(feat) + ', ' + pick(when) + '. ' + pick(money) + ' ' + pick(extra);
  }

  // ---------- red flags (risky terms for the freelancer) ----------
  const FLAGS = [
    [/unlimited (revisions?|changes)/i, 'Unlimited revisions', 'No end point — cap revisions (e.g. 2 rounds) in the brief.'],
    [/\b(pay|payment)\b[^.]{0,30}\b(after|once|when)\b[^.]{0,20}\b(launch|live|done|complete|finished|happy)/i, 'Payment only after launch', 'Ask for an advance (30–50%) and milestone payments.'],
    [/\b(exposure|portfolio piece|for your portfolio)\b/i, 'Paid in "exposure"', 'Exposure is not payment — agree a fee in writing.'],
    [/\b(equity|revenue share|share of profits?)\b/i, 'Equity instead of fee', 'Get the equity terms on paper or ask for cash.'],
    [/\b(free (sample|trial|test)|sample work|test task)\b/i, 'Free sample work', 'Offer a paid discovery task instead of free work.'],
    [/\b(guarantee|guaranteed)\b[^.]{0,40}\b(rank|#?1|first page|sales|traffic|viral)/i, 'Outcome guarantee', 'Never promise rankings or sales — promise deliverables.'],
    [/\blike (amazon|flipkart|uber|zomato|swiggy|netflix|instagram|airbnb)\b[^.]{0,40}\b(cheap|low|affordable|small budget)/i, 'Big product, small budget', 'Scope down to the 2–3 features they really need.'],
    [/\b(asap|urgent|tomorrow|today)\b/i, 'Rush timeline', 'Rush work usually costs more — add a rush fee or move the date.'],
    [/\b(and (so on|more)|etc\.?|everything|all features|whatever)\b/i, 'Open-ended scope', 'List every feature; anything unlisted is a change request.'],
    [/\b(my (friend|nephew|cousin) (did|made|can make)|i could do it myself)\b/i, 'Price anchoring', 'Explain the value; do not compete with free.']
  ];
  function redFlags(text) { const out = []; for (const [re, title, advice] of FLAGS) { const m = String(text).match(re); if (m) out.push({ title, advice, quote: m[0], start: m.index }); } return out; }

  // ---------- hidden requirements (typically needed, NOT in the request → suggestions, never Confirmed) ----------
  function hiddenReqs(result, clientCountry) {
    const t = result.original.toLowerCase(), type = (result.items.find(i => i.slot === 'type' && i.status !== 'missing') || {}).value || '';
    const feats = result.items.filter(i => i.slot === 'features').map(i => i.value).join(' ');
    const out = []; const add = (k, title, why, q) => { if (!t.includes(k)) out.push({ title, why, q }); };
    if (/website|store|landing|blog|dashboard|app/.test(type) || !type) {
      add('domain', 'Domain name & ownership', 'Who buys the domain, and in whose name? Avoid lock-in.', 'Do you already own a domain? It should be registered in your name.');
      add('hosting', 'Hosting & renewals', 'Hosting costs recur every year.', 'Who pays for hosting and yearly renewals?');
      add('ssl', 'HTTPS / SSL certificate', 'Browsers warn on non-HTTPS sites.', 'Is HTTPS included in the hosting plan?');
      add('privacy', 'Privacy policy & terms', 'Required whenever you collect personal data.', 'Who will provide the privacy policy and terms pages?');
    }
    if (/contact form|booking|login|newsletter|online ordering|payments/.test(feats)) {
      if (!clientCountry || clientCountry === 'IN') out.push({ title: 'DPDP Act 2023 consent (India)', why: 'Collecting names, phones or emails needs clear consent and a stated purpose under India\'s Digital Personal Data Protection Act.', q: 'Can we add a consent checkbox and a privacy notice to the forms?' });
      if (/^(DE|FR|IT|ES|NL|IE|PT|SE|PL|AT|BE|DK|FI|GR|CZ|RO|HU|GB|CH)$/.test(clientCountry || '')) out.push({ title: 'GDPR cookie & data consent (EU/UK)', why: 'EU/UK visitors need a cookie banner and lawful basis for data.', q: 'Do you need a cookie consent banner for EU/UK visitors?' });
    }
    if (/payments|online ordering|shopping cart/.test(feats)) out.push({ title: 'Payment gateway KYC', why: 'Razorpay/Stripe need business documents and approval before going live — this can take days.', q: 'Do you already have a Razorpay/Stripe account with KYC completed?' });
    add('backup', 'Backups & maintenance', 'Sites break after updates without a backup plan.', 'Do you want backups and monthly maintenance after launch?');
    add('analytics', 'Analytics', 'Measuring visits is usually expected but rarely asked for.', 'Should we set up Google Analytics or a privacy-friendly alternative?');
    add('access', 'Accessibility (WCAG 2.1 AA)', 'Readable contrast, alt text and keyboard use widen the audience.', 'Should the site meet basic accessibility (WCAG 2.1 AA)?');
    return out.slice(0, 8);
  }

  // ---------- scope creep: compare a new client message against the signed brief ----------
  function scopeCreep(signed, newText) {
    const nr = analyze(newText); const have = new Set(signed.items.filter(i => i.status === 'confirmed').map(i => i.slot + ':' + i.value.toLowerCase()));
    const added = nr.items.filter(i => i.status !== 'missing' && ['features', 'scope', 'platform'].includes(i.slot) && !have.has(i.slot + ':' + i.value.toLowerCase()));
    return added.map(i => ({ value: i.value, slot: i.label, quote: i.quote.text, hrs: i.hrs || (i.slot === 'scope' ? 6 : 4) }));
  }

  const api = { randomRequest, redFlags, hiddenReqs, scopeCreep, SLOTS, VAGUE, HEDGES, analyze, gate, mergeProposals, applyAnswers, diff, toMarkdown, questionsMessage, benchmark, CORPUS, SAMPLES, workingDays, parseDate, ymd };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SpecEngine = api;
})(typeof self !== 'undefined' ? self : globalThis);
