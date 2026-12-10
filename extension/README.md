# Dishari Autofill (দিশারী অটো-ফিল) — Chrome Extension (MV3)

Chrome Manifest V3 extension that fills multi-step Bangladesh government forms (starting with **Birth Registration** — `birth-registration`) from the citizen's Dishari Document Locker and profile, while **Jonobondhu AI** narrates every step in Bangla in the side panel.

## Security & Human-in-the-Loop Rules
- **Human-only gates**: Never solves or bypasses CAPTCHA, OTP, fee payment, or the final submit click. Always pauses, highlights, narrates, and waits for the user.
- **Least privilege**: `host_permissions` limited strictly to `https://*.bdris.gov.bd/*`, `http://localhost:3000/*`, and `http://127.0.0.1:3000/*`. No `<all_urls>`.
- **Zero PII logging**: Never logs NID/BRN, names, or tokens. Uses only a 15-minute scoped `fillToken` stored in `chrome.storage.session`.

## Build & Load Unpacked
```bash
pnpm install
pnpm --filter extension build
```
1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top-right).
3. Click **Load unpacked** and select `extension/dist`.

## Demo Script (Mock BDRIS)
1. Start the backend (`pnpm --filter server dev`) and frontend (`pnpm --filter web dev`).
2. Visit `http://localhost:3000/services/birth-registration` and verify the **"এক্সটেনশন সংযুক্ত / Extension connected"** badge.
3. Click **"অটো-ফিল শুরু করুন"**, review the pre-flight checklist (confirm any amber AI-suggested spellings and fill any red missing fields), and click **"সরকারি পোর্টালে অটো-ফিল শুরু করুন"**.
4. The extension opens `/mock/bdris/index.html`, fills Steps 1–4 (including controlled inputs, numeric selects, date picker, and file upload), and pauses at the CAPTCHA (`7K4M9`).
5. Enter `7K4M9` and click Next. The extension pauses at the Review page (`#btnFinalSubmit`).
6. Click **"আবেদন জমা দিন"** manually — the extension captures the tracking number (`BDRIS-2026-XXXXXX`) and syncs it to your Dishari Dashboard.

## Switching to Live `bdris.gov.bd`
See [`tools/inspect-form.md`](./tools/inspect-form.md). Once live selectors are recorded, change `"env": "mock"` to `"env": "live"` in [`src/maps/birth-registration.json`](./src/maps/birth-registration.json) and rebuild.

## Tests
```bash
pnpm --filter extension test      # Unit tests (fieldFill, dates, value maps, narration, schema)
pnpm --filter extension test:e2e  # Playwright E2E with unpacked extension against mock BDRIS
```

## Known Limits
- Live `bdris.gov.bd` selectors default to `TODO_SELECTOR` until inspected on the live portal; `runner.ts` refuses to guess unmapped selectors in `live` mode.
- Bangla `speechSynthesis` (`bn-BD`) voice availability depends on the user's OS/Chrome TTS voices.
