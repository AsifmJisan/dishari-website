# Dishari Autofill — Manual Dry-Run & Testing Guide

## 1. Automated Verification
Run unit tests, typecheck, build, and mock E2E (both normal and `?hard=1` flows):

```powershell
pnpm --filter extension build
pnpm --filter extension test
pnpm --filter extension test:e2e
```

## 2. Loading & Reloading the Unpacked Extension
1. Run `pnpm --filter extension build`.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** (or **Reload** after rebuilds), and select `extension/dist`.

## 3. Manual Live Dry-Run Checklist (`টেস্ট মোড` + `env: live`)
> **Safety:** Never click final submit (`জমা দিন`), never pay, and only use test citizen data during dry-runs.

1. **Pre-flight setup:**
   - Open the Dishari side panel, click the gear icon (`সেটিংস`), turn **ON** `টেস্ট মোড (জমা ছাড়া)` (dry-run prevents auto-clicking Next), and turn **ON** `ডেভেলপার মোড`.
   - Set `পরিবেশ (env)` to `live (bdris.gov.bd)`.
2. **Open live BDRIS:**
   - If `https://bdris.gov.bd/br/application` returns HTTP 403 directly, open `https://bdris.gov.bd/` first and click **জন্ম নিবন্ধন**.
3. **Per-step checks (Steps 1–4):**
   - **Step 1 (Office / Address):** Verify `#signup-step-1.active` is detected. Check radio buttons (`#officeBirthplace` / `#officePermanent`), optional `#bdMissionCheckbox`, and dependent geo dropdowns. Click **Next (`#brOfficeSelectionNextBtn`)** manually when in dry-run.
   - **Step 2 (Child details):** Verify Bangla/English names, DOB (assist mode activates if readonly/custom picker), gender radio, and address fields. Reload the page mid-step to confirm progress resumes from `chrome.storage.session` without refilling completed fields.
   - **Step 3 (Parents' details):** Verify father/mother names, NID/BRN, nationality, and any conditional "no NID" or "present address same as permanent" toggles.
   - **Step 4 (Documents & CAPTCHA):** Verify file upload checks `accept`/size and pauses in `NeedsYou` for CAPTCHA/OTP/payment.
   - **Review page:** Confirm the panel shows `সব ঠিক থাকলে ফর্মের ‘জমা দিন’ বোতাম আপনি নিজে চাপুন।` with **no** submit button in the panel.
4. **Capturing unmapped steps (Steps 2–4):**
   - On each step, open Developer Mode → click **এই পেজের ফর্ম ঘর দেখুন** to dump selectors/attributes (no values) and **ফাঁকা পেজ স্ন্যাপশট সেভ করুন** to save sanitized HTML into `extension/test/fixtures/live/`.

## 4. What to Copy from Diagnostics on Failure
- Open the gear icon (`সেটিংস`) → click **ডায়াগনস্টিক কপি করুন** (or expand **ফিল্ড ডায়াগনস্টিকস** in Developer Mode).
- Share ONLY the copied JSON (`fieldFrom`, `status`, `reasonCode`, `selector`, `durationMs`, `step`). It contains **no personal values** (no names, NID, BRN, or dates).
