# NID Correction Live-Site Mapping Checklist (`services.nidw.gov.bd`)

> **Privacy & Safety Rules**
> - **NEVER** use *Save Blank Snapshot* on any logged-in NID page — logged-in pages contain personal text. The extension enforces a redaction guard that refuses to save any snapshot containing a 10, 13, or 17-digit number.
> - **NEVER** commit anything captured from a logged-in page (HTML, screenshots, or JSON with personal values).
> - Use **ONLY** the **Field Inspector** (`Inspect Fields`) in Developer Mode, which records only structural metadata (`tag`, `type`, `id`, `name`, `label`, `selector`, `required`, `options`, `stepHeading`) and **no field values**.
> - Keep `nid-correction` as `automation: 'assist'` until every live selector in `extension/src/maps/nid-correction.json` is verified; any unverified selector stays `TODO_SELECTOR` and falls back to Assist mode (highlight + value + copy button).

## Prerequisites
1. Build and load `extension/dist` as an unpacked extension in `chrome://extensions` (Developer mode ON).
2. Open the Dishari Autofill sidepanel and enable **Developer Mode** (click the version/dev toggle).
3. Keep `nid-correction` in `assist` mode (`server/src/seed.ts` & `web/src/lib/default-services.ts`) during mapping.

## Step-by-Step Walkthrough

### 1. Login, OTP & NID Wallet Face Verification
- Open `https://services.nidw.gov.bd` in a normal tab.
- Log in manually with your own NID, date of birth, password, OTP, and NID Wallet face verification.
- Confirm the extension **never** fills, reads, or stores anything on these screens.
- *(Optional)* Note the URL pattern of the login page (e.g., `/nid-pub/` or `/login`) and any unique container IDs on the login/OTP/face-verification views.

### 2. Logged-in Dashboard
- Once logged in, on the dashboard page click **Field Inspector** in the sidepanel.
- Record the exact selector/visible text of the link or button that opens the NID correction / profile edit form (e.g., `তথ্য সংশোধন` / `Edit`).

### 3. Correction Form — Checkbox Groups & Fields
- Open the correction form.
- Run **Field Inspector** once with all checkboxes **unticked** to capture the checkbox `id`/`name`/`label` for each correction item:
  - নাম (বাংলা / ইংরেজি)
  - পিতার নাম
  - মাতার নাম
  - জন্ম তারিখ
  - রক্তের গ্রুপ
  - ঠিকানা
  - *(Any additional items offered by the live form)*
- Tick each checkbox one by one (do **not** type personal values) and run **Field Inspector** to capture the revealed input `id`/`name`/`type`/`required`/`options`.
- Capture the **Next** button selector.

### 4. Supporting Documents Upload Step
- Advance to the document upload step.
- Run **Field Inspector** to capture the file input selector(s) and any document-type `<select>` options, plus the **Next** button selector.

### 5. Fee / Payment & Final Review Step
- Advance to the fee/payment step.
- Run **Field Inspector** to capture the payment container/button selector so the runner pauses at `waiting_payment`.
- Advance (or inspect) the final review/submit button selector so the runner stops at `needs_review` and **never** clicks submit.

## Next Step
Paste the sanitized **Field Inspector** JSON output for each step in chat. Once we update `liveSelector` / `liveEnableSelector` in `extension/src/maps/nid-correction.json` and verify a dry-run, we will switch `nid-correction` to `automation: 'full'`.
