# Test BriefReady in 10 minutes

Open **https://briefready-two.vercel.app/console.html** (or run `python dev_server.py` and open the address it prints).
No sign-up is needed. Do the tests in order.

> 📖 **For more details on any feature, see the User Guide**: open **https://briefready-two.vercel.app/guide.html** (or the book button in the console, or `docs/USER-GUIDE.md`).

## Quickest way to see everything

Press **▶ Try the demo** (or sign up — new accounts get the same five demo projects and the guided tour) and follow the **Feature checklist** under the CLARA thread. Every brief has the same list of 21 features and its own score (also shown next to each brief in the left list); **Next →** goes to the next feature you can do in the open brief, and features tick themselves as they happen.

## Test 1: the core flow (most important, this is what judges do)
1. Click **New brief** and paste this:
   > Hi, I need a website for my yoga studio in Pune. Something modern and clean, maybe 5-6 pages, Home, About, Classes, Contact. We want online booking for classes. Budget around 40k, need it soon, before Diwali if possible. My partner will approve the design.
2. It should analyse by itself. Check:
   - **Confirmed:** yoga studio website, pages Home / About / Classes / Contact, online booking, partner approves
   - **Unclear:** "modern", "clean", "maybe 5-6 pages", "Budget around 40k", "soon", "before Diwali"
   - **Missing:** content owner, devices, hosting, revisions, support after launch
   - every line shows the exact words from the request (the quote)
3. Edit one line in the brief, then press **Copy full brief**. Paste it into Notepad. Your edit must be there.
4. Open **Questions**, change one word in the message to the client, copy it, paste it. Your change must be there.

## Test 2: nothing invented (the Assumption Firewall)
Paste:
> Need an app for my restaurant. Should be fast and cheap. Can you start next week?
- "app" should say the platform is **not stated** (no Android / iOS guess)
- "fast" and "cheap" go to **Unclear**, never Confirmed
- **Deadline** is under **Missing** ("start next week" is a start date, not a delivery date)

## Test 3: Hinglish
Paste:
> Bhai ek ecommerce website chahiye kapdon ke liye, approx 50 products, jaldi chahiye, budget thoda kam hai, UPI payment chahiye.
- "jaldi" (deadline) and "thoda kam" (budget) should be **Unclear**
- ecommerce and UPI payment should be **Confirmed**, with quotes

## Test 4: resolving items
On any Unclear or Missing line, click **"✓ Client confirmed…"**, type an answer (e.g. "₹40,000 fixed"). The item moves to Confirmed and the clarity score goes up. Do it twice for the same thing: it must not show twice.

## Test 5: the three demos
In the left list open **Sweet Crumbs Bakery**, **Dr. Mehta Clinic** and **Thread & Wick**. Click **More tools ▾** and open each tab. Nothing should be empty or broken, and each tab has a one-line "what this does".

## Test 6: guest vs account
Reload the page: your briefs are still there (saved in the browser). Sign in with an account: the demos load and briefs save on the server.

## If something fails
Write down: which test, what you pasted, what you expected, what you saw, and take a screenshot.


## Test: client replies over several rounds (v1 vs v2 vs v3)
1. Open **Sweet Crumbs Bakery** in the left list, then the **History** card under **Questions**.
2. The timeline shows **v1 → v2 → v3** with the clarity score for each and the change (+/−).
3. Click **v3**: the compare table shows only the decisions that changed, the old value struck through, the new value highlighted, and the client's own words under it. Tick **show unchanged** to see every decision.
4. Signed in: in the **Client** tab, after the client answers, press **Send as round 2**. The client's page shows **Round 2** with the new questions and keeps their earlier answers.
5. Press **B** for the pipeline board: **Chai Kona café** is already in **Delivered**.

## Test: AI second opinion (live)
1. Open any demo, stay on **Analyze request**, scroll to **AI second opinion** and press **Get a second opinion**.
2. Each note is marked Missed, Risk or Ambiguous, quotes the client's exact words, and suggests a question. Press **+ Add to client questions** on one; it appears in the Client questions tab.
3. Notes the server refused (quote not in the request, or a number the client never wrote) are listed under **Blocked by the firewall**.

## Test: getting paid (Razorpay test mode, no real money)
1. **Sharma Sweets** → **Client** tab → **Open as the client ↗** → step **5 · Payments**.
2. Press **Pay online** on a milestone → choose UPI → enter `success@razorpay` → pay. The milestone turns **Paid** and the freelancer gets a "Payment received" alert.
3. **Show QR** shows a UPI code any UPI app can scan, with the amount filled in.

## Test: voice note → text
1. On the client page, under any question, press **Voice note**, speak a sentence (Hindi or English), press **Stop**.
2. The words appear in the answer box (check them, then Send); the freelancer's Client tab shows the transcript next to the audio.
