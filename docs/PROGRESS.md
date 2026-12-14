## Milestone 1 (P0-1, P0-2, safeClick, e2e)
- Done: Added `safeClick` + capture-phase submit guard + `autoNext` + `safeClick.test.ts` (grep + unit checks).
- Done: Implemented P0-1 one-click start on `/services/[slug]` (inline missing-fields only) and P0-2 auto tab-handoff (8s/25s) on `/services/[slug]/apply`.
- Next: Milestone 2 — P0-3 verification + P1 (roadmap, animated narration, shadow-DOM overlay, AI cursor & typing).
- Known issues: `e2e/embed-portal.mjs` requires Playwright installed in `extension` or global cache.
