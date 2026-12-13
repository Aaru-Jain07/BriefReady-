# BriefReady — user guide

Every tool in BriefReady: what it is for, how to use it, and how it works inside. The same guide is in the app (📖 User guide) and at `/guide.html`.

## Start here

### ◎ How BriefReady works (the one rule)

BriefReady turns a messy client message into a project brief you can build from. The one rule: nothing becomes "Confirmed" unless the client's own words say it. Everything else is "Unclear" (said, but vaguely) or "Missing" (never said) — and each of those becomes a question for the client.

**How to use it**

1. Paste the client's message (or pick a sample / demo).
2. Read the three columns: Confirmed · Unclear · Missing.
3. Fix the brief, send the questions, let the client answer and review on their own link.
4. Price it, sign it off, and track every later change.

**How it works**

- The review runs in your browser with a rules engine: no AI is needed and nothing is invented.
- It checks 14 decisions every project must settle (type, pages, features, deadline, content owner, definition of done, budget, devices, design, hosting, audience, approver, revisions, support).
- Every finding keeps the exact position of the words it came from, so you can always click through to the evidence.

### ✓ Feature checklist

Under the CLARA thread, a checklist shows every feature (21) for the brief you have open, and how many of them have happened in that brief. Every brief has its own score, also shown next to it in the left list.

**How to use it**

1. The list is the same for every brief: the three Round 2 improvements (a contradiction caught, the client's own workspace, an Indian-language request), then every feature from pasting a request to signing, payment, deliverables, the board, the Test lab, CLARA and the marketplace.
2. A feature is ticked in a brief when it has happened there (for example a client link made, a signature, a payment, a change logged) or you opened it there. The delivered Chai Kona demo starts high; a new brief starts at 0.
3. Press "Next →" for the next feature you can do in this brief, or "Show me" on any line. A feature that depends on what the client wrote (a contradiction, a Hindi request, red flags) says which demo has it, one click away.
4. Tick or untick a line yourself; fold the list from its header, or "Hide" it (a small "✓ Checklist" button brings it back). "↺ Reset" puts the five demo projects back as they started.

**How it works**

- Each brief is scored from what is saved in it (its analysis, client link, signature, payments, changes, deliverables) plus what you opened while it was open.
- Progress is kept per account in this browser.
- On a wide screen it sits under the CLARA thread; on a phone it is a bar at the bottom of the screen.

### ⎆ Sign in, demo account and your data

Use your own account, or press "Log in with the demo account" to explore with five ready-made projects.

**How to use it**

1. On the sign-in page press "Log in with the demo account" — you get your own private copy, so nobody else sees your edits.
2. Or create an account with email and password.
3. Or press "Just trying it? Continue without an account" — everything then stays in this browser only.

**How it works**

- Signed-in briefs are stored on the server (shared storage), so they survive a refresh and work on any device.
- Passwords are hashed (PBKDF2) and sessions are stored only as hashes.
- Demo copies are deleted automatically after 3 days.

### ▦ The command centre at a glance

Left: your briefs and the sidebar panels. Middle: the tools for the open brief, as tabs. Right: the CLARA thread (assistant and activity). Top: search, language, sound, alerts, guided tour, shortcuts and your account.

**How to use it**

1. Tabs 1–3 are the core: Analyze → Brief → Client questions.
2. Press "More tools" to show tabs 4–9: Timeline & effort, Proposal & invoice, Map, Change log, Sign-off, Test lab.
3. Press 1–9 on the keyboard to jump between tabs.

**How it works**

- Every tab works on the brief that is open on the left. Switching brief switches every tab.

## Core workflow

### 1 Analyze request

Paste a client message and get the three-colour review, risk gauges, red flags and "usually needed" items.

**How to use it**

1. Paste the message into the box (it analyses automatically on paste), or press a sample chip, or "Import file".
2. Optional: add the client's name and city (used for questions, time zones and holidays).
3. Read the gauges: Clarity (how much is decided) and three risks — scope, timeline, money.
4. Click any highlighted words in "Original wording" to see the evidence for that label.
5. On an Unclear or Missing item press "✓ Client confirmed…" to record what the client told you on a call.
6. Check "Red flags for you" and "Usually needed — not in the request", tick what you have handled, or add a suggested question.

**How it works**

- Vague words ("modern", "ASAP", "सस्ता", "சீக்கிரம்") are matched from a list of 666 vague words and phrases (507 of them in Indian scripts) and 71 hedges in English, Hinglish and 9 Indian languages; each one makes its decision Unclear and adds a question.
- Hedges ("maybe", "शायद") downgrade a Confirmed item to Unclear — a maybe is not a commitment.
- Red flags are risky terms for you (unlimited revisions, payment only after launch, "exposure", equity instead of fee, free sample work, outcome guarantees, big product + small budget, rush, open-ended scope).
- "Usually needed" items (domain, hosting, SSL, privacy policy, DPDP consent, payment KYC, backups, analytics, accessibility) are suggestions only — they never become Confirmed.

### 2 Brief

The editable brief and the deliverables checklist.

**How to use it**

1. Click any value to edit it — edits save automatically and show "edited by you" (press "revert" to undo).
2. Tick deliverables on the checklist as you build them; the progress bar and the sidebar update.
3. Red checklist lines are decisions the client still owes: press "✓ Client confirmed…" to settle them.
4. Export: "⬇ PDF", "⬇ Designed HTML", "Copy full draft brief", plain text, .md or .json.

**How it works**

- Only confirmed values are pre-filled; everything else reads "To be confirmed" until the client settles it.
- The checklist is built from confirmed type, pages, features, devices, content, design and hosting.

### 3 Client questions and the answers loop

The questions to send, a ready message, and the loop that checks the client's answers.

**How to use it**

1. Untick any question you do not want to send. "Must ask" questions come first.
2. Pick a tone — Friendly, Formal or WhatsApp short — and, for a request in an Indian language, the language of the message. A Hinglish request (Hindi in English letters) gets its questions in Hinglish, with English and हिन्दी one click away.
3. Copy it, read it aloud, or open it in WhatsApp or email.
4. When the client replies, paste the answers into "Client answers loop" and press "Apply answers & re-check".
5. Answers that are not real answers ("idk", "ASAP", a past date, ₹50) are held back; press "Copy follow-up for the client" to ask again politely.
6. "History" shows every version of the brief and what changed.

**How it works**

- Each answer line is matched to a decision and validated (a deadline must be a real future date, a budget must be a sensible number, a page answer needs a count or a list) before it can confirm anything.
- A newer answer replaces an older value, and the old value is kept as history.

## Round 3: the three promised improvements

### ⚖ Improvement 1 · Evidence Engine: contradictions and "why this label"

Catches a client saying two different things — two budgets, two deadlines, two page counts — and shows the reason behind every line.

**How to use it**

1. Open the Sharma Sweets demo (or the "two budgets" sample).
2. The card "The client said two different things" shows both quotes side by side, with the words around them.
3. If you already know which is final, press "✓ This one is final". Otherwise the question goes first in the client message.
4. Click any line to open its evidence: Source (the request, the client's answer, AI, or you), Rule, Evidence, and any contradiction.
5. When the client later answers with a new value, "Updated by the client's answers" shows old → new.

**How it works**

- The engine collects every amount (₹, $, k, lakh, हज़ार), every delivery date and every page count, and compares them.
- Two different values inside the request = a contradiction: both stay Unclear, nothing is guessed.
- A different value inside the client's answers = an update: the newer one wins and the old one is kept as history.
- Hosting costs, monthly fees, percentages and ranges are not mistaken for a second budget (0 false alarms on the test set).

### ⇄ Improvement 2 · Client workspace — your side

Give the client their own link, then follow everything they do from the Client questions tab.

**How to use it**

1. Open the ◎ Client tab (next to Client questions) and press "Create client workspace link". A red badge on the tab counts new answers, messages, change requests and payment claims (the Sharma Sweets demo already has one).
2. Send it with "Copy link" or "Send on WhatsApp". Press "Open as the client ↗" to see their side.
3. Watch the status: opened (how many times), answered, and the line-by-line review (agreed / questions / changes).
4. "The client asked about these lines" lists their questions and change notes.
5. Change requests: press "✓ Accept (+hours)" or "✕ Decline" (with a reason the client sees). Accepted hours go into the Change log.
6. Set the shared status: "Mark In progress", "Mark Delivered" or "Automatic".
7. After you edit the brief, press "Share latest brief" — any line that changed must be reviewed again.
8. Read and reply to the client's messages, open their files and play their voice notes.
9. When every line is agreed, the client can sign; you see their name, the time and the fingerprint.
10. Payments: when the client says they paid a milestone (with their UPI reference), press "✓ Received" once the money is in your account — it is marked paid on the Proposal tab too.
11. "What the client sees": choose whether the price & payments and the "Not included" list are shown on their page. The brief lines and questions are always shared; your notes, risk scores, red flags and effort estimates never are.
12. "⏰ Waiting on the client" lists only what is still waiting on them (questions, lines to review, the signature, payments due soon). "Post a reminder on their page" puts it in their messages; "Remind on WhatsApp" opens the same text in WhatsApp.

**How it works**

- The status the client sees is computed: Needs answers → In review (they answered or reviewed) → Agreed (every line agreed and no change pending) → In progress → Delivered (set by you).
- The client never sees your private labels, red flags or notes — only the brief values and their own words.
- You get a live alert when the client opens, answers, reviews or asks for a change. The panel also refreshes every 30 seconds.
- Links last 30 days; each answer, review, message, file and change request is rate-limited.
- Files (photos, PDFs, voice notes up to about 500 KB) are stored separately from the brief for 30 days and only open through the private link.
- The client's signature fingerprint is a SHA-256 hash of the agreed lines, their name and the time. If you change the brief afterwards, the old signature is marked as outdated and the client is asked to sign again.
- Payment amounts and dates are the same as on your Proposal tab. A Razorpay payment is confirmed by itself (signature check + look-up at Razorpay); a UPI or bank reference sent by the client waits for your "✓ Received".
- The client signs with a one-time code sent to their email (or SMS when Twilio is set up). With neither set up, the code is shown on their screen labelled as a demo code. You see who signed, the masked email or number, and how many rounds of questions it took to agree.

### ☺ Improvement 2 · Client workspace — the client's side

What your client sees when they open the link. No account and no app needed.

**How to use it**

1. A status tracker at the top: Needs your answers → In review → Agreed → In progress → Delivered.
2. 1 · Answer the questions — by typing, by speaking (🎙), or with "I don't know yet", which stays open instead of being guessed.
3. 2 · Check the brief, line by line — ✓ Agree, ? Question or ✎ Change (a note is required for a question or change).
4. 3 · Ask for a change — they see straight away "about N h of extra work", then whether you accepted or declined it.
5. Each question also has 📎 Attach (photo, PDF or text file) and 🎙 Voice note (records up to 60 seconds).
6. 4 · Sign the brief — once every line is agreed: type the full name, enter an email or mobile number and press "Send code", type the 6-digit code, tick "I agree" and press Sign. Both sides see the same fingerprint, and "Signed brief (PDF)" gives the client their own printable copy.
7. 5 · Payments — each milestone with its amount and due date, a "Pay by UPI" button, and "I have paid" with the reference number.
8. 6 · Messages — a chat with the freelancer that stays with the brief.

**How it works**

- The page is written in English or any of the 9 Indian languages (the client can switch language at the top).
- It refreshes itself every 20 seconds, so replies, accepted changes and confirmed payments appear without reloading.
- The extra-work estimate uses the same engine: named features carry hours; otherwise a page adds about 6 h and anything else about 4 h.
- Voice notes are turned into text in the client's language (Groq Whisper) and the words are put into the answer box, so the client only checks them and presses Send; you see the transcript next to the audio.

### अ Improvement 3 · Indian-language requests (9 languages)

Requests written in Hindi, Marathi, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati or Punjabi are understood — and the questions and the client's page go back in that language.

**How to use it**

1. Paste a message in one of these languages (or press the "हिन्दी" / "मराठी" sample, or open the Sharma Sweets demo).
2. A note says which language was detected. Quotes stay in the client's own script and digits.
3. On Client questions, switch the message between English and the client's language.
4. The client workspace link opens in that language too.

**How it works**

- Hindi and Marathi: dates ("15 मार्च 2027 तक", "अगले शुक्रवार तक"), amounts ("40 हज़ार", "डेढ़ लाख", "30-40 हज़ार"), Devanagari digits (५), pages ("5 पेजची"), features, who provides content, approver and revisions — with 214 vague words and hedges.
- Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati and Punjabi: project type, pages, features, dates, amounts (ஆயிரம் / వేలు / ಸಾವಿರ / ലക്ഷം / হাজার / હજાર / ਹਜ਼ਾਰ), who provides content and devices — with a smaller vocabulary.
- Contradictions work in every one of these languages ("budget 40 ஆயிரம்" … "30 ஆயிரம் போதும்").
- Odia and Urdu are detected and named honestly; their numbers and ₹ amounts are read, but their words are not understood yet.

## More tools

### 4 Timeline & effort

Is the deadline realistic, how many hours should you quote, and what is the budget in your currency?

**How to use it**

1. Set the client's city on the Analyze tab (for their country's public holidays).
2. "Deadline reality check" shows working days until the deadline, holidays in between, and whether your hours fit.
3. Choose the hours to quote with − / +, by typing, or with the slider: Lean = best case, Plan = most likely, Safe = with a buffer.
4. "Budget · live exchange rates" converts the client's budget into other currencies.

**How it works**

- Effort band: a base for the project type + extra pages + each named feature, widened for every Unclear or Missing decision. Lean is the optimistic end, Plan the most likely, Safe includes a buffer.
- Capacity = working days × 6 focused hours. Weekends and public holidays (from date.nager.at, for the client's country) are skipped.
- It warns if the deadline is on a weekend or a holiday, already past, or too tight for the likely hours.
- Exchange rates are live (open.er-api.com, frankfurter.app); with no internet it says so instead of guessing.

### 5 Proposal & invoice

Turn the brief into a priced proposal with GST, three payment milestones and a scan-to-pay UPI code.

**How to use it**

1. Enter your hourly rate, currency and any discount; tick GST 18% if you are GST-registered.
2. Add your name and UPI ID (for example name@okbank) to get a QR code for the advance.
3. Check the milestones table: Advance (30%) when the brief is signed, Design approved (40%), Launch & handover (30%) on the deadline.
4. Tick a milestone when the client pays — you get a "Payment received" alert and the progress bar moves.
5. Add milestones to Google Calendar or download them as a calendar file (.ics).
6. Export: "⬇ PDF", "⬇ Designed HTML", "Copy proposal".

**How it works**

- Total = hours (from Timeline) × rate − discount, + 18% GST when INR and ticked.
- It warns when your total is above the budget the client stated, so you can trim scope or explain the gap.
- The proposal lists only confirmed scope; everything else is listed as "Not included until confirmed".
- The UPI QR is a standard upi:// payment link that any UPI app can open. With Razorpay keys set (the live site has test keys), "Pay online" confirms a milestone by itself.

### 6 Client time zones — map and best call times

See where your clients are, who you can call right now, and the best times for a call this week.

**How to use it**

1. The world map plots cities on every continent, plus any city you pick for a client on the Analyze tab.
2. "Clients you can call right now" lists clients currently inside their working hours.
3. "Best times to call" gives the next three one-hour slots inside both working days.
4. "Change since yesterday" shows whether today is a better or worse day to reach each client.

**How it works**

- Call score = the overlap between your working day (9:00–19:00) and theirs (9:00–18:00), from 0 to 100.
- Weekends and public holidays in the client's country cut the score to a quarter.
- Time zones come from the browser's own time-zone data, so daylight-saving changes are handled.

### 7 Change log — scope creep and hours

After the brief is signed, check every new client request against it, and keep a tamper-proof log of extra hours.

**How to use it**

1. Paste a new client message into "Is this new request extra work?" and press "Check against the signed brief".
2. Anything new (a feature, pages, a device) is listed with an hours estimate. Press "+ post change request" to log it.
3. Accepted change requests from the client workspace are logged automatically.
4. "Check nothing was altered" verifies the whole log; "Download CSV" exports it.

**How it works**

- Signing the brief posts the baseline hours; every later change is a new entry.
- Each entry is recorded twice — where the hours went and who approved them — so the totals always balance.
- Each entry also stores a SHA-256 hash of the entry before it. Editing any old line breaks the chain, and the check shows exactly where.

### 8 Sign-off — proof of agreement

Approve the agreed brief and get a fingerprint that proves later that nothing changed.

**How to use it**

1. Check the readiness note: it warns if any must-ask decision is still open.
2. Hold "Hold to approve" for 1.2 seconds (or hold the A key). Letting go early cancels, so nothing is approved by accident.
3. Download the sign-off certificate (PDF or designed HTML), or copy the sign-off text.
4. Later, press "Verify fingerprint" to prove the brief is unchanged.

**How it works**

- The fingerprint is a SHA-256 hash of the title, the request, the answers, the brief values and your edits.
- Changing even one character gives a completely different fingerprint, so any later edit is detected.
- Signing also posts the baseline hours to the Change log. The client signs on their own link with a one-time code (email, or SMS when set up); their signature shows here too.

### 9 Test lab — proof the engine works

Runs 148 hand-labelled client messages in 11 languages (English, Hinglish and 9 Indian languages) live in your browser and shows the scores.

**How to use it**

1. Read the gauges: vague words flagged correctly / caught, missing details caught, contradictions caught, stated details found, and speed.
2. "Accuracy by language" splits the same tests by the language of the message.
3. The table shows every test message with its results.
4. Try the Assumption Firewall: type a detail the client never said and press "Inject" — it is blocked.
5. "Rules vs AI": press "Run the comparison" (needs the AI key — the live site has one). It sends 12 labelled test messages in different languages to the AI and scores the AI's answers with the same labels as the rules, after the firewall.

**How it works**

- Each test message has the correct answers written by hand. The engine's output is compared with them every time you open the tab.
- Honest note: the tests were also used to improve the rules. Two batches (55 messages, then 24 Tamil/Bengali/Gujarati) were labelled before the engine saw them, and their first unseen scores are shown separately.
- The Firewall accepts a proposed detail only if its quote is found word for word in the request.

## Helpers

### ☻ CLARA, the assistant

The robot in the corner (and the box on the right). Ask it about the open brief in plain words.

**How to use it**

1. Press the robot or "/" and ask, for example: "what is missing?", "vague words?", "effort?", "deadline?", "first question?".
2. Its answers and the app's activity appear in the CLARA thread on the right.

**How it works**

- CLARA only answers with numbers the engine computed. A built-in critic rejects any reply that contains a number the engine did not produce.
- It answers in English or Hindi, following the interface language.

### ⌘ Command palette and keyboard shortcuts

Do almost anything from the keyboard.

**How to use it**

1. Ctrl/⌘ K opens the palette: paste a long request to analyse it at once, or type to find an action — go to a tab, load a sample, open a brief, copy the client questions, new or delete brief, download the brief / proposal / sign-off PDF, ask CLARA, change language, toggle sound, replay the tour.
2. Shortcuts: 1–9 switch tabs · / ask CLARA · j / k move through findings · Enter open the evidence · hold A to approve on Sign-off · Esc close · ? show the list.

**How it works**

- The "⌨ Shortcuts" button in the top bar shows the same list.

### ⇪ Import a PDF, Word file, WhatsApp chat or email

Bring in a real conversation instead of copying it by hand.

**How to use it**

1. Press "Import file" (Analyze tab) or "⇪ Import PDF / Word / chat / email" (sidebar), or drop a file anywhere on the page.
2. PDF or Word: import the client's brief as a .pdf or .docx — the text is read in your browser (nothing is uploaded) and analysed at once. Read the imported text once and fix anything that came out wrong.
3. WhatsApp: in the chat, choose "Export chat" (without media) and import the .txt.
4. Email: import the .eml file. Plain .txt and .md also work.

**How it works**

- For a WhatsApp export, timestamps are removed and only the client's messages are kept (yours are dropped); the client's name is filled in.
- For an email, the subject and body are kept and HTML is stripped.
- PDFs: text-based PDFs (made by Word, Google Docs, Chrome, LibreOffice…) are read page by page, including Hindi and other Indian scripts; a scanned PDF, a photo or a password-protected PDF gets a clear message to paste the text instead.

### ⇄ Marketplace — brief-checked projects

Clients post a project; BriefReady shows what is missing before it goes live, so freelancers quote on facts.

**How to use it**

1. Find a freelancer (tab 2): search public profiles by name, skill or city, or tap a skill; every card shows what the person has really done on BriefReady — briefs signed, average clarity, member since. "Post a project for them" starts a post with their skills filled in.
2. Posts can carry up to 6 attachments (photos, PDFs, text; 1 MB each) — a menu, a logo, an old site screenshot. Anyone signed in can open them on an open post; only the poster can add or remove them.
3. Open the Marketplace (account menu, command palette, or the link in the landing footer).
4. Post a project: write it like a WhatsApp message. The brief check beside the form shows the clarity score and the questions freelancers will ask, live, before you post.
5. Browse: every card shows clarity, budget, deadline, skills and how many details are still missing. Open one to see the request with stated words in green and vague words in amber.
6. Apply with a proposal, your price and time; the questions BriefReady suggests are ticked for you.
7. The client shortlists, asks for changes, accepts or declines. Each application has a private chat (updates every 5 seconds).
8. Accept turns the project into a brief in the freelancer's command centre, ready for questions, quote and sign-off.

**How it works**

- The same rules engine scores the post on the server and in the browser; nothing is invented.
- Only the client and that applicant can see an application and its chat. One application per person per project; a declined or accepted application cannot be reopened.
- A freelancer's profile is shown to the client only when the freelancer made it public.

### ☺ Your freelancer profile

A shareable page for clients: what you do, your skills and links, and real numbers from your work.

**How to use it**

1. Account menu → "☺ My profile" (or the command palette).
2. Fill in headline, role, skills, availability, location, rate, about you and up to 12 portfolio links.
3. Switch "Public profile" on and pick an address — your page is profile.html?u=your-name.

**How it works**

- Private by default. Stats (briefs written, signed, average clarity, client sign-offs) are counted from your briefs and cannot be typed in. No star ratings.
- Only http and https links are accepted; links are not verified — clients open them to judge the work.

### 👥 Team members and roles

Work on briefs together as a studio or agency.

**How to use it**

1. Account menu → "👥 Team" → Create a team.
2. Create an invite link as Editor (can change team briefs) or Viewer (read only). Send the link; it works once and expires in 7 days. With email set up, it can be emailed for you.
3. Teammates' briefs appear under "Team briefs" in the sidebar with who last edited them.
4. The owner can change roles or remove people; anyone can leave. The Activity list shows who changed what.

**How it works**

- The server checks the role on every change — a viewer's edits are never saved, even if the screen allowed typing.
- A team brief is saved back to its owner's copy; signatures and client links stay with the owner.

### ✓ Trust pages — AI transparency, security, status

Plain-language pages that explain how decisions are made and show the system's live state.

**How to use it**

1. AI transparency: what the rules engine decides, where AI is used (only when switched on) and what it can never do.
2. Security: how passwords, sessions, client links, teams and the marketplace are protected.
3. Status: live check of the server, storage, AI, email, payments and SMS — and the engine's benchmark run on your device.

**How it works**

- All linked from the landing page footer and from each other.

### ▦ Pipeline board — every brief by stage

One screen that shows where every project stands, from first message to delivered.

**How to use it**

1. Press "▦ Board" under "+ New brief" (or the B key, or "Open the pipeline board" in the command palette).
2. Seven columns: Draft, Questions to ask, Waiting on client, In review, Agreed, In progress, Delivered. Each card shows the client, the date, the clarity score, the deadline and how much of the shared price has been paid (portfolio view).
3. The line at the top counts what needs you: briefs waiting on the client, change requests to decide and payments to confirm.
4. On Agreed and later cards: "Start work →", "Mark delivered →" or "← Reopen" — the client's page shows the new status too.
5. The Chai Kona café demo is already in Delivered: signed, every deliverable ticked and every payment received.
6. Click a card to open that brief. Esc closes the board.

**How it works**

- For briefs with a client link the stage comes live from the client workspace (answers, reviews, signature); others are placed from what is in the brief (empty, analysed, signed).
- Only the stages a freelancer decides (in progress, delivered) can be moved by hand — the rest follow what the client actually did.

### ⤓ Install as an app (works offline)

Put BriefReady on your phone's home screen or your computer like a normal app.

**How to use it**

1. Chrome / Edge on a computer: the install icon in the address bar, or menu → "Install BriefReady".
2. Android: menu → "Add to Home screen". iPhone: Share → "Add to Home Screen".
3. Long-press the icon for the "New brief" and "User guide" shortcuts.

**How it works**

- A service worker keeps the app's pages and files on the device, so the console opens and the rules engine runs without internet; briefs saved in your account sync when you are back online.
- The server (sign-in, client links) is never cached, so nothing private is stored offline beyond what your browser already keeps.

### ✦ Samples, templates and demos

Ways to start without a real client message.

**How to use it**

1. Sample chips on the Analyze tab: vague, clear, app, hinglish, हिन्दी, मराठी, two budgets.
2. "✦ Start from a template" in the sidebar creates a new brief from a typical request: Restaurant website, Clinic booking site, Online store, Portfolio, Mobile app.
3. The demo account includes five complete projects, listed furthest along the board first: Chai Kona café (delivered and paid), Thread & Wick (signed, with a change log), Sharma Sweets (Hindi, two budgets, client workspace in use), Sweet Crumbs (answers loop) and Dr. Mehta (Hinglish app).
4. On a new, empty brief: "Or start from a template" — Website, Online store, Mobile app, Logo & branding, Video / reel or Social media — adds the 5 questions that kind of project always needs to Client questions (also in the command palette).

**How it works**

- Demo projects are added once per account. A demo you delete stays deleted.

### ☰ Sidebar panels

Live summaries of your work, under the brief list.

**How to use it**

1. Workspace: number of briefs, average clarity, signed briefs, urgent questions.
2. Your clients usually forget: the decisions most often missing across all your briefs — worth asking every new client up front.
3. Upcoming deadlines: days left for each brief with an exact deadline.
4. This brief: delivered, paid, questions answered, warnings dealt with, signed.
5. Client's local time: their time now and the working hours you share today.
6. Quick actions and Activity (recent analyses with their clarity).

**How it works**

- Everything is recalculated from your briefs whenever something changes.

### 🔔 Alerts and notifications

Know when something happens without watching the screen.

**How to use it**

1. Press the bell to open the Notification centre: recent alerts (client opened the link, answered, reviewed the brief, asked for a change, payment received, all deliverables done) and which delivery channels are on.
2. When the server has push keys, press "Enable phone alerts" to get alerts even when the tab is closed (web push).

**How it works**

- In-app alerts arrive live while the app is open; push messages are encrypted to your browser (Web Push standard).
- Email alerts and a signed webhook (Slack, Discord or any URL) switch on when their keys are added on the server.

### 🌐 Language, voice and sound

Use the app in your language and by voice.

**How to use it**

1. The language selector (top bar) switches the interface between 17 languages; Urdu reads right to left.
2. Press 🎙 to dictate a request in any language your browser supports.
3. "🔊 Read aloud" (Client questions) reads the message out loud.
4. ♪ turns the interface sounds on or off.

**How it works**

- The main labels are written by hand for all 17 languages; everything else on screen is machine-translated on the fly. If that service is offline, a missing piece falls back to English instead of showing a broken label.
- Client quotes are never translated — they always stay in the client's own words.

## Round 3: also added

### ⇆ Client replies over rounds — v1 vs v2 vs v3

Every round of client replies becomes a numbered version, so you can see exactly how the brief got clearer and which words of the client changed each decision.

**How to use it**

1. On Client questions, every re-check after the client replies saves a version: v1 is the first analysis, v2 the first reply, v3 the next, and so on.
2. The History card shows a timeline v1 → v2 → v3 with the clarity score of each and the change (+/−). Click any step to compare it with the one before.
3. The compare table lists only the decisions that changed: the old value struck through, the new value highlighted, and "Client wrote: …" with the exact words that changed it. Tick "show unchanged" to see all 14 decisions.
4. Under the table, "What the client sent" shows the full reply for that version.
5. With a client link: once the client answers, the Client tab offers "Send as round 2" with the questions that are still open. The client sees "Round 2" on the same link, and their earlier answers stay listed.
6. The Sweet Crumbs and Dr. Mehta demos already have three versions to try.

**How it works**

- A version stores a snapshot of every decision when it is made (status, value and the quote it came from), so later edits cannot rewrite history.
- Each portal round keeps its questions and answers on the server; a new round starts only after the current one is answered.

### ✦ AI second opinion — what the rules missed

A second reader (Groq, with Gemini as backup) looks at the request after the rules engine and lists what it missed, what is risky and what two people could read differently — without being allowed to invent anything.

**How to use it**

1. On Analyze request, scroll to the "AI second opinion" card and press "Get a second opinion".
2. Each note says Missed, Risk or Ambiguous, quotes the client's exact words it is about, and suggests one question to ask.
3. Press "+ Add to client questions" to send that question with the others.
4. Notes the server refused are listed under "Blocked by the firewall" with the reason.

**How it works**

- The server keeps a note only if its quote appears word for word in the request.
- Every number in a finding (budgets, dates, counts) must also appear in the request; a finding that states a number the client never wrote is blocked. The suggested question may offer options ("2 or 3 rounds?").
- The AI never changes the brief by itself: its notes are suggestions you choose to act on.

### ₹ Getting paid — Razorpay, UPI QR and bank transfer

Each payment milestone on the client's page can be paid online through Razorpay (card, UPI, netbanking), by scanning a UPI QR code, or by UPI/bank transfer with a reference number.

**How to use it**

1. Add your UPI ID and milestones in Proposal & invoice, then create the client link (Client tab).
2. On the client page, step 5 Payments: "Pay online" opens Razorpay checkout; "Show QR" shows a code any UPI app can scan with the amount filled in; "I have paid" lets the client send a UPI or bank reference.
3. A Razorpay payment is marked Paid by itself and you get a "Payment received" alert; a reference sent by the client waits for you to confirm it.
4. While test keys are used, the client page says "Test mode" — no real money moves (UPI test ID: success@razorpay).

**How it works**

- The order and the amount are created on the server, never in the browser.
- After checkout the server checks Razorpay's signature and then asks Razorpay for the payment itself: only a captured payment for that exact order and amount marks the milestone Paid.
- The Razorpay webhook (/api/rzp/webhook) catches payments even if the client closes the tab; it also looks the payment up before trusting it.
