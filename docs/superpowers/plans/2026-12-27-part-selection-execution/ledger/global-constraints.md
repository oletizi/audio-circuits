## Global Constraints

- TypeScript: no `any`, no `as` except `as const`, no `@ts-ignore`; relative imports with the `.ts` extension
  (CLAUDE.md "Imports" outranks the global `@/` rule here); files under 500 lines; no fallbacks and no defaults for
  missing data. Throw an error naming what is missing, where to add it, and why it is not defaulted.
- Nothing in `tools/` names a board, project or part (Goal 6). Board-specific data lives beside the circuit or in
  `boards/<board>/`.
- Roles (exact names): `audio-precision`, `audio-coupling`, `supply`, `control`, `precision-reference`, with the
  requirements in the spec's §2 table, copied verbatim.
- Dielectric vocabulary (exact): `C0G`, `X7R`, `X5R`, `Y5V`, `Z5U`, `film`, `electrolytic`, `bipolar-electrolytic`.
  `C0G` covers NP0. Class 2 means `X7R`, `X5R`, `Y5V`, `Z5U`.
- Qualifying status: lifecycle `active` and stocking `normally-stocked`. `nrnd` qualifies only when no `active` part
  fits the line, and BOM.md flags it. `non-stocked`, `factory-order`, `last-time-buy`, `obsolete` and `unknown` never
  qualify.
- The search guarantee as BOM.md states it, verbatim: "No single line change and no consolidation lowers this order's
  cost. This is not a claim that it is the cheapest possible order among the catalog's candidates."
- `make bom` and `make check` never touch the network and never write `bom.json`. Only `bom select` (`make select`)
  does both.
- Supplier credentials are read only by `tools/suppliers/credentials.ts`. Never print, log, commit or read the key
  files directly. A captured live response is committed only after it is redacted of every credential and token.
- The `.tools/krt` git remote URL holds a credential. Never run `git remote -v` there and never print it.
- Commits: explicit paths; no `#` inside Bash heredocs or multi-line quoted arguments (write the message with the Write
  tool and run `git commit -F`); no `sed` writes; no AI attribution lines of any kind; no git hooks; never
  `--no-verify`; push after every commit.
- Before every commit, both freeze guards must exit 0:
  `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh` and
  `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`.
  `circuits/h7-seed-bench/` and the stack's top-level `.ts` files are frozen. `circuits/h7-seed-stack/bom/` is not.
- Never add or delete the owner's untracked folder `drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/`.
- `docs/known-gaps.md` is frozen except for an owner decision, recorded with the owner's words verbatim.
- No memory files. Write reports to disk with the Write tool. Never call a drawing better, best, good, clean, readable
  or legible.
- Every test fixture's prices are invented and say so in a comment; no test touches the network (inject `FetchLike`).

- OWNER DIRECTIVE (G385): the h7 Seed stack's PCB layouts are in fabrication and may not change. Never edit any layout, footprint, schematic or fab file (circuits/h7-seed-stack/layout, footprints.pretty, drawing/, drafted/, *.kicad_pcb, *.kicad_sch). A part must fit the boards exactly as laid out; one that would need a layout change is not a candidate.
