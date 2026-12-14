# Security

How BriefReady protects accounts, client links and keys, and how to report a problem.

## Reporting a problem

Please email **aarusjain07@gmail.com** (or **aadityambk@gmail.com**) with "BriefReady security" in the subject. Include what you found, how to reproduce it and what it affects. Please do not open a public GitHub issue for a security problem. We aim to reply within 3 days, and we credit the reporter in the fix unless you ask us not to.

## What is protected, and how

| Area | How |
|---|---|
| **Passwords** | Hashed with PBKDF2-SHA256, 210,000 iterations and a random salt per account. Compared in constant time. Weak passwords are refused at sign-up and on reset. |
| **Sessions** | Only a SHA-256 hash of each session token is stored on the server. |
| **Password reset** | A 6-digit code that expires in 10 minutes, works once and locks after 5 wrong tries. The answer is the same whether or not the email has an account. |
| **Client signing code** | Sent by email (or SMS when set up). Stored only as a hash, expires in 10 minutes, works once, locks after 5 wrong tries. Without email or SMS the code is shown on screen and clearly labelled as a demo code. |
| **Client links** | A random token per link; the client needs no account. Deleting a brief closes its link. Each link only shows what the freelancer chose to share (the price and the "Not included" list are opt-in). Private notes, risk scores, red flags and effort estimates never reach the client page. |
| **Signatures** | A SHA-256 fingerprint of exactly what was agreed. If the brief changes, the signature is marked outdated on both sides. The change log is hash-chained, so an edited entry breaks the chain. |
| **Payments** | Razorpay orders are created on the server; a payment counts as paid only after the signature check **and** a look-up of the payment at Razorpay. The key secret never reaches the browser. |
| **Abuse limits** | Every sign-in, reset, code, AI, client-answer, change-request, message, upload and payment route is rate-limited per IP and per link. The same change request or message sent twice is ignored. Request bodies are capped. |
| **AI calls** | Phone numbers and email addresses are masked before any text goes to an AI provider. AI output can only enter a brief if its quote is word for word in the client's text (and, for AI notes, every number too). |
| **Keys and secrets** | Only in environment variables (Vercel settings, or a local `.env` that is git-ignored). None are in the repository. `/status.html` checks each key and never shows it. |
| **Browser** | Pages send `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`. All user text is inserted as text, never as HTML, so a pasted `<script>` shows as plain text. |
| **Your data** | Guests keep everything in their own browser. Accounts can export all their data or delete the account from Account settings. Client files (photos, PDFs, voice notes) are kept 30 days and opened only through the private link. |

## Checked automatically

Every push runs [GitHub Actions](.github/workflows/ci.yml) on Node 20 and 22: the syntax of every file, the 148-message accuracy floor, and the 44 automated checks, which include wrong, reused and missing signing codes, rate limits, two-tab conflicts and signatures going outdated after an edit.

## Known limits

- SMS codes and Google / Microsoft / GitHub sign-in need provider keys that are not set on the live site, so those options are hidden or labelled as demo.
- There is no Content-Security-Policy header yet.
- Razorpay runs in test mode on the live site.
