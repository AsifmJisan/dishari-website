# Inspecting & Mapping Live Government Forms (`bdris.gov.bd`)

Because live government portals (such as `https://bdris.gov.bd/br/application`) change their DOM structure over time, **Dishari Autofill** never guesses selectors. Any unverified live selector stays `TODO_SELECTOR` in [`extension/src/maps/birth-registration.json`](../src/maps/birth-registration.json), and the runner refuses to fill it in `live` mode (reporting `FIELD_UNMAPPED` in the side panel).

## 1. Using the Side Panel "Dump this page's form fields" Tool
1. Open the target government form step in Chrome (e.g. `https://bdris.gov.bd/br/application`).
2. Open the **Dishari Autofill** side panel.
3. Expand **Dev Tools** at the bottom and click **"Dump this page's form fields"**.
4. The tool scans all `input`, `select`, and `textarea` elements on the active tab and lists:
   - `label` (associated `<label>` text or `placeholder` / `aria-label`)
   - `name` and `id`
   - `type`
   - `selector` (recommended CSS selector, preferring `#id` then `[name="..."]`)
   - `options` (for `<select>` dropdowns, showing `value` and `text` so you can fill `valueMap`)
   - *Note: Input values are never read or displayed.*
5. Click **Copy JSON** to copy the field list.

## 2. Updating `birth-registration.json`
1. Open [`extension/src/maps/birth-registration.json`](../src/maps/birth-registration.json).
2. For each step:
   - Replace `detect.liveSelector` (`"TODO_SELECTOR"`) with the container/heading selector unique to that step.
   - Replace each field's `liveSelector` (`"TODO_SELECTOR"`) with the real selector from the dump.
   - For `<select>` and `<input type="radio">`, update `valueMap` with the live option codes.
   - Replace `next.liveSelector` (`"TODO_SELECTOR"`) with the step's Next button selector.
3. Update `checkpoints` (`captcha` and `review_submit`) `liveSelector` and `success.liveDetectSelector` + `success.trackingRegex`.

## 3. Switching `mock` → `live`
In [`extension/src/maps/birth-registration.json`](../src/maps/birth-registration.json), change **one line**:
```json
"env": "live",
```
Then rebuild the extension:
```bash
pnpm --filter extension build
```
And reload the unpacked extension at `chrome://extensions`.
