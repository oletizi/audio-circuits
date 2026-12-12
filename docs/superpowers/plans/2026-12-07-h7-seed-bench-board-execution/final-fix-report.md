Final-review fix wave: report (h7 Seed bench board plan)
=======================================================

Fixer for `final-review.md` (d4009d15..52b47901), under `final-fix-brief.md`. No subagents dispatched. CLAUDE.md and
CONSTITUTION.md read at HEAD; neither changed on the branch (`git diff --stat d4009d15 HEAD` on both is empty).

Commits: see the end.

## Items

### 1. I-1, the engine patches' reach (documentation only)

- `krt.pin`: a new header paragraph above the `patch` comments. It names the three boards every Makefile including
  `make/pcb.mk` gives today (`drafted/h7-seed-bench/h7-seed-bench`, `drafted/h7-seed-prototype/h7-seed-prototype`,
  `circuits/pt2399-core`), says any later board is reached too, that no patch is conditional on the board, that every
  board passes `--fab-overrides`, that the box effect is not measured (R33a, CR-BENCH-ENGINE-BOX-COMPARISON), and that
  this departs from the plan's "only tools/pcb/ is shared" rule (CR-BENCH-ENGINE-REACH).
  Evidence: `grep -rl pcb.mk` over Makefiles found exactly those three board Makefiles plus the root Makefile;
  `tools/pcb/run-layout.ts:202` appends `--fab-overrides config.fabFloor` on every route pass (also the closing pass,
  `run-closing.ts`), and `board-config.ts` lists `fabFloor` in `REQUIRED_KEYS`. All three boards' `route-fab-floor.txt`
  have `track_width = 0.25`, so the strap patch moves each from 0.2 to 0.25 mm straps. `acquire.ts` skips `#` lines when
  reading `krt.pin` (its line 98), and no patch line changed, so the build identity is unchanged.
- `decisions.md` CR-BENCH-ENGINE-STRAPS: "so a board with no --fab-overrides routes exactly as before" is shown struck,
  with what is true (every board passes it; the three boards named; 0.25 mm straps where there were 0.2).
- `decisions.md` new entry CR-BENCH-ENGINE-REACH (after CR-BENCH-ENGINE-BOX-COMPARISON): records the departure as a
  departure, quotes the plan's Global Constraint, lists the ten patches and the boards reached, says the box effect is
  MEASURED-ABSENT (R33a) and pt2399-core unmeasured, that the owner has not been asked, that he is to be told in the
  message that offers the branch, and its cost. No owner words invented.

### 2. Deferred fix-now items

- `decisions.md` CR-BENCH-OUTLINE-SEARCH (was 432-437): "52 candidates", "(148.3 mm ...)" and "so 150 mm" shown struck,
  with the current figures (first fit 161.2, search start 165, 49 candidates) and a pointer to CR-BENCH-COMPACT /
  CR-BENCH-COMPACT, RESULT, and the note that the figure is recomputed every launch.
- `decisions.md` CR-BENCH-CRITERIA-FRACTIONS (was 488): a [SUPERSEDED] note after the 148.3 / provisional 150 x 108
  sentences: first fit 161.2 binding controls_north's north-edge wire-pad run; OUTLINE_SIZE 165 x 108, not provisional.
  Values read from code: `outline-size.ts` `OUTLINE_SIZE.width` is 165; `measure-first-fit.ts` and the zone-fit test
  both print first fit 161.2.
- `tests/circuits/h7-seed-bench-drc-rules.test.ts` comment: the "150 to 140 ... C16's reference 1.83 from MH3" cause is
  now stated as history at 140 mm, and the present-tense claim is replaced by a measurement: KiCad DRC (10.0.5) on an
  unmoved scratch copy of the committed `h7-seed-bench.kicad_pcb` reports no washer-rule finding on any part (it reports
  438 unconnected items and 2 silk_edge_clearance warnings, the parked board). So the J27 scope is kept because J27 is
  what the test moves.
- `tests/circuits/h7-seed-bench-geometry.test.ts`: the header bullet now says the outline is the size search's answer,
  size-search.json is committed, and the provisional branch is only for a future re-run with no file. The test title
  is now "OUTLINE_SIZE is provisional at the search's first step only while no size-search.json exists, and not
  provisional once one does (R37h, G345)". Assertions unchanged. No other file quoted the old title.
- `drafted/h7-seed-bench/h7-seed-bench/repair/tools/pwr-flag-homes.ts:7`: "Keys are the PROTOTYPE's net names" is now
  "Keys are the BENCH's root net names ... the fork kept the prototype's spellings, but nothing here reads the
  prototype". Comment only; the file has no import from the prototype. Replay result: see item 6.

### 3. m-1, zone-fit refusals

`circuits/h7-seed-bench/layout/zone-fit.ts`:
- new `oneRing(b, use)` refuses no ring, several rings, or a ring of fewer than three points, by part name, naming what
  was to be read from it. `bodyGrown` now uses it too (previously it refused count != 1 only).
- `alongEdge` (was :116) uses `oneRing`; exported for its test. Its `turned[0] ?? 0` became a destructured pair.
- the width floor's anchor credit (was the inner `outside`, :202) is now exported `anchorOutside`, using `oneRing`.
- `zoneFindings`' blocks read (was :247) is now exported `resolvedZones(resolved, w)`, which refuses a result with no
  `blocks` array by name instead of reading it as no zones. A resolver throw is still returned as a finding at that
  depth, as before (that is a fit judgement, not a missing input).
- File is 326 lines.
Tests added in `tests/circuits/h7-seed-bench-zone-fit.test.ts`, one per refusal, each with a positive case:
alongEdge on `[[]]` and `[]`; anchorOutside on `[[]]` (plus 0 and 2 mm2 on a fixture box); resolvedZones on `{}` and
`{blocks: "seed"}`. First run of the anchor test failed on my own fixture's arithmetic (I had the room's sign wrong);
fixed the fixture, not the code. 12 pass, 0 fail.
firstFitDepth on the committed criteria: 161.2 mm, binding controls_north (44.84 needed, 44.82 available), from both the
zone-fit test and `bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/measure-first-fit.ts` (first 5 mm step 165).

### 4. m-3, the box notes the bench notes rely on

`docs/h7-seed-bench/bring-up.md` intro is prose, not a generated region (the generator `circuits/h7-seed-bench/bring-up.ts`
rewrites only the marked regions), so the prose was edited. It now names commit `f1ee5f6c` (last change to
`docs/h7-seed-prototype/bring-up.md`), blob `c475e865` (`git rev-parse HEAD:` and `62f46517:` both give it), the
`git diff f1ee5f6c -- docs/h7-seed-prototype/bring-up.md` command to see a divergence, and `git show` for the pinned
version. No test was added: a bench test reading `docs/h7-seed-prototype/` is forbidden by the plan's Global
Constraints. The box notes were not edited.

### 5. m-4, recorded only

`decisions.md` new entry CR-BENCH-USB-PANEL-WORDING (after CR-BENCH-USB-RECEPTACLE): the inherited "unplug the panel USB
cable" wording is on the io page (`io.kicad_sch`, from `circuits/h7-seed-bench/blocks/io.ts`'s note) and in bring-up.md's
generated usb-rule region, assumes a panel the bench has not got, and changing page text needs a new page verdict from
the owner. Page text and the usb-rule region are unchanged.

### 6. m-5, dead citation

`repair/tools/cross-page-drivers.ts:40`: `power.ts:77` -> `power.ts:78` (`u_va`'s `part(...)` line, read at HEAD).
Both this file and `pwr-flag-homes.ts` feed the page replay (root step: `root-flags.ts` reads the flag homes; the
`source` string is not emitted into any op-list). Replay: `bash drafted/h7-seed-bench/h7-seed-bench/repair/replay.sh <new scratch dir>` with both edits in the tree
ended "replay.sh: every sha256 reached": every block sheet byte-identical to the committed one, root
`96bed0c8...`-chain and both `.kicad_pro` stages (`b114d7ad...`, `63d5fe4a...`) reached.

### 7. m-6

`proposed-compact/measure-first-fit.ts:14`: now says zone-fit held every junction at a fixed 270 (`JUNCTION_ROTATION`)
until e121d403 removed that constant, and that the text-angle tool change (6a2454b6) did not touch zone-fit.ts. (The old
line credited the text-angle change; `git log` shows 6a2454b6 before e121d403 and no zone-fit change in 6a2454b6.)
`render-intent.ts` left as is.

### 8. m-7

`bring-up.md` section 8, prose after the generated size region: J19 and Q1/Q3/Q4/Q5 keep KiCad's standard footprints
with 0.15 mm hole rings, below PCBWay's published 0.254 mm (`docs/standards/pcbway-fab-rules.md`), the owner's G339;
expect the board maker's review to raise them. Fab package not regenerated.

### 9. m-8

Measured: KiCad 10.0.5 `kicad-cli pcb drc --severity-all` on a scratch copy of `runs/17/final/h7-seed-bench.kicad_pcb`
(sha256 3942d13a..., the LAYOUT-APPROVAL.md kicad-pcb row), with the committed .kicad_pro, .kicad_dru and fp-lib-table:
no errors, no unconnected items; warnings 199 silk_overlap, 39 silk_over_copper, 6 silk_edge_clearance, 1
track_dangling. 199 is KiCad's per-type cap (`tools/pcb/run-checks.ts` KICAD_PER_TYPE_CAP). bring-up.md section 8 now
has those three silkscreen counts in a table, says 199 is the most KiCad reports so there may be more, that they are
counts and nothing more, and that a board maker trims silkscreen printed over a pad. The reviewer also saw 20
lib_footprint_issues; my run reported none (not silkscreen, not stated in the notes). I did not chase the difference.

### 10. m-9

`tools/draught/draw-intent.ts` doc comment of `projectSymbolLibrariesFor` now names `PROJECT_SYMBOL_LIBRARIES` too, and
says each library is named in order in the draft's sym-lib-table (draw-draft.ts loops over the list).

## Left (controller rulings)

m-2, m-4's page text, m-10, and every "can stay" item: untouched.

## Verification

- Box version: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype
  boards/h7-seed-prototype docs/h7-seed-prototype` exit 0 before and after every commit (in the commit script, which also
  refuses if any h7-seed-prototype path is staged). The dirty `h7-seed-prototype.kicad_pro` was never staged.
- `bun run typecheck`: clean.
- `tests/pcb/fab-package-committed.test.ts`: 3 pass (includes `verifyLayoutApproval` on LAYOUT-APPROVAL.md returning no
  differing row).
- Full suite at 51330d95 (`bun test --timeout 60000`, nohup, one run): 5208 tests across 473 files, 5192 pass, 16 fail.
  The 16 are exactly the stated baseline: h7-seed-prototype-intent (5), -board (2), -geometry (4), -tall-parts (2),
  anchors-check "anchors survive the run", run-layout R30 "seed input locks J1 and J2", run-layout "declares every
  role". No other failure. (3 more tests than the final review's run: the three new zone-fit refusal tests.)

## Execution record

Refreshed `docs/superpowers/plans/2026-12-07-h7-seed-bench-board-execution/`: progress.md, final-review.md,
final-fix-brief.md, this report, and task-12-rereview-1.md (present in the workspace, missing from the record). README
updated (final review present; diff packages incl. final-review-source.diff not copied). No diffs or logs copied. Grep
for credentials and the user's email: no email address and no credential-bearing URL in the directory (regex for
`user@host` and `scheme://...@`); keyword hits (`secret`, `token`) are only earlier reports describing their own scans.
Some older committed briefs/reports in that directory already carry absolute `/Users/<name>/...` paths (the m-2 class);
not changed here.

## Commits

- 93f487ac record the engine patches' reach (I-1)
- edaabc2a first-fit bound refuses empty rings and a missing blocks list (m-1)
- d340a8c0 stale prose sweep and bring-up notes (deferred items, m-3, m-4, m-6..m-9)
- 51330d95 repair tools' comments (m-5, pwr-flag-homes)
- the execution-record refresh (the commit that adds this report to the record)
All pushed to origin/feature/digital-pedal-platform.

## Concerns

- The owner still has to be told about CR-BENCH-ENGINE-REACH in the message that offers the branch; that is the
  controller's to do, not recorded as done anywhere.
- The m-8 DRC run did not reproduce the reviewer's 20 lib_footprint_issues; the silkscreen counts match the reviewer's.
- `oneRing` makes `bodyGrown` refuse a ring of fewer than three points, which it accepted before; no committed body hits
  it (first fit unchanged, full suite), but it is a behaviour widening of a refusal on a shared path for the bench's size
  search.
