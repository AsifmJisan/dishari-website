## Milestone 1 (P0-1, P0-2, safeClick, e2e)
- Done: Added `safeClick` + capture-phase submit guard + `autoNext` + `safeClick.test.ts` (grep + unit checks).
- Done: Implemented P0-1 one-click start on `/services/[slug]` (inline missing-fields only) and P0-2 auto tab-handoff (8s/25s) on `/services/[slug]/apply`.
- Next: Milestone 2 — P0-3 verification + P1 (roadmap, animated narration, shadow-DOM overlay, AI cursor & typing).
- Known issues: `e2e/embed-portal.mjs` requires Playwright installed in `extension` or global cache.
## Milestone 2 (P0-3 + P1 animated narration, overlay, AI cursor)
- Done: Added `AnimatedRunStepper.tsx` (plan roadmap, pulsing active step, SVG check-draw, typewriter narration, "আপনার কাজ" hand badges).
- Done: Added Shadow-DOM narration overlay (`overlay.ts`, non-embedded only) and green AI cursor + 18ms demo typing (`aiCursor.ts`, 25s cap, `demoSpeed` + `autoNext` toggles).
- Done: Fixed `validateStartFillPayload` to preserve `mode`/`preserveProgress` and allow `nid-correction` origins; `e2e/embed-portal.mjs` (4/4) & `web` `tsc` passed.
- Next: P2 (live BDRIS mapping) only if user says "go live".
