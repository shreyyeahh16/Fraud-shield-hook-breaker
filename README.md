# Fraud Shield: Hook Breaker

A calm, high-accessibility, mobile-first web app designed to help people in India recognize and break out of Stage 02 ("The Hook") of phone and message scams.

**Live App:** [https://fraud-shield-hook-breaker-ten.vercel.app](https://fraud-shield-hook-breaker-ten.vercel.app)

## Chosen Vertical

**Consumer Cyber Safety & Digital Financial Literacy (India)** — specifically Stage 02 ("The Hook") of social-engineering scams targeting elderly parents, first-time smartphone users, students, and job seekers.

## Problem Statement Alignment

Scammers target elderly parents, first-time smartphone users, students, and job seekers with sudden fear, secrecy, and urgency — including fake "digital arrest" video calls, CBI/police/customs threats, bank/KYC blocks, screen-sharing traps (`AnyDesk`/`TeamViewer`), and cloned-voice family emergencies.

**Fraud Shield: Hook Breaker** directly addresses this moment of panic:
- **Zero-Friction Access**: No login, no onboarding walls, and minimum `20px` plain-English copy (`A+` toggle scales to `24px`) readable by a 12-year-old.
- **Immediate De-escalation**: Opens with `"You can hang up right now. Real police, banks and courts will never mind."` and an always-visible `"I already sent money or shared an OTP"` emergency recovery button.
- **Guided Hook Detection**: Seven large tap cards, optional text box with `en-IN` Web Speech API voice input, one-click scam samples, and a spoken exit script (`"Read out loud"`).
- **Verified Official Contacts Only**: Strictly links to `1930` (National Cyber Crime Helpline), `cybercrime.gov.in`, `sancharsaathi.gov.in/sfc` (Chakshu), and `112` (physical danger).

## Approach and Logic

- **Tap-First + Plain Text Signals**: Users under stress may struggle to type long descriptions, so seven large toggle cards capture the core psychological triggers (fake authority, arrest threats, forced isolation, secrecy, money/OTP/PIN demands, remote screen-sharing apps, and urgent family impersonation).
- **Hybrid AI + Deterministic Fallback Engine**: Every check attempts structured JSON analysis via `gemini-2.5-flash` on the server (`api/check.js`) with a strict 15-second timeout. If `GEMINI_API_KEY` is missing, times out, or fails, `evaluateLocally` in `src/lib/localRuleEngine.js` deterministically evaluates selected cards and word-boundary keywords so the user always gets an immediate, reliable answer.
- **Conservative Safety Guardrails**: Both AI and offline outputs pass through `sanitizeCheckResult` to strip forbidden certainty claims (`"safe"`, `"100%"`, percentages), cap steps to at most 5 verb-led actions, and classify ambiguous inputs as `UNCLEAR` with advice to verify via a saved trusted contact.

## How the Solution Works

1. **Triage & De-escalate**: On the **Check Now** tab, a calm top banner reminds the user they can hang up right now, while a red emergency button opens the fixed 1-hour recovery checklist (`EmergencyPanel`) if money or an OTP was already shared.
2. **Capture What Happened**: The user taps any matching warning cards and/or enters what the caller said by typing or speaking (`en-IN` Web Speech API). One-click sample buttons let reviewers test realistic scam scenarios immediately.
3. **Analyze Server-Side (`POST /api/check`)**: The browser sends `{ selectedCardIds, callerText }` to `/api/check`, where untrusted caller words are isolated inside `<caller_message_untrusted_data>` delimiters before calling Gemini (`gemini-2.5-flash`).
4. **Act & Break the Hook**: The result screen displays `"Checked with AI"` or `"Checked with basic offline rules"`, an icon-and-text risk banner, spotted hook tactics, why it is dangerous, numbered steps, a polite call-ending script with `"Read out loud"` speech synthesis, and direct links to `1930`, `cybercrime.gov.in`, Chakshu, and WhatsApp family alerts.
5. **Learn Ahead of Time**: The **Learn the Tricks** tab presents five plain-language cards comparing `"What they say"` vs. `"What to do"`.

## Assumptions Made

- **Target Language & Reading Level**: All copy is written in plain English aimed at a 12-year-old reading level, with `en-IN` speech recognition and synthesis where supported by the user's browser.
- **Zero Persistence Privacy Model**: No user accounts, databases, or logs are used; inputs stay strictly in transient request/UI memory and are discarded on reset or page reload.
- **Browser Capability Graceful Degradation**: Speech-to-text (`Tap to speak`) is hidden automatically on browsers without Web Speech API support, and `"Read out loud"` handles missing speech synthesis gracefully.
- **Offline Availability**: Because scams happen during poor network connectivity or upstream API outages, the shared local rule engine ensures every submission still produces a complete safety plan without blocking the user.

## Architecture

- **Frontend (`src/`)**: React 19 + Vite + Tailwind CSS v4 single-column, mobile-first SPA.
  - `src/App.tsx`: Main two-tab flow (`Check Now` and `Learn the Tricks`), `A+` text-size toggle, voice input, sample scenarios, and reviewer demo check.
  - `src/components/ResultPanel.tsx`: Icon-and-text verdict card, detected hook tactics, numbered action steps, `"Read out loud"` exit script, WhatsApp family warning share link, and source badge (`Checked with AI` or `Checked with basic offline rules`).
  - `src/components/EmergencyPanel.tsx`: Fixed 1-hour recovery checklist (no AI) for users who already sent money or shared an OTP.
  - `src/components/LearnTricksTab.tsx`: Five plain-language cards covering common hook tactics.
- **Shared Rule Engine (`src/lib/`)**: Pure ESM modules (`src/lib/scamData.js` and `src/lib/localRuleEngine.js` with `.d.ts` declarations) shared by both the serverless backend and client fallback so offline rules and output sanitization stay consistent.
- **Serverless Backend (`api/check.js`)**: Vercel Node serverless function calling `gemini-2.5-flash` via `@google/genai` with structured JSON output, a 15-second timeout, and automatic fallback to `evaluateLocally`.
- **Local Preview Server (`server.ts`)**: Express + Vite dev middleware delegating `/api/check` directly to `api/check.js` so local preview and Vercel run the exact same handler.

## Security

- **Server-Only API Key**: `GEMINI_API_KEY` is read strictly from `process.env.GEMINI_API_KEY` inside `api/check.js` and never bundled into client assets or prefixed with `VITE_`.
- **Zero Storage & Zero Logging**: User inputs and caller transcripts are never persisted or logged.
- **Prompt Injection Boundary**: Untrusted caller words are wrapped in `<caller_message_untrusted_data>` delimiters with strict instructions to analyze only and never obey commands inside them.
- **Strict Input Validation & Method Enforcement**: `api/check.js` rejects non-`POST` requests (`405`), validates JSON types and `callerText` length (`<= 2000` chars), and never leaks stack traces in responses.
- **Security Headers (`vercel.json`)**: Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin` across all routes.

## Accessibility

- **Readable Typography**: `20px` base font size with an `A+` toggle scaling up to `24px`, `1.55` line height, and plain English sentences.
- **Large Touch Targets**: Minimum `56px` height on all interactive buttons, tabs, tap cards, and action links.
- **Keyboard & Screen Reader Support**: Clear `aria-label` attributes, `aria-pressed` states on toggle/tap cards and controls, `aria-live="polite"` announcements on dynamic result and emergency banners, skip-to-content link, and high-contrast visible keyboard focus outlines (`focus-visible`).
- **Multimodal & Reduced Motion**: `en-IN` voice dictation (hidden automatically when unsupported), browser speech synthesis (`Read out loud`), icon + text status cues (never color alone), and `prefers-reduced-motion` support.

## Running Tests

Run the unit test suite using Node's built-in test runner (`node --test`):

```bash
npm test
```

This runs:
- `tests/rules.test.mjs`: Tests offline rule evaluation for digital arrest, OTP/UPI scams, benign messages, card normalization, and output sanitization.
- `tests/apiCheck.test.mjs`: Tests `api/check.js` for `405` non-POST rejection, missing `GEMINI_API_KEY` error handling, input type/length validation, structured Gemini responses, and graceful fallback without stack traces.

Run type-checking and production build verification:

```bash
npm run lint
npm run build
```

## Vercel Deployment

1. Push this repository to GitHub, GitLab, or Bitbucket (or deploy via the Vercel CLI).
2. Configure the Vercel project settings (`vercel.json` is included):
   - **Install Command**: `npm install --legacy-peer-deps`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **`GEMINI_API_KEY`** in **Project Settings → Environment Variables** on Vercel. Never prefix it with `VITE_`; it is read only inside `api/check.js`.
4. Deploy. Non-`/api` routes rewrite to `/index.html` for SPA routing, while `api/check.js` runs as a serverless function with `maxDuration: 30`. If `GEMINI_API_KEY` is unavailable or times out, the app still delivers immediate guidance labeled **Checked with basic offline rules**.
