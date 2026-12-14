# Embedded Portal Real-Site Testing Checklist (`bdris.gov.bd/br/application`)

Use this checklist to verify whether the live government portal (`https://bdris.gov.bd/br/application`) allows embedding, multi-step navigation, CAPTCHA, and session cookies across browsers when `NEXT_PUBLIC_EMBED_PORTAL=true`.

> **Safety:** Use test citizen data only. Never click final submit (`জমা দিন`) or make a live payment during testing.

## Pre-test Setup
1. Set `NEXT_PUBLIC_EMBED_PORTAL=true` in `web/.env.local` and restart `web`.
2. Build and reload the unpacked extension (`pnpm --filter extension build` → reload `extension/dist` in `chrome://extensions`).
3. Open a Birth Registration service page (`/services/birth-registration`), click **অটো-ফিল শুরু করুন**, then click **এখানেই ফর্ম খুলুন**.

## Per-Browser Checks
For each browser below, test and record **Yes / No / Notes**:
1. **Frame loads?** Does `https://bdris.gov.bd/br/application` render inside the Dishari iframe (not blocked by `X-Frame-Options` / `CSP frame-ancestors`)?
2. **Step 1 → Step 2 submit works?** After Step 1 is filled and Next is clicked, does Step 2 load inside the iframe without CSRF or 403 errors?
3. **CAPTCHA step works?** Does the CAPTCHA image/input render and accept user input inside the iframe, and does the Mode A needs-you banner appear?
4. **Session survives?** Are cookies/session preserved across steps (or does third-party cookie blocking reset the form between steps)?
5. **Mode B (extension disabled) & Handoff:** Confirm Mode B docket + `"কপি করুন"` works when the extension is disabled, and **"এই ধাপটি নতুন ট্যাবে সম্পন্ন করুন"** resumes in a new tab without refilling completed steps.

## Results Matrix

| Browser | Frame loads? | Step 1 → Step 2 submit works? | CAPTCHA step works? | Session survives? | Default recommendation (`embedded` vs `tab`) |
| --- | --- | --- | --- | --- | --- |
| Chrome (Normal) | | | | | |
| Chrome Incognito | | | | | |
| Firefox | | | | | |
| Safari / iOS | | | | | |
