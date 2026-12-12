# Final whole-branch review: h7 Seed bench board (d4009d15..52b47901)

Reviewer: independent final reviewer (read-only). Plan `docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md`,
spec `docs/superpowers/specs/2026-12-05-h7-seed-bench-board-design.md`, decisions `docs/h7-seed-bench/decisions.md`,
owner decisions G337-G346 (G333-G336 predate the range). CLAUDE.md, CONSTITUTION.md and EVALUATING-DRAWINGS.md read at HEAD.

## What I read, and how closely

Read closely (in the source package and on disk):
- every modified shared tool: `tools/krt/acquire.ts`, `krt.pin` and the ten patch headers, `tools/pcb/{board-config,
  approval-record, box-view, height-check, height-pairs, height-rules, input-set, layout-data, layout-check-inputs,
  run-layout, run-stage, run-checks, run-checks-layout, pour-read-pads, policy-flags, render-board,
  resolve-intent-zones, resolved-intent, volume-check, footprint-poses.py, update-from-schematic.py}`,
  `tools/draught/draw-intent.ts`, `draughting/pages/{board,cross-page-drivers,root-flags}.ts`, `make/pcb.mk`;
- the new gating tools: `tools/pcb/{layout-approval, fab-export, fab-export-cli, candidate, closing-scope, orientation,
  footprint-orientations.py, kicad_nm.py}`;
- the records: `APPROVAL.md` (all amendments), `LAYOUT-APPROVAL.md`, `LAYOUT-APPROVAL-180-FALLBACK.md`, `fab/MANIFEST.txt`,
  `proposed-compact/CHANGES.md` (head), `docs/h7-seed-bench/bring-up.md` (sections 0, 6, 8), the decisions.md passages
  named in the triage, `docs/known-gaps.md` G337-G346 headings and G339 in full;
- tests: `tests/pcb/{fab-package-committed, mechanical-profile (golden part)}.test.ts`,
  `tests/circuits/h7-seed-bench-geometry.test.ts` (outline/search part), `tests/draught/root-flags-edge-slot.test.ts`,
  `tests/pcb/run-layout.test.ts` (diff), `circuits/h7-seed-bench/layout/{zone-fit,outline-size}.ts`.

Sampled (skimmed or grepped, not read line by line): the forked model under `circuits/h7-seed-bench/` (grepped for
casts, `any`, defaults and stale figures), the other ~60 `tests/circuits/h7-seed-bench*` and `tests/pcb`/`tests/krt` files,
`tools/pcb/{size-search*, outline-*, route-order, route-closing, run-closing, zone-bounds, face-check}.ts`, the repair
op-lists and Python under `drafted/h7-seed-bench/h7-seed-bench/repair/`, decisions.md beyond the cited passages, the
patch bodies themselves (headers read, hunks not).

Not read: the KiCad boards, schematics and run/size-search records as text (checked mechanically instead, below).

## Mechanical checks run (each could have failed)

- Box version untouched: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype
  boards/h7-seed-prototype docs/h7-seed-prototype` exits 0. The working tree's dirty
  `drafted/h7-seed-prototype/.../h7-seed-prototype.kicad_pro` is uncommitted and not part of the range.
- `APPROVAL.md`: `verifyApproval` binds all five criteria files on disk (intent f3433b6a, rules ed449abe, policy
  16e8d0c8, fab floor fa92d3eb, kicad_dru 39ef9a32).
- `LAYOUT-APPROVAL.md`: `verifyLayoutApproval` reports no differing row.
- `LAYOUT-APPROVAL-180-FALLBACK.md`: five rows differ (intent, rules, anchors, keepouts, volumes), exactly the five its own
  closing paragraph says will differ, with the commit (1b50009c) where they verify.
- `fab/MANIFEST.txt`: all ten listed sha256s equal the zip entries' bytes; the zip's MANIFEST is byte-identical to the
  committed one; the manifest's board sha256 (3942d13a) is `runs/17/final/h7-seed-bench.kicad_pcb`'s.
- KiCad DRC on a scratch copy of the approved board, with and without `--refill-zones`: identical results both ways, 0
  errors, 0 unconnected, 0 parity; warnings only (199 silk_overlap at KiCad's per-type cap, 39 silk_over_copper, 20
  lib_footprint_issues, 6 silk_edge_clearance, 1 track_dangling). So the stored zone fills that the Gerbers plot agree with
  what DRC checked (closes deferred Task 11 m-4 by measurement).
- Shared root-flag change: `bun draughting/pages/root-flags.ts` regenerated for h7-module, h7-pedal, h7-carrier,
  h7-seed-prototype and h7-seed-bench; each is byte-identical to its committed `repair/root/02-pwr-flags.json`.
- Every bench page's sha256 appears in `RECORD.md` and in `docs/schematic/verdicts.md`.
- Mounting-hole washer band (deferred Task 8): on the approved board the nearest courtyard to any hole centre is 3.743 mm
  (R120 at MH3), outside G312's 3.5 mm envelope, so the stock footprint's 0.05 mm band is not used on this board.
- `bun run typecheck`: clean.
- Added TypeScript lines: no `as` casts (other than `as const`), no `any`, no `@ts-ignore`/`@ts-expect-error`, no
  extensionless relative import; no changed `.ts`/`.py` file over 500 lines (largest 497, a test).
- `tests/pcb/run-layout.test.ts` at the base d4009d15 (scratch worktree): "declares every role" and R30 "seed input locks J1
  and J2" already fail there, so those two baseline failures predate this branch.
- Full suite: see the end of this section.

Full suite at 52b47901 (`bun test --timeout 60000`, nohup, one run): 5205 tests across 473 files, 5189 pass, 16 fail.
The 16 are exactly the stated baseline: h7-seed-prototype-intent (5), -board (2), -geometry (4), -tall-parts (2),
anchors-check "anchors survive the run", run-layout R30 "seed input locks J1 and J2", run-layout "declares every
role". No bench test failed, and no new failure appeared.

## Strengths

- The approval chain is real and binds bytes. Criteria approval (`APPROVAL.md`), layout verdict (`LAYOUT-APPROVAL.md`)
  and fab package (`MANIFEST.txt`) each verify on disk today, and `tests/pcb/fab-package-committed.test.ts` re-checks all
  three every run. `exportFab` exports only the board the verdict binds, refuses before writing anything if a row moved,
  if the approved run's verdict is not `pass`, or if any profile check fails or refuses.
- The enclosure-free profile is done the way the spec asked: the profile is told by the layout data's shape (both or
  neither refuses), no oversized box is invented, every judgement not made is named in the check detail
  (`notJudged`), and the box profile is held by a golden built from the tooling as it was before the change
  (`tests/pcb/box-profile-golden.ts`, `mechanical-profile.test.ts` "the box profile's results are unchanged").
- Engine patches are pinned with integrity: `buildIdentity` stamps the commit plus every patch's sha256, a patch that no
  longer applies refuses, a patch that would overwrite an upstream file refuses, and every run records the identity it ran.
- Refusals throughout name the missing input, the file to fix and why it is not defaulted (pour net, closing scope,
  layout data, approvals, fab layers, drill files).
- The box version and its approved files are untouched, and the shared draughting change was shown not to move any
  other board's committed op-list.
- Stale-but-approved bytes were handled honestly: the promoted criteria's stale status texts and CHANGES.md:106 are
  recorded as stale in APPROVAL.md rather than silently reworded.

## Issues

### Critical

None.

### Important

**I-1. The engine patches change the layout engine of every board, which the plan's Global Constraints reserve to
`tools/pcb/` only; the departure is recorded as engine rulings, not as a departure, and its reach is understated.**
- Where: `krt.pin:9-131` (ten `patch` lines, repository root), `tools/krt/patches/*.patch`, `tools/krt/acquire.ts`;
  `docs/h7-seed-bench/decisions.md` CR-BENCH-ENGINE-* (e.g. line 576 "a board with no --fab-overrides routes exactly as
  before") and CR-BENCH-ENGINE-BOX-COMPARISON (lines ~815-830).
- What: plan Global Constraints, line 25: "Nothing serves both versions so that changing it changes both, **except
  `tools/pcb/`**". `krt.pin` is shared by every board that runs the engine: the box version
  (`drafted/h7-seed-prototype/.../pcb-board.json`), `circuits/pt2399-core` (its engine path is exercised by
  `tests/pcb/run-layout-from-placement.test.ts`), and every future board. Ten unconditional patches (placer seeding,
  edge margin, zone search, exclusive zones, decaps, via and strap floors, hands-off, reconcile) now apply to all of them.
  The box effect is MEASURED-ABSENT (R33a, both box runs died); pt2399-core is not named anywhere in the records; and the
  review of the strap patch already found the "no --fab-overrides" sentence misleading, since every board in the
  repository passes `--fab-overrides` (task-10-review-2.md m-4, deferred).
- Why it matters: when the box version resumes, its first layout runs on a different engine from the one its own
  criteria and plan were written against, and nothing at the box's side of the repository says so (its files may not be
  edited on this branch). The owner approved a plan that said only `tools/pcb/` is shared; he has not been asked about
  a shared engine change. This is the "two versions confused" anti-goal through a file outside the fork.
- Fix (small, before merge): (a) at the top of `krt.pin`, state that the patches apply to every board the repository
  routes, name the boards today (h7-seed-prototype, pt2399-core, h7-seed-bench), and point at
  CR-BENCH-ENGINE-BOX-COMPARISON for the unmeasured box effect; (b) correct decisions.md:576's blast-radius sentence;
  (c) add one decisions.md entry recording the departure from the plan's Global Constraint as a departure, with its
  cost; (d) say it to the owner in the message that offers the branch. The measurement itself can wait (see R33a below).

### Minor

**m-1. Silent empty-ring defaults in the first-fit bound.** `circuits/h7-seed-bench/layout/zone-fit.ts:116` and `:202`
take `b.courtyard[0] ?? []`; an empty ring makes `alongEdge` return `-Infinity` and `outside` return `NaN`, where
`bodyGrown` (line 105) refuses the same condition by name. `:247` likewise turns a resolver result with no `blocks`
array into no zones. These feed the size search's lower bound. Fix: refuse as `bodyGrown` does.

**m-2. Absolute home-directory paths in a committed record.** `drafted/h7-seed-bench/h7-seed-bench/LAYOUT-APPROVAL.md`
rows `model-partition`, `anchors`, `keepouts`, `volumes`, `heights`, `bench-frame`, `population` carry
`/Users/<name>/work/...`. Verification ignores the path for input roles, so nothing breaks, but the record is
machine-specific. Fix: `layoutApprovalRows` should write module roles relative to the repository root (a tooling change;
re-recording the table is a sha-neutral edit of the prose rows only if the owner agrees, so this can also stay recorded).

**m-3. The bench bring-up notes depend on the box version's notes.** `docs/h7-seed-bench/bring-up.md:12-17` sends the
builder to `docs/h7-seed-prototype/bring-up.md` for the adapter voltage, unpowered checks, first power, relays, levels
and MIDI. An edit to the box notes (which will happen when the SMD version resumes) silently changes the bench's
instructions: a document that serves both versions (spec anti-goal 1). Fix: name the commit of the box notes the
bench notes rely on, or carry the needed sections across.

**m-4. Builder text that assumes a panel.** The USB rule note on the bench's pages and in `bring-up.md:386` says
"unplug the panel USB cable"; the bench board has no panel. Inherited from the fork. Changing page text needs a new
page verdict, so record it rather than edit it now.

**m-5. Dead citation.** `drafted/h7-seed-bench/h7-seed-bench/repair/tools/cross-page-drivers.ts:40` cites
`circuits/h7-seed-bench/blocks/power.ts:77` for `u_va`; the part is at line 78 (task-5 review Minor 1, still open).

**m-6. Stale or duplicated tooling around the promoted proposal.** `drafted/h7-seed-bench/h7-seed-bench/proposed-compact/
measure-first-fit.ts:14` still says zone-fit holds every junction at 270 (`JUNCTION_ROTATION`, removed in e121d403), and
`proposed-compact/render-intent.ts` is a copy of `docs/h7-seed-bench/intent-render/intent.ts`. The JSON/PNG/CHANGES bytes
are owner-approved evidence and stay; the two scripts are not in the approval table and can be corrected or reduced to
a call of the original renderer.

**m-7. The fab package does not carry its one known fab-rule departure.** J19's and the TO-92s' 0.15 mm component rings
are below PCBWay's published 0.254 mm (G339; `docs/standards/pcbway-fab-rules.md`). Neither `fab/MANIFEST.txt` nor
`bring-up.md` section 8 mentions it, so whoever places the order meets it at PCBWay's review. Fix: one line in bring-up
section 8 (and, next time the package is regenerated, in the manifest).

**m-8. Silkscreen warnings on the approved board are not summarised anywhere a builder reads.** KiCad DRC reports 199
silk_overlap (the per-type cap, so possibly more), 39 silk_over_copper and 6 silk_edge_clearance warnings; `drc-routed`
passes them by policy (errors only). A fab house clips silk over pads. These are DRC counts, not a judgement of the
drawing; stating them beside the package lets the owner decide whether they matter.

**m-9. Stale doc comment in shared tooling.** `tools/draught/draw-intent.ts:93-96` still describes only
`PROJECT_SYMBOL_LIBRARY` (task-5 review Minor 3, still open).

**m-10. A board-specific table in the shared runner.** `tools/pcb/run-layout.ts:73` `POUR_NET_WITHOUT_POUR_SUBJECT =
{ "h7-seed-prototype": "GND" }` keeps a pour net its own comment says is wrong for the box ("/GND"). It is honest and
loud, and it exists because the box's files may not be edited here; it should be deleted when the box declares
`pourSubject`, which the comment says. Recording it only so it is on the merge list.

## Deferred-item triage

Rule applied: "fix now" when the item asserts something false in the present tense that a later reader will act on,
and the fix is small and touches no approved byte; "can stay" otherwise, with the reason.

Named by the caller:

| Item | Ruling | Reason |
| --- | --- | --- |
| R33a box comparison unmeasured (both box runs died) | can stay | The box runner refuses before seeding today (R30, a known baseline failure in box files this branch may not edit), so no measurement is possible inside the branch's constraints; the record says MEASURED-ABSENT. The pointer to it is I-1's fix, which is "fix now". |
| decisions.md 432-437 and 488 (148.3 / 150 / "THE LOWER BOUND IN FORCE") | fix now | Present-tense claim about the method's live bound that is false since G341/G343/G345 (now 161.2 and 165); this section is what `outline-size.ts` cites as the method. Mark it struck/superseded with a pointer to CR-BENCH-COMPACT RESULT. |
| drc-rules test comment "150 to 140" (`tests/circuits/h7-seed-bench-drc-rules.test.ts:41`) | fix now | It is a stated cause (C16's reference 1.83 from MH3 at 140) for why the test scopes to J27; the board is 165 now, so the cause is unverified. One comment. |
| Promoted criteria status texts "PROPOSAL, NOT APPROVED ... NOT THE FILE ANY RUN READS" | can stay | Owner-approved bytes; rewording changes the intent/rules sha256s, which invalidates `APPROVAL.md`, `LAYOUT-APPROVAL.md`'s intent and rules rows, and so the fab gate and `fab-package-committed.test.ts`. No tool reads the text (APPROVAL.md records the grep). Raise it to the owner as a question when the branch is offered: a status-only rewording with a re-bind, or leave as recorded. |
| CONSTITUTION.md has eight principles, CLAUDE.md's summary lists seven | can stay | Not this branch's: neither file changed in the range (Principle 8 landed in 733822ce, before d4009d15). A governance fix belongs in its own change. |

From the ledger (`progress.md`), grouped:

| Item | Ruling | Reason |
| --- | --- | --- |
| Task 1: canonicalNetwork drops ports and blocks; no value/MPN for diode/opamp/ic/connector; audio-out polarity test dropped; parts ruling-heading assertions weakened; snapshot.ts untested; fixtures only uniform sweeps (admitted); isolation graph text-scan, comment stripping, relative specifiers only | can stay | Coverage gaps in checks that pass on the current model; none is a false pass of a present claim. The fork-point equivalence and isolation tests run every time. |
| Task 1: symbols test header points at uncopied h7-seed-bench-connectivity.ts | can stay | A dead pointer in a test header; small, same sweep as the stale-prose items if convenient. |
| Task 2: junction name test thin; regeneration test misses stray Junction_* and cleanup on throw; Value text long (resolved by Task 3's item-name Value); beside-the-pad test partial | can stay | Byte-for-byte library comparison stands; the Value point is resolved. |
| Task 3: requireWiredPart any fit / pin21Budget non-all-pots; bench-only unique-net connector; NamedDifference pins only; re-typed ranges; RED only "module not found"; frozen fork snapshots (inherent); kicad-cli symbol test fails on any stderr | can stay | Hardening for future rigs; the current rig and fits are checked. |
| Task 4: isTestPad by footprint, no negative controls; regulator test by id regex count 4; stage outputs only board-codec config; manifest builds at load; TEST_POINT_RAILS unexported; exemptIn ignores custom manifest; I-2 reasons by length; io_u_exp A excluded from pads | can stay | The excluded expression buffer is a reading of spec ruling 9 the owner has now seen on the approved board; the rest are test-hardening. |
| Task 5 minors 1-9 (cross-page citation, pwr-flag-homes prose, draw-intent comment, sym-lib-table.sh second declaration, `need` indirection, dead 03-pwr-flags branch, hard-coded kicad-cli, Task 7 coordination, RED claim) | fix now: pwr-flag-homes.ts:7 only; can stay: the rest | `repair/tools/pwr-flag-homes.ts:7` says "Keys are the PROTOTYPE's net names", which states the very coupling the plan forbids and is false; one comment, no page byte moves. The others are m-5, m-9 or hardening (recorded above). |
| Task 6: M-1 roles keys untyped; M-3 no bench-Seed-on-bottom test; `?? "model"` labels in refusal text; run-checks / run-checks-layout mutual import | can stay | Message labels and structure; no behaviour wrong today. |
| Task 7: m-1 tail trim wording; m-3 (carried, closed by Task 8); m-5 volumes.ts G320 citation; m-6 DRC parity at KiCad cap 199; m-7 0.15 rings below PCBWay | can stay | m-6 is handled by model-parity-drc (the approved run says so); m-7 is the owner's G339 (see m-7 above for the package note). |
| Task 7: heights coverage pin; data-sheet revision freshness; SOT-23 larger outline | can stay | heightFor refuses a missing entry, so no false pass. |
| Task 8: 0.05 mm washer band; silk under washer; hole labels near edge; hole-vs-Seed guard; zone test names only | can stay | Band measured unused on the approved board (3.743 mm nearest); the .kicad_dru now carries the washer silk rule; hole labels are among the 6 silk_edge_clearance warnings (m-8). |
| Task 9: n-8 zone-fit width from OUTLINE_SIZE not the outline | can stay | Equal on the committed board; the geometry test holds OUTLINE_SIZE to the search record. |
| Task 10 re-review 2: n-1 later-step defect hidden behind failed placements; n-2 multi-process success path untested; n-3 records-write throw leaves siblings running | can stay | The search is finished and its record is checked by the geometry test. |
| Task 10 review 2 m-1..m-9 (R27 argv no positive test; fabKeepingFlags tokenisation; finalize swallowing patched-code errors; blast radius understated; R27/R28 uncited; from-placement run.json indistinguishable; textual patch tests; loadEngine trusts stamp; small items) | fix now: m-4 (as part of I-1); can stay: the rest | m-4 is I-1's understated reach. R27/R28 now resolve through the committed execution record. The rest are hardening, recorded in the committed review. |
| R31 edge patch m-2, m-3; via-floor m-2, m-3; M-2 (placer 0.25 guard); "touching included" prose overreach; routing M-b, M2-4 | can stay | Each was parked to keep patch identities stable mid-search, is recorded, and has no false claim a reader acts on. |
| R36 m-4 (real-KiCad format test); R36 n-1 (scope step argv/exit on non-zero; duplicated text) | can stay | The closing scope refuses on any KiCad version other than the pinned one, so the unmeasured format cannot pass silently. |
| Text-angle m-2 (locked part skips text step, none today), m-5 (test parser), m-7 (decisions.md:56 "courtyard covers pads and text") | can stay | m-7 is true for the pin names on the board (the long library Value is replaced by the item name on the board); the rest have no instance today. |
| Promote: stale OUTLINE_SIZE comments zone-fit.test:93,98-100, size-search.test:68; same field parsed two ways; render-intent.ts dir guard by string; geometry test source check is a substring | can stay | Comments in tests whose assertions read the live value; recorded. |
| Compact result: geometry test header line 8 and test title line 204 say "provisional"; no-record branch only early-returns | fix now: header and title; can stay: the branch | The header describes the guard on the shipped size as "provisional", which is false since 634bfa61/ae0b0198; two lines. The early-return branch is paired with the record test and is correct. |
| Task 11: m-1 refusal tests on fresh dir; m-4 DRC refilled vs plotted fills; m-5 module cache; m-6 unreachable `?? ""`, manifest hashes original, two refusals unprefixed, price-break rounding, manifest does not bind record sha256; run.json JSON.parse failure unnamed | can stay | m-4 closed by measurement (DRC identical with and without refill). The manifest hashing the original board is correct (it is the row's sha256). |
| Task 12: m-2 generator-only tables test; m-3 untested board facts in prose; m-4 hand-typed figures (10.0k, 1.00k, 165 mm); section 6 "word for word" | can stay | The generated blocks are tested; the "word for word" claim holds up to KiCad's line wrapping on the page. |

Count: 5 deferred items ruled "fix now": (1) decisions.md 432-437/488, the stale lower bound; (2) the drc-rules test
comment "150 to 140"; (3) the geometry test's header line 8 and title line 204 ("provisional"; one ledger item);
(4) `repair/tools/pwr-flag-homes.ts:7`; (5) Task 10 review-2 m-4, the understated blast radius, which is part of I-1's
fix. R33a's measurement can stay; the pointer to it is part of I-1. Everything else can stay.

## Declined to judge

- The appearance of any render, page or the approved layout (EVALUATING-DRAWINGS.md: not mine to evaluate; the owner's
  verdicts are recorded and verified by hash).
- Whether the silkscreen warnings matter to the owner (m-8 reports counts only).
- Whether the compact zones, fractions, part spacing, via size or board size are the right criteria: owner decisions
  G340-G346, not re-litigated.
- Whether 108 mm is the right Eurorack panel side (spec ruling 8, a controller ruling the owner approved with the spec).
- The engine patches' algorithmic correctness inside the Python hunks (headers read; hunks not reviewed); their
  behaviour is evidenced by their own tests and the proof runs, which I did not re-run.
- The electrical correctness of the forked circuit beyond what the equivalence tests check (outside a layout review;
  the fork-point equivalence test is the plan's instrument for it).
- Whether `io_u_exp` A should carry a test pad (spec ruling 9 reading; the owner's to contest).
- PCBWay's acceptance of 0.15 mm rings (a fab-house question G339 already records).
- The box version's 16 baseline failures, beyond confirming two of them predate the branch.

## Assessment

**Ready to merge? With fixes.**

No Critical issue. The approval, layout-verdict and fab-package records bind the files on disk, the box version is
unchanged, the shared check tooling is held by a golden and the shared draughting change moves no committed op-list.
Before the branch is offered: make I-1's records change (krt.pin and decisions.md state that the engine patches reach
every board and that the box effect is unmeasured, recorded as a departure from the plan's Global Constraint, and tell
the owner), and the stale-prose sweep ruled "fix now" above. None of these touches an approved byte. Raise the
promoted files' stale status texts to the owner as a question in the same message.

Counts: Critical 0, Important 1, Minor 10. Deferred items ruled "fix now": 5.
