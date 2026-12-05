# Fraud Shield: Hook Breaker

A calm, high-accessibility, mobile-first web app designed to help people in India break out of Stage 02 ("The Hook") of phone and message scams — including fake digital arrests, police/CBI/customs impersonation, bank/KYC urgency, screen-sharing traps, and cloned family emergency requests.

## Key Features

- **No Login & Zero Data Storage**: Nothing typed or tapped is stored, tracked, or logged.
- **High-Accessibility Design**: Minimum 20px readable text, optional `A+` larger text toggle, 56px+ touch targets, single-column layout, full keyboard navigation, ARIA labels, and browser speech synthesis ("Read out loud") plus Web Speech API voice input (`en-IN`).
- **Server-Side AI Analysis + Reliable Local Fallback**: Uses `gemini-2.5-flash` inside `/api/check` on the server with structured JSON output and a strict 15-second timeout. If the API key is missing, times out, or fails, the built-in local rule engine provides clear safety guidance immediately.
- **Emergency Help Panel**: One-tap access to immediate 1-hour recovery steps when money or an OTP has already been shared, with direct links to `1930`, `cybercrime.gov.in`, and Chakshu (`sancharsaathi.gov.in/sfc`).
- **Learn the Tricks**: Plain-English cards explaining five common hook tactics and exactly what to do.
- **Reviewer Demo Check**: Built-in footer check that validates all three sample scam scenarios against the local rule engine.

## Environment Variables

Copy `.env.example` to `.env` for local development if needed:

- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to the browser).
- `APP_URL`: Optional hosted application URL.

## Running Locally

```bash
npm install
npm run dev
```

The preview server listens on port `3000`.

## Building for Production

```bash
npm run build
```

This creates the static Vite bundle in the `dist` folder.

## Deploy on Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket (or run `vercel` from the CLI).
2. Import the project in the Vercel dashboard:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add the **`GEMINI_API_KEY`** environment variable in **Project Settings → Environment Variables** on Vercel (for Production, Preview, and Development as needed). Never prefix it with `VITE_` — it is read only on the server inside `api/check.js`.
4. Deploy. Vercel automatically serves the Vite app from `dist` (with `vercel.json` handling SPA rewrites) and runs `api/check.js` as a serverless function with `maxDuration: 30`. If `GEMINI_API_KEY` is omitted or unreachable, the app will still show immediate guidance labeled **Checked with basic offline rules**.
