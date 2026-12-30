Final-review fix wave: part selection

Where this fits: every task of docs/superpowers/plans/2026-12-27-part-selection.md is done. The final whole-plan review
(.superpowers/sdd/2026-12-27-part-selection/final-review.md, read it in full) found 0 Critical, 4 Important, 12 Minor.
This is the single fix wave. Fix everything below, with tests first where code changes (show each new test failing
before the code, in your report).

Controller rulings (binding):

I1. `make select` in a board that is a member of a set refuses. The refusal names the set directory and says that the
    set's select chooses for all members together. Detect membership from the set definitions the tool already reads
    (no board name in tools/).

I2. A member board's BOM.md, when its picks came from a set's select, says so ("chosen for the order in <set dir>")
    and does not print the search guarantee or a "cheaper qualifying parts" figure for the member alone; those belong
    to the set page. Record in the member's bom.json which set chose its picks, written by the set's select.

I3. The offline "cheaper qualifying parts" note must not offer a source the last live check struck. select records
    the struck sources (entry id, site, reason) in liveCheck; the offline search excludes them. A bom.json whose
    liveCheck lacks the struck record (written before this change) makes the note say plainly that the struck sources
    are not recorded and to run `make select`; it does not silently treat the list as empty. Same for the split
    figure on the set page.

I4. ESR semantics. A capacitor's datasheet ESR is a stated maximum. Rename the catalog field to make that explicit
    (`esrMaxOhms`), migrating every parts/*.json in one commit with a committed one-off script beside the execution
    record (docs/superpowers/plans/2026-12-27-part-selection-execution/migrations/), as earlier migrations did, and
    keep the evidence keys consistent. The coupling's maximum-ESR check uses `esrMaxOhms`. The minimum-ESR check
    needs a stated typical or minimum (`esrTypOhms` or `esrMinOhms`, each with evidence); with only a maximum, the
    pair is a misfit with a reason that says a maximum cannot show the minimum is met. Never derive one from another.
    Expect this to leave power C5 against U2 without a passing capacitor. Do not research or pick a replacement (no
    network). Report which lines lose their candidates and what datasheet value would settle each.

Must-fix minors:
- A unit test for safeErrorMessage with an apiKey= query parameter and a Bearer token in an error message.
- docs/superpowers/plans/2026-12-27-part-selection-execution/README.md:24: the 217.40 USD old figure was assembled by
  hand from two per-site files; say that, as comparison.md does.
- Task 13 minors: say in comparison.md and README that the old prices were checked 2026-12-25/26 and the new
  2026-12-27, so a saving includes price movement; tests for compare-orders main's argument parsing, the Covers
  count-mismatch refusal and the free-text extras matching; wrap the over-long comment.

Fix these Minors too: M1 (choose among sites that succeed; refuse only when every site fails, naming each reason),
M2 (refuse at catalog load an entry with two sources at one site, naming it), M4 (set BOM.md Covers rows carry the
requirement label), M5 (show catalog id and site separately), M7 (one sentence in the Live check section that
Mouser's "regularly stocked" is inferred from current stock), M8 (pt2399-core's refusal names the open owner
questions: point at owner-questions.md generically, by reading whether a board has open questions recorded, or name
the line reasons; no board named in tools/), M10 (do not stamp `selected` on extras nobody selected by rule), M11
(use SUPPORTED_SUPPLIERS). Also the earlier deferred must-fix items in
.superpowers/sdd/2026-12-27-part-selection/progress.md lines containing "must-fix" that the final review's triage
table marks still open.

Leave (controller rulings, not yours): M3 (record as a decided deviation in the execution README: tier 1 is device
equality per the plan), M6 and M9 and M12 (owner or re-review matters; the controller handles them), and owner
questions.

Regenerate: run `make bom` (offline) in every affected board and the set and commit the regenerated BOM.md and upload
files where they change. Expect the h7 set and power board to refuse after I4 if C5 no longer qualifies, and the I3
note to ask for `make select`; that is correct. Record each board's `make bom` result. Do not run `make select` or
anything that calls a supplier; the controller re-runs select after the re-review.

Verification: `bun test tests/bom tests/suppliers tests/cli`, `bun run typecheck`, full `bun run test` (known
failures: print-pdf, bench-isolation, controls round-trip), root `make check` (known: pt2399-core,
transistor-preamp-lab, transistor-preamp-loop, controls round-trip; revert tests/fixtures/*.net rewrites).

Rules: circuits/h7-seed-stack/layout and circuits/h7-seed-bench are read-only (G385); do not edit bomRequirements,
requirements-review.json, or any circuit, layout or footprint file. TypeScript: no any, no `as` except `as const`, no
ts-ignore, relative .ts imports, files under 500 lines, no fallbacks. Supplier credentials are read only by
tools/suppliers/credentials.ts; never read, print or commit a key. Never run `git remote -v` in .tools/krt. No network.
No subagents. No memory files. No AI attribution in commits. No `#` in Bash heredocs or multi-line quoted args (Write
the message, `git commit -F`). No sed writes. Stage explicit paths only; never add
drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/. Before every commit both freeze guards must exit
0:
- bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh
- git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'
Scratch only in /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/final-fix/.
Commit in coherent commits and push.

Report with the Write tool to .superpowers/sdd/2026-12-27-part-selection/final-fix-report.md: each item with its fix,
commit and red/green evidence; the I4 consequence per line; each board's make bom result; test and check results.
Reply in under 15 lines.
