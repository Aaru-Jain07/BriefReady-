<div align="center">

<img src="docs/hero.svg" alt="BriefReady — Turn Project Chaos Into Crystal-Clear Specs" width="100%">

**Live:** https://briefready-two.vercel.app/ · **Code:** https://github.com/Aaru-Jain07/BriefReady-

### Paste one messy client request. Get a brief where **every Confirmed line quotes the client** — and anything in doubt stays To be confirmed.

![Node](https://img.shields.io/badge/node-%E2%89%A520-ffe45c?style=for-the-badge&logo=node.js&logoColor=black)
![Dependencies](https://img.shields.io/badge/npm%20dependencies-0-e8dcc2?style=for-the-badge)
[![CI](https://github.com/Aaru-Jain07/BriefReady-/actions/workflows/ci.yml/badge.svg)](https://github.com/Aaru-Jain07/BriefReady-/actions/workflows/ci.yml)
![Tests](https://img.shields.io/badge/tests-44%20passing-3ddc97?style=for-the-badge)
![Languages](https://img.shields.io/badge/languages-17%20(whole%20UI)-ffe45c?style=for-the-badge)
![Benchmark](https://img.shields.io/badge/benchmark-148%20messages%20·%2011%20languages-fff0a3?style=for-the-badge)
![Licence](https://img.shields.io/badge/licence-MIT-f4efe6?style=for-the-badge)

**🏅 4th place · CodeAstra, final round**

**BriefReady problem statement · Team _Table For Two_ — Aaradhya Jain · Aaditya Kore · Dwarkadas J. Sanghvi College of Engineering, Mumbai**

<img src="docs/demo.gif" alt="BriefReady: ad intro → landing → sign-in → command centre → v1 vs v2 compare → pipeline board → marketplace" width="88%">

</div>

---

## ⚡ 60-second summary for judges

| | |
|---|---|
| **What it is** | A freelancer pastes a messy client request (English, Hinglish, Hindi, Marathi, Tamil, Bengali, Gujarati…). BriefReady labels 14 project decisions **Confirmed · Unclear · Missing**, each Confirmed line quoting the client's exact words, and writes the questions to ask in the client's own language. The client then gets **their own link** to answer, review every line, ask for changes, sign with a one-time code and pay. |
| **Try it** | https://briefready-two.vercel.app → **▶ Judges: 1-click demo** (or log in with `demo@briefready.app` / `BriefReady@2026`). Five ready projects; open **Sharma Sweets** to see all three improvements, then **Client → Open as the client**. |
| **The 3 Round 2 improvements** | **1 · Evidence Engine** — contradictions caught with both quotes, "why this label" on every line · **2 · Two-sided Workspace** — the client's own link: answer, review, change, sign, pay · **3 · Bharat Language Understanding** — requests read in Indian scripts, questions and the client page in the client's language. [Details ↓](#-final-round--the-three-improvements-we-promised-in-round-2) |
| **Measured** | 148 labelled messages in 11 languages: missing details found 96%, contradictions 42/42, 0 false alarms · first run on 55 messages the engine had never seen: 95% / 88% stated details · **44 automated checks** (`npm test`) |
| **Run it locally** | Node 20, no `npm install`: `npm test` then `npm start` → http://localhost:8787. Every key is optional ([details ↓](#-run-it)). |
| **Checked on every push** | GitHub Actions on Node 20 and 22: syntax of every file, the 148-message accuracy floor, and the 44 checks (`npm run ci` runs the same locally) · [SECURITY.md](SECURITY.md) |
| **Honest limits** | The reading is rules, not a language model: unusual wording can still be misread, so every Confirmed line shows the client's words and both sides can correct any line before signing ([more ↓](#honest-capability-matrix)). |
| **Team** | Table For Two — Aaradhya Jain (product, design, frontend) · Aaditya Kore (engine, backend, testing) |

---


## ▶ Try it (no sign-up)

**Live:** https://briefready-two.vercel.app — press **▶ Judges: 1-click demo + 2-minute tour** (your own private copy of the five demo projects), or **Try it now** to paste a request as a guest, or go straight to https://briefready-two.vercel.app/console.html

1. Paste a vague client request (or click a starter — Website, Online store, Mobile app, Logo & branding, Video / reel, Social media — or a sample: `vague`, `clear`, `app`, `hinglish`, `हिन्दी`, `मराठी`, `two budgets`) and press **Analyze request** (a paste is analysed automatically).
2. Review the three columns: **Confirmed** · **Unclear** · **Missing**, with the original request quoted and every vague word highlighted. Click any highlight to see its evidence.
3. **Edit the brief** (tab 2): click any value to edit it, tick deliverables on the checklist. Edits save automatically.
4. **Client questions** (tab 3): prioritised P1 → P3, a ready message you can edit, then **Copy** (or open in WhatsApp / email).
5. **Copy full draft brief** copies everything: the quoted request, confirmed / unclear / missing, the edited brief, the checklist and the questions.

Guests work entirely in the browser. Optional: sign in with the demo account `demo@briefready.app` / `BriefReady@2026` (or press **▶ Try the demo — no sign-up** — every visitor gets a private copy) to sync briefs and use the client workspace link.

### The five demo projects (already in the left list, furthest along first)

| Demo | Board stage | What it shows |
|---|---|---|
| **Chai Kona café website** | Delivered | Signed, every deliverable ticked, all payments received |
| **Thread & Wick candle store** | Agreed | A clear request, signed |
| **Sharma Sweets** | In review | A Hindi request where the client gives **two budgets** — the contradiction is caught; live client workspace with an answer, line questions and a change request |
| **Sweet Crumbs Bakery website** | Questions to ask | A vague English request answered over two rounds: **v1 → v2 → v3** with the clarity score climbing (15 → 28 → 45) |
| **Dr. Mehta Clinic booking app** | Questions to ask | A Hinglish request with two rounds of client replies |

## 🆕 Final round — the three improvements we promised in Round 2

In Round 2 we named three improvements and gave each a measurable target. All three are live, and all three are in the **Sharma Sweets** demo (its feature checklist walks through them as Improvement 1, 2 and 3).

| Improvement (Round 2 name) | What it adds | Round 2 target → result | How to see it |
|---|---|---|---|
| **1 · Evidence Engine** — *Assumption Firewall 2.0* | Catches a client contradicting themselves ("budget 40k" … "keep it under 30k"): both quotes side by side, the decision goes back to Unclear and its question is asked first — never silently picked. A client's later answer **updates** the value instead (old value kept as history). Every line shows *why*: source (request / client's answer / AI / you), rule and evidence. Side remarks (a cousin's price, a wedding date, a range, "no wait… 25 Jan") are not contradictions. The benchmark grew from 16 to **148** labelled requests, and the **Test lab** now measures the AI against the rules on the same labels (**Rules vs AI**). | Missing decisions caught **89% → 95%**: **96%** on 148 tests, **95%** on 55 unseen ones · contradictions **42 / 42**, 0 false alarms | **Sharma Sweets** demo, or the `two budgets` sample. Click any line for "Why this label". Test lab → **Run the comparison**. |
| **2 · Two-sided Workspace** — *Answer Loop 2.0* | **The client's side** (one private link, no account): answer by typing, voice note (transcribed) or photo/PDF, or "I don't know yet"; review **every brief line** (Agree / Question / Change); ask for changes with an instant "about N h of extra work"; **sign with a one-time code** sent to their email (SMS when Twilio is set) — typed name + SHA-256 fingerprint, marked outdated on both sides if the brief changes; download their own **signed brief (PDF)**; pay milestones by **UPI / Razorpay**; message you. **Your side:** live status (opened, answered, reviewed), an **approval queue** for change requests (accept with hours, decline with a reason), **reminders** that list only what is waiting on the client (posted on their page or sent by WhatsApp), **share or keep private** per section (price & payments, the "Not included" list; your notes, risk scores and red flags never leave your screen), the shared stage Needs answers → In review → Agreed → In progress → Delivered, and a **portfolio board** with every client's stage, deadline and payments. | Brief agreed in **2 rounds or fewer**: every client signature now shows "agreed in N rounds" | Any analysed brief → **Client** tab → **Create client workspace link** → **Open as the client ↗** (the Sharma Sweets demo already has a link). Press **B** for the board. |
| **3 · Bharat Language Understanding** — *Indian Languages 2.0* | Requests written in **Hindi and Marathi** (deepest), and **Tamil, Bengali and Gujarati** (core decisions) are read in their own script: type, pages, features, dates ("15 मार्च 2027 तक", "அடுத்த மாதத்திற்குள்"), amounts (हज़ार / लाख / ஆயிரம் / হাজার / હજાર, ranges, amounts in words), who provides content, devices, approver and revisions. **551 Indian-language vague words and hedges** (507 vague words + 44 hedges, e.g. जल्दी · सस्ता · आधुनिक). Quotes stay in the client's script and digits; questions, messages and the whole client page come back in the client's language — including the brief's values ("5 pages" → "5 पेज") and the price line; **Hinglish** clients get their questions in Roman letters ("Aapka budget kitna hai?"), with Hindi script one click away; voice notes are transcribed in their language. Telugu, Kannada, Malayalam and Punjabi are read for the core words and numbers; Odia and Urdu are detected and their numbers and ₹ amounts read. | Same accuracy as English on a **60-request** set → **110** Indian-language tests: missing details **96–100%**, vague words **100%** (English: 93%, 100%) · unseen Tamil/Bengali/Gujarati: vague words 98%, missing 97% | `हिन्दी` / `मराठी` samples, the Sharma Sweets demo, the Client questions language switch, the client page language menu. |

### Also added in the final round (beyond the three)

| Feature | What it adds | How to see it |
|---|---|---|
| **Client replies over rounds (v1 → v2 → v3)** | Every round of client replies becomes a numbered version. A timeline shows each version's clarity score and the change; click a step to compare it with the one before: only the decisions that changed, the old value struck through, the new one highlighted and **the client's own words** that changed it. Still-open questions go out as **Round 2** on the same link. | **Sweet Crumbs Bakery** demo → Client questions → **History** (clarity 15 → 28 → 45). Client tab → **Send as round 2**. |
| **AI second opinion (live)** | Groq (Gemini as backup) re-reads the request after the rules and lists what was **missed, risky or ambiguous**, each with the client's exact words and one question to ask. The server keeps a note only if its quote is word for word in the request **and every number in it was written by the client** — anything else is shown as blocked. | Any demo → Analyze request → **AI second opinion** → *Get a second opinion*. |
| **Getting paid (live, Razorpay test mode)** | **Pay online** (card, UPI, netbanking via Razorpay), **scan-to-pay UPI QR**, or a UPI/bank reference. Orders are made on the server; a payment is marked Paid only after the signature check **and** a look-up of the payment at Razorpay; a webhook catches closed tabs. | Sharma Sweets demo → Client tab → Open as the client → **Payments** (test UPI: `success@razorpay`). |
| **Voice notes → text** | A client's voice note is transcribed in their language (Groq Whisper) and put into the answer box; you see the transcript next to the audio. | Client page → any question → **Voice note**. |
| **Emails (live)** | Password-reset codes, signing codes and alerts are emailed through SMTP on the live site. Without SMTP (e.g. a fresh local run) codes are shown on screen, labelled as demo codes. | Sign-in → Forgot password, or sign as the client. |

**Measured (Test lab, run live in the browser):** **148** hand-labelled messages in **11 languages** — 35 English, 3 Hinglish, 42 Hindi, 20 Marathi, 8 Tamil, 8 Bengali, 8 Gujarati, 6 Telugu, 6 Kannada, 6 Malayalam, 6 Punjabi: vague words 100% · missing details 96% · stated details found 100% · contradictions caught in all 42 cases · 0 false alarms. These messages were also used to improve the rules, so the fairest numbers are the **first runs on messages the engine had never seen** (labelled before the engine saw them): 55 messages — vague words 91% · missing details 95% · stated details found 88% · contradictions 6 of 8; 24 Tamil/Bengali/Gujarati — vague words 98% · missing details 97% · stated details found 96% · contradictions 2 of 3; 0 false alarms in both. **44 automated checks** (`npm test`, runs in its own temporary data folder).

**Also new:** questions can carry a **suggested default** ("If we don't hear otherwise: we plan for 2 rounds of changes") — the client can just reply "ok", and the brief records that they agreed to the suggestion · **phone numbers and email addresses are hidden** before any text goes to an AI provider · the engine respects a **"no"** ("no online payments", "ऑनलाइन पेमेंट नहीं", "Shopify pe nahi chahiye"): it becomes a quoted **Not included** line in the brief, the proposal, the export and the client's link · contradictions in **deadlines** ("15 January… actually 28 February"), **page counts** ("3 pages" but five named) and **payment method** ("pay online" vs "pay at the clinic") as well as budgets · festival deadlines ("Diwali se pehle") · "if…" conditions, "not sure", ranges ("25 se 30 hazaar"), past or impossible dates, negative amounts and a fee inside the product ("patients pay Rs 200") stay To be confirmed · questions the client asks you ("do you do SEO?") are listed for you, not turned into features · a date **without a year** is never completed silently · one **resolved brief** feeds every tool, so an edit, a client answer or an accepted change shows the same value on the Brief, Timeline, Proposal, export, Sign-off and in CLARA · the client sees **no price until you share it**; once shared, **Price & payments** is a line they agree to and sign · before signing, the client sees which points are still undecided and that their signature does not cover them · an accepted change becomes a brief line on the client link at once · milestone amounts add up to the total exactly · text that is not a project request is flagged instead of turned into a brief · a **marketplace** where every project post is brief-checked before it goes live, with applications, private chat and **find a freelancer** cards that show their real BriefReady record · **freelancer profiles**, **team members with owner / editor / viewer roles** and an activity log · **AI transparency, Security and live Status** pages · **compare any two versions** of a brief · **starter templates** for a website, store, app, logo, video or social-media job · **installable app** that opens offline (PWA) · **Terms / Privacy / Refund** pages · **export or delete your account**.

**Added in v72:** **import the client's request from a PDF or Word file** (text PDFs from Word, Google Docs, Chrome or LibreOffice, including Hindi and other Indian scripts; read in the browser with no library and nothing uploaded; scanned or locked PDFs get a clear "paste the text" message) and **download every document as Word (.docx)** next to PDF and HTML. Both are built in-house with no dependencies (`public/assets/js/officeio.js`) and covered by a test with real Word/PDF files.

**Fixed after the last cold review (v70–v71):** a website, logo or domain the client *already has* ("we have a website, need an app", "हमारे पास वेबसाइट पहले से है", "logo mere paas hai") is no longer read as the project, and an owned logo is recorded as content · "Rs 2000 per session", "प्रवेश फी 5000 रुपये" are prices inside the product, never the budget or a budget contradiction · "WhatsApp chat button only, no live chat" is a WhatsApp button · page lists after a dash or "पेज:" are read · "no blog" is one exclusion · a fee inside the product ("patients pay Rs 500 consultation") is never the budget · "agar budget allow kare toh app, nahi toh sirf website" keeps the type To be confirmed and does not exclude the website · "a WhatsApp button so people can order" is a WhatsApp button, not a 14-hour online ordering system · multi-word page names ("Practice Areas") are kept · "3 or 4 pages" is a range · "…ho jaaye toh accha" is a nice-to-have, not a decision · an answer that is only markup or keyboard-mash stays open instead of becoming a brief line · the client's typing is saved even on an instant reload · clicking "To be confirmed" selects it so typing replaces it.

**Reliability:** a double click counts once, everywhere, and the server ignores the same change request or message sent twice · two tabs or devices on one brief merge their changes (each save carries a revision; only a decision changed differently in both is taken from the newer copy, with a warning) · edits made offline wait in the browser and sync when the connection is back · what the client types on their link survives a refresh until it is sent · invalid edits (a past deadline, a negative budget, an empty project type) are refused with a message · deleting a brief closes its client link · a signing code works once, expires in 10 minutes and locks after 5 wrong tries · every client action is rate-limited · on a phone, ☰ in the top bar opens your briefs.

**Honest limits:** the reading is rules, not a language model, so unusual phrasing can still be missed or misread — that is why every Confirmed line shows the client's words next to it, anything in doubt stays To be confirmed, and both you and the client can correct any line before signing. With an AI key set, a second reader checks the brief, but a guess without a quote is still blocked. SMS codes need Twilio keys (not set on the live site), so phone sign-in and SMS signing codes are hidden or shown as demo codes there.

**📖 User guide:** every tool — what it does, how to use it, how it works — in the app (top bar → *User guide*), at [`/guide.html`](https://briefready-two.vercel.app/guide.html) and in [`docs/USER-GUIDE.md`](docs/USER-GUIDE.md).

## The problem, in one line

> _"Build a modern website quickly."_ — how many pages? which features? who writes the content? what does **quickly** mean?

Freelancers and small teams guess, the client expects something else, and the project bleeds time and money. BriefReady separates **what the client actually said** from **what still needs their answer** — before any work starts — and then carries the agreement all the way to a priced proposal and a signed, tamper-evident brief.

## ▶ Run it

Needs **Node.js 20+** (nodejs.org, LTS). No `npm install`: the server uses Node built-ins only (`npm dependencies: 0`).

```bash
git clone https://github.com/Aaru-Jain07/BriefReady-.git
cd BriefReady-
npm test          # 44 automated checks, about 20 s
npm run ci        # what GitHub Actions runs: syntax of every file + accuracy floor + the 44 checks
npm start         # http://localhost:8787  (PORT=3000 npm start to change the port)
```

Open the address, press **▶ Try the demo — no sign-up** (or `demo@briefready.app` / `BriefReady@2026`), and the five demo projects are in the left list.
Optional: `python dev_server.py` does the same and also downloads the landing-page photos once (without them the page draws its own scenes).

**Keys are optional.** Everything in the main journey works with no keys. To switch on the live extras, copy `.env.example` to `.env` (read on start, never committed) or set them as environment variables:

**AI tiers:** rules engine (always on, no key needed) → Groq → Gemini → OpenRouter. Each provider's models are discovered and ranked, the next model or provider is tried on failure, and `GROQ_MODEL` / `GEMINI_MODEL` can pin one. `/api/selftest` shows which tiers are live.

| Variable | Turns on | Without it | On the live site |
|---|---|---|---|
| `GROQ_API_KEY` · `GEMINI_API_KEY` · `OPENROUTER_API_KEY` | AI second opinion, voice-note transcription, AI translation fallback | the rule engine still does all the analysis; the AI panel says it is not configured | ✅ Groq (works) · Gemini set (backup) · OpenRouter not set |
| `RAZORPAY_KEY_ID` · `RAZORPAY_KEY_SECRET` | "Pay online" on the client page (test mode) | UPI QR, UPI/bank reference and manual confirmation still work | ✅ test keys |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `SMTP_FROM` | real emails (reset codes, the client's signing code, alerts) | codes are shown on screen, labelled as demo codes | ✅ |
| `UPSTASH_REDIS_REST_URL` · `UPSTASH_REDIS_REST_TOKEN` | shared storage for serverless hosting | data is saved in `data/db.json` | ✅ Mumbai region |
| `TWILIO_SID` `TWILIO_TOKEN` `TWILIO_FROM` | phone sign-in and the client's signing code by SMS | the phone sign-in option is not shown; a signing code for a phone number is shown on screen as a demo code | — not set |

Webhook and social sign-in keys are listed in `.env.example` too (not set on the live site).

**Check the keys:** open `/status.html` or `GET /api/selftest`. It calls each provider and reports OK / error, and never shows a key.

**Deploy:** import the repo into Vercel (no build step; `vercel.json` is included), add the variables above, and Upstash for storage.

## What it does

| | From the problem statement | | Beyond it — real-world features |
|---|---|---|---|
| 🟩 | **Confirmed · Unclear · Missing** for 14 decision slots; every Confirmed/Unclear point **cites the exact phrase** | ⚡ | **Assumption Firewall** — nothing (rules _or_ AI) enters the brief without a verbatim quote; inventions are blocked and logged |
| 🟨 | **Vague-term radar** — 666 vague words and phrases (507 in Indian scripts) incl. Hinglish (`jaldi`, `sasta`, `simple sa`) + 71 hedges | 🚩 | **Red-flag radar** — unlimited revisions, pay-after-launch, free sample work, outcome guarantees, big-product-small-budget |
| 📝 | **Editable brief** — only confirmed details filled, the rest **To be confirmed** | 🧩 | **Hidden requirements** — domain ownership, hosting, SSL, privacy policy, **India DPDP Act 2023** consent, **EU GDPR**, payment-gateway KYC — added as questions, never as facts |
| ☑️ | **Deliverables checklist** from confirmed details | 🔗 | **Client workspace** — one link; the client answers in their language, reviews every line, asks for changes, signs with a one-time code and pays; the brief updates itself and you get a live alert |
| ❓ | **Prioritised client questions** — copy, WhatsApp, email, read aloud, 3 tones | 💸 | **Proposal & invoice** — hours × rate, **18% GST**, discount, 30/40/30 milestones, **UPI scan-to-pay QR**, `.ics` + Google Calendar |
| 📋 | **Original wording** alongside, highlighted, each mark opens its evidence | 📥 | **Import** the client's request from a **PDF or Word (.docx) file**, a WhatsApp chat export or an email (`.eml`) — drag & drop; read in the browser, nothing uploaded |
| ✍️ | Edit, copy, download `.md`/`.json`, print | 🧯 | **Scope-creep check** — paste a new client message after sign-off; anything outside the brief becomes a priced change request |
| | | 🌍 | **Real world map** (Natural Earth coastlines, Equal Earth projection, live day/night) — 126 cities on every continent (38 in North America, 36 in South America) re-scored daily, **next 3 call slots** you and the client share, add any city |
| | | ✅ | **Ticks that do things** — tick a deliverable (progress bar, sidebar, alert at 100%), tick a red line to record what the client confirmed (it becomes a Confirmed fact with its own quote), mark questions answered, mark milestones **paid**, mark risks/requirements handled |
| | | 📄 | **Beautiful downloads** — one branded A4 template for the Brief, Proposal & invoice, Scope ledger and a full **Sign-off certificate PDF** (fingerprint + QR, brief, checklist, price, payments, risks, version history, ledger, signature lines) — each one also as a **Word (.docx)** file that opens in Word, Google Docs and LibreOffice |
| | | 🗑️ | **Delete a brief** (with confirmation), from the list or Ctrl+K |
| | | 🎚️ | **Effort band you control** (P10–P90) · **deadline reality check** with live public holidays · **live FX** |
| | | 🔁 | **Answer loop + numbered versions v1/v2/v3 with old-vs-new compare and question rounds** · **hash-chained double-entry scope ledger** + CSV · **hold-to-approve sign-off** with SHA-256 fingerprint |
| | | 🔔 | **Alerts** — in-app live (SSE), **Web Push to your phone** (self-generated VAPID), email, HMAC-signed webhooks |
| | | 🤖 | **CLARA** — a clarity assistant (request-bubble head, lens eye, clipboard body), voice + text in 17 languages, answers **only with engine numbers** |
| | | 🈯 | **The whole interface translates** — every label, button, toast and engine message — into 17 languages (Urdu right-to-left); only the name and the client's own words stay as they are |
| | | 🧪 | **Test lab** — live precision/recall on 148 labelled messages, the first scores on 79 unseen ones, accuracy by language, and **Rules vs AI** on the same labels |
| | | ▦ | **Pipeline board / portfolio** — every brief by stage with its deadline and what has been paid; move projects to In progress / Delivered (B key) |
| | | 🎬 | **~28 s camera-tour ad** — ten real photos standing in a 3D ring, the camera gliding photo to photo along a glowing *brief thread*, with an original procedural score → the same tour keeps running behind the hero → the **word storm** and the **Clarity Lens** → a scroll-driven 3D story over an animated silk background (raw WebGL shader, ~30 fps, paused when hidden) → the **brief desk** sign-in → first-run tour |

## ⏱️ Judge's 5-minute tour

**Fastest path:** open the live link → **▶ Judges: 1-click demo** → the **Feature checklist** under the CLARA thread (right-hand column; a bar at the bottom on phones). It lists **every feature (21), the same list for every brief**, and scores **each brief on its own**: a feature is ticked in a brief when it has happened there — a contradiction caught, a Hindi request read, a client link made, a signature, a payment, a change logged, deliverables ticked — or you opened it there. So the delivered Chai Kona demo starts at 11/21 and a new brief at 0/21; the score also shows next to every brief in the left list. **Next →** goes to the next feature you can do in the open brief; a feature that depends on what the client wrote (a contradiction, a Hindi request, red flags) offers the demo that has it. Accounts made by signing up get the same five demo projects, the same checklist and the guided tour on their first visit.

The longer walk-through below also covers the landing page:


1. **0:00** — `npm start` (or `python dev_server.py`). The ad plays (click once for sound): the camera tours ten photos from a vague request to a signed brief, rises to a God's-eye view of the whole ring, and ends with **BriefReady** written stroke by stroke.
2. **0:40** — Scroll to the **Clarity Lens** and move the lens over the client's message: underneath, the real engine marks what is Confirmed, Unclear and Missing. Type your own message, then send it straight into the app.
3. **1:10** — **Act 04 · Try to break it** — inject an assumption; the firewall blocks and logs it.
4. **1:40** — **Get brief-ready** → **▶ Try the demo — no sign-up**. On the sign-in desk, your cursor is a **clarity lens**; typing tidies the desk.
5. **2:20** — Press **1** (Analyze request): red flags + hidden requirements. Open the **Client** tab: create the **client workspace link**, open it in another tab, answer, review, sign with the code shown, and watch the alert and the diff. **5**: proposal with GST and the UPI QR. **6**: the world map and call slots. **7** (Change log): paste _"can you also add a blog and login?"_ into the scope-creep check. **8** (Sign-off): hold **A** to sign. **9**: the Test lab.
6. **4:30** — Switch the language to **हिन्दी** or **اردو**: every word changes, Urdu mirrors.
7. **4:50** — Open the **Sweet Crumbs Bakery demo** → **History**: the brief's versions **v1 → v2 → v3** with the clarity score climbing; click a step to see exactly which decisions changed and the client's own words that changed them. Press **B** for the pipeline board: the **Chai Kona café** demo is already at **Delivered**.
8. **5:20** — On **Analyze request**, press **Get a second opinion**: the AI's notes each quote the client, and anything with an invented quote or number is shown as blocked. Then the **Sharma Sweets** demo → **Client → Open as the client → Payments → Pay online** (test UPI `success@razorpay`): the milestone turns **Paid** and you get an alert.

> 📖 **For more details on every feature, see the [User Guide](docs/USER-GUIDE.md)** (also in the app at `guide.html` and behind the book button in the console).

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    A[Ad intro = first pass of the\nCSS-3D photo tour + WebAudio score] --> L[Landing\nhero tour + Clarity Lens + 3D scroll story]
    L --> S[Sign-in brief desk\nclarity lens + typing]
    S --> T[First-run tour]
    T --> C[Command centre\n9 tabs + insights panel]
    C --> EN[(engine.js\ndeterministic rules)]
    EN --> FW{Assumption Firewall}
    C --> V[CLARA\nvoice/text]
    TX[tx.js\nwhole-page translation] -.-> L & S & C
  end
  subgraph Server["Node server (0 deps)"]
    API[/JSON API/] --> AUTH[PBKDF2 accounts\nreset · OTP · OAuth · demo]
    API --> LLM[LLM gateway\nGemini · Groq · OpenRouter]
    LLM -->|proposals| FW2{firewall again}
    API --> LIVE[FX · holidays · geocoding · coastlines]
    API --> TR[Translate\nGoogle web endpoint → LLM, cached]
    API --> PORT[Client portal]
    API --> OB[(Outbox)] --> SSE[SSE] & PUSH[Web Push] & MAIL[SMTP] & HOOK[HMAC webhook]
  end
  C <--> API
  CL[Client on client.html] --> PORT
```

```mermaid
sequenceDiagram
  participant F as Freelancer
  participant B as BriefReady
  participant C as Client
  F->>B: paste / import request
  B->>F: Confirmed·Unclear·Missing + quotes, red flags, hidden requirements
  F->>C: workspace link (questions, client's language)
  C->>B: answers · line review · change requests
  B-->>F: live alert · diff (Missing → Confirmed)
  F->>B: accept / decline changes · share price
  C->>B: one-time code → sign (SHA-256) → pay (UPI / Razorpay)
  F->>B: price it (GST, milestones, UPI) · hold-to-sign
  B->>F: SHA-256 fingerprint · ledger baseline · calendar
  C->>F: "can you also add…?"
  F->>B: scope-creep check → priced change request
```

<details><summary><b>Configuration (.env) — all optional</b></summary>

| Variable | Unlocks |
|---|---|
| `GEMINI_API_KEY` / `GROQ_API_KEY` / `OPENROUTER_API_KEY` | AI second opinion and proposals (through the firewall), CLARA phrasing, translation fallback; Groq also transcribes voice notes. Models are discovered from each provider, so a retired model never breaks it |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Pay online on the client page (test keys `rzp_test_…` = no real money); webhook at `/api/rzp/webhook` |
| `SMTP_HOST/PORT/USER/PASS/FROM` | Emailed reset codes, client signing codes and email alerts (Gmail App Password, port 465) |
| `WEBHOOK_URL`, `WEBHOOK_SECRET` | HMAC-signed alerts to Slack/Discord/any https URL |
| `GOOGLE_/MICROSOFT_/GITHUB_CLIENT_ID` + `_SECRET` | Real social sign-in |
| `TWILIO_SID/TOKEN/FROM` | Phone sign-in and client signing codes by SMS (the phone sign-in option is hidden until these are set) |

Web Push and translation need **no keys**.
</details>

<details><summary><b>Project layout</b></summary>

```
dev_server.py      one command: assets + backend + browser
public/            index.html · signin.html · console.html · client.html · market.html · profile.html · guide.html
                   status.html · ai.html · security.html · terms/privacy/refund.html · sw.js · manifest.webmanifest
  assets/js/       engine.js · tx.js · i18n.js · icons.js · fx.js · robot.js (CLARA) · ad.js (hero tour) · landing.js · story3d.js
                   storm3d.js · aurora.js · signin.js · console.js · market.js · userguide.js · doctpl.js · cities.js
  assets/photos/   real photos (downloaded) · manifest.json · CREDITS.md · user/ (yours win)
  assets/geo/      land-110m.json (Natural Earth)
server/server.js   API, auth, translate, portal, LLM gateway, outbox, push, SMTP, webhooks, live data
test/run.js        44 checks (fixtures/: a Word file and two PDFs)
docs/USER-GUIDE.md the full user guide (generated from userguide.js)
others/            fetch_briefready_photos.py
```
</details>

<details><summary><b>Screens</b></summary>

| | |
|---|---|
| ![Ad end card](docs/screens/01-ad-endcard.jpg) | ![Landing](docs/screens/02-landing-hero.jpg) |
| ![Sign-in](docs/screens/03-signin.jpg) | ![Command centre](docs/screens/04-command-centre.jpg) |
| ![v1 vs v2 compare](docs/screens/05-versions-compare.jpg) | ![Hindi request with two budgets](docs/screens/06-contradiction-hindi.jpg) |
| ![Pipeline board](docs/screens/07-pipeline-board.jpg) | ![Marketplace](docs/screens/08-marketplace.jpg) |
</details>

## Responsible design

- **No assumptions as facts.** Code decides status; AI only proposes; hidden requirements are shown as *suggestions* and become *questions*, never Confirmed.
- **The client's words stay verbatim** — quotes and the original request are never translated or edited.
- **Privacy.** Offline, nothing leaves the browser. Online, briefs live in your account on your server. Translation sends interface strings (not request text) to the translation service. PBKDF2-SHA256 (210k), hashed sessions and one-time codes, identical reset answers for unknown emails, rate limits.
- **Human oversight.** Your approval is a deliberate 1.2 s hold; the client signs with a one-time code; open P1 questions stay outside agreed scope.
- **Accessibility.** Keyboard-first (1–9, j/k, Ctrl+K, ?), labelled controls, reduced-motion turns off the ad and calms every animation, ≤ 1 flash per second, RTL for Urdu.

## Honest capability matrix

| Capability | Status |
|---|---|
| Engine, firewall, brief, questions, red flags, hidden requirements, scope creep, ledger, sign-off, proposal maths | ✅ works offline, tested |
| Full-interface translation | ✅ with the server online (Google's free web endpoint, LLM fallback, cached) · ⚠️ offline only the built-in dictionary (core labels) · machine translation — native review recommended |
| Vague-term detection | ✅ English, Hinglish and 9 Indian languages (551 Indian-language vague words and hedges) · ⚠️ Odia and Urdu: detection + numbers only |
| Effort band · clarity score | ⚠️ transparent heuristics, not quotes or probabilities |
| Live FX / holidays / geocoding / coastlines | ✅ with the server online · India holidays from a bundled list (re-check festival dates yearly) |
| Client workspace | ✅ live on the deployed site · locally it works on the same machine/LAN (deploy or use a tunnel for real clients) |
| UPI QR | ✅ standard `upi://pay` link, in the proposal and on the client page · QR library loads from jsDelivr |
| Web Push | ✅ encryption verified by test · needs HTTPS or localhost |
| AI second opinion · voice-note transcription | ✅ **live** (Groq → Gemini) · every note quote- and number-checked by the server |
| Razorpay checkout | ✅ **live in test mode** · signature + server look-up before anything is marked paid |
| Email | ✅ **live** (SMTP) — reset codes, signing codes, alerts |
| SMS / social sign-in | ✅ implemented · need Twilio / OAuth keys (not set on the live site); otherwise labelled demo codes / "not configured" sheet |
| Rules vs AI | ✅ Test lab measures both on the same labelled tests (needs the AI key) |
| Request from PDF / Word · Word export | ✅ text PDFs (Word, Google Docs, Chrome, LibreOffice) and .docx read in the browser, incl. Indian scripts · ⚠️ scanned PDFs, photos, old .doc and password-protected PDFs are refused with a "paste the text" message; some LibreOffice Hindi PDFs come out with a few garbled words · every document downloads as .docx |
| Live key check | `GET /api/selftest` calls each AI provider and Razorpay and reports OK / error — never shows a key |
| Photos | ✅ 10 real photos (Unsplash License) downloaded on first run · drawn fallback scenes otherwise |

## Tech & licences

Vanilla JS · CSS 3D (no WebGL needed) · WebAudio (no audio files) · Web Speech API · Node 20 built-ins only · Fonts: Space Grotesk, IBM Plex Mono, Noto (OFL) · Photos: Unsplash License, credited on screen and in `CREDITS.md` · Coastlines: Natural Earth (public domain) via world-atlas (ISC) · qrcode-generator (MIT) · Razorpay Checkout (official script, loaded only when paying) · Live data: open.er-api.com / frankfurter.app, date.nager.at, Open-Meteo geocoding.

**AI disclosure:** built during the event with significant help from Claude (Anthropic); all generated code was reviewed, run and tested by the team. Free APIs and open-source pieces are listed above.

**Originality:** all code in this repository was written for BriefReady during the event. No code was taken from other teams' projects; the only outside code is loaded as-is from its official source (QR library, Razorpay Checkout, map data, fonts) and listed above. `npm dependencies: 0`.

## Roadmap

**Next (weeks):** SMS signing codes and phone sign-in switched on (code done, needs Twilio keys) · Google sign-in switched on (code done, needs OAuth keys) · invoice PDF with the brief fingerprint embedded.

**Then (months):** import an email thread or WhatsApp export with quoted replies stripped · full understanding of Odia and Urdu, checked by native speakers · Razorpay live mode with payouts on milestone sign-off · a shared clause library for agencies (their own standard questions and red flags).

**Later:** a browser extension that checks a brief inside Gmail / Upwork / Fiverr before you reply · team analytics (which clients cause the most change requests, average clarity by source) · an open API so other tools can send a request and get the checked brief back.

## Team

| | Role | Contact |
|---|---|---|
| **Aaradhya Jain** | Product, design & frontend | [aarusjain07@gmail.com](mailto:aarusjain07@gmail.com) · [github.com/Aaru-Jain07](https://github.com/Aaru-Jain07) |
| **Aaditya Kore** | Engine, backend & testing | [aadityambk@gmail.com](mailto:aadityambk@gmail.com) · [github.com/aadityambk-del](https://github.com/aadityambk-del) |

Dwarkadas J. Sanghvi College of Engineering, Mumbai · Team **Table For Two**

Questions or feedback? [Open an issue](https://github.com/Aaru-Jain07/BriefReady-/issues) or email either of us.

<div align="center"><sub>Made with ✍️ by <b>Table For Two</b> — Aaradhya Jain · Aaditya Kore</sub></div>
