# NID Correction — Manual Dry-Run Checklist (Stops Before Payment)

Use this checklist to verify the end-to-end flow on `/services/nid-correction` without submitting or paying.

## 1. Extension Build & Reload
1. Run `npm run build` inside `extension/`.
2. Open `chrome://extensions`, enable **Developer mode**, and click **Reload** on **Dishari Autofill** (`extension/dist`).

## 2. Website Single-Button & Mode Checks
1. Open `/services/nid-correction`.
2. Verify there is **one** primary button (**"আবেদন শুরু করুন"**) plus the secondary **"ওয়েবসাইটে যান"** link, and the old **"অটো-ফিল শুরু করুন"** button is gone.
3. Verify the subline under the button reads:
   *"আমি ফর্ম পূরণ করে দেব। লগইন, ওটিপি, ফেস ভেরিফিকেশন আর ফি আপনি নিজে করবেন।"*
4. Click the sticky-bar document chip (**"কাগজপত্র …"**) and confirm it jumps to `#documents`.

## 3. Assist Mode (Extension Disabled / Missing)
1. Temporarily disable the extension in `chrome://extensions` and reload `/services/nid-correction`.
2. Click **"আবেদন শুরু করুন"**.
3. Confirm **"এক্সটেনশন ইনস্টল করুন"** is shown along with **ধাপ ১: কী সংশোধন করতে চান?** and the **Assist Docket** with **"কপি করুন"** beside each value and **"পোর্টাল খুলুন"** (opens in a new tab, never an iframe).
4. Click **"ড্যাশবোর্ডে সংরক্ষণ করুন"**, then repeat once more; verify `/dashboard` shows **exactly one** open application record for `nid-correction`.

## 4. Real Dry-Run with Extension (Stops Before Payment)
1. Re-enable **Dishari Autofill** in `chrome://extensions`.
2. On `/services/nid-correction`, click **"আবেদন শুরু করুন"**.
3. Tick 1–2 items in **ধাপ ১: কী সংশোধন করতে চান?** (leave the others unticked), fill/confirm the new values, and start in tab mode.
4. Confirm `https://services.nidw.gov.bd` (or `/mock/nid/index.html` in mock mode) opens in a **new tab** (never embedded).
5. On **Login / Password / OTP / NID Wallet Face Verification**:
   - Confirm the sidepanel shows `waiting_login` (*"আপনার কাজ: নির্বাচন কমিশনের সাইটে লগইন করুন…"*).
   - Confirm the extension **does not** fill, read, or store any login/OTP/face-verification inputs.
6. Complete login/OTP/face verification manually.
7. Confirm the extension resumes automatically, opens the correction form, ticks **only** your selected items (leaving unticked items untouched), and uses Assist mode (highlight + copy) for any `TODO_SELECTOR` field.
8. **Stop at the Fee / Payment step** (`waiting_payment`) — do **not** pay and do **not** click the final submit button.
9. Open `/dashboard` and confirm the single `nid-correction` application stepper reflects `আপনার অপেক্ষায়` (`waiting_login` / `waiting_payment`).
