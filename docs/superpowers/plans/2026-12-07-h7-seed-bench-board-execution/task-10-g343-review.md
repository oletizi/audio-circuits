Task 10, G343 carried into the h7 Seed bench board: review of 79604731..3046c2a0

Reviewer: task reviewer, read-only (nothing edited or committed in the repository). Scratch scripts and outputs are under
the session scratchpad, g343review/. No drawing is judged here.

VERDICTS
- Spec compliance: PASS. G343 is carried: exactly the 90 CODEC_PATH_IDS parts left, every remaining part's value,
  footprint and pin-to-net assignment is unchanged modulo the five recorded renames, and the rulings R37a-k are applied
  or departed from with the departure measured and recorded.
- Quality: PASS WITH MINOR FINDINGS (no critical, no important).

------------------------------------------------------------------------------------------------------------------------
1. ONLY THE CODEC PATH LEFT THE MODEL (checked, could have failed)

model-partition.json at 79604731 vs 3046c2a0 (scratch cmp_partition.py):
- 319 -> 229 parts; 0 added; 90 removed, every one with an id under the six codec-path prefixes (codec_, codec_sup_,
  sai_iso_, adc_drv_, supply_, diff_); no remaining id carries one of those prefixes.
- Removed designators are exactly C36-C71 (36, contiguous), R47-R82 (36), U8-U16 (9), Q2, D7, TP24-TP30 (7) = 90, the
  change map's list. R37d: no remaining part changed designator (ref -> id identical for all 229).
- For all 229 kept parts: id, footprint and pad/pin set identical; every pin's net identical except five one-to-one
  renames: 3V3_D -> seed_3V3_D, CODEC_IN_L/R -> audio_in_CODEC_IN_L/R, CODEC_OUT_L/R -> audio_out_CODEC_OUT_L/R. No merges,
  no splits.
tests/fixtures/h7-seed-bench.net (the root's kicad-cli export) at both commits (scratch cmp_net.py): 319 -> 229
components, value and footprint unchanged on every kept component, 821 -> 587 nodes, no node lost on a kept part, the
same five nets renamed (to KiCad's Net-(J2-Pin_18), Net-(J8-Pin_3) ... since they are now page-local), no merge or split.
R37b: J8-J11 and R15/R24/R32/R40 present, unchanged; test h7-seed-bench-g343.test.ts holds them.
R37c: CODEC_DOUT/DIN/LRCK/BCK are SOCKET_ONLY_NETS (circuits/h7-seed-bench/board.ts:102), each reaching only J2 pads
12-15; held by tests/circuits/h7-seed-bench-g343.test.ts ("SAI pins 32-35 are socket-only ports").
Equivalence: tests/circuits/h7-seed-bench-equivalence.test.ts still compares the fitted rig against the fork point's
seed-default snapshots, with only the five renames exempted (equivalence.ts refuseRenames refuses a non-one-to-one or
merging rename; a negative control shows an empty rename map reports exactly the renamed pins). Passes.

2. DEPARTURES

2a. VIN_9V kept against R37e. JUSTIFIED AND RECORDED. Reason measured (KiCad 10.0.5 parity names a flag-only net
"unconnected-(#PWR01-Pad1)" vs export Net-(D2-K); the alternatives each fail ERC). Recorded at board.ts
KEPT_UNCROSSED_PORTS (board.ts:111-128), decisions.md CR-BENCH-G343 "R37e AS APPLIED, AND THE ONE DEPARTURE", RECORD.md G343
section, with cost if wrong. Consequence verified: power.kicad_sch is not in the diff (bytes unchanged, sha 5e14eb34...,
verdict kept). The test asserts the exemption is the only one and that without it VIN_9V would be pruned.
2b. Provisional size 140 vs R37h's 135. JUSTIFIED AND RECORDED. R37h's stated principle is "follows the first fit"; 135
came from the change map's figure computed without zone overlap. I confirmed the engine rule exists and matches the
new check's side handling (.tools/krt/py_placer/placement/floorplan.py:455-475: skips only two zones whose sides are both
set and differ), and that the bench intent grades it "error" (floorplan-intent.json:116). zone-fit.ts:221-235 adds it; a
test holds centre_west/seed_side overlapping at 135 and not at 140. OUTLINE_SIZE was 140 before and after, so the
committed geometry did not move. Recorded in decisions.md R37h, APPROVAL.md G343 amendment, outline-size.ts source.
2c. draughting/pages/root-flags.ts rule-2 order. JUSTIFIED AND RECORDED; CLAIM VERIFIED. I ran `bun
draughting/pages/root-flags.ts <dir>` for h7-module, h7-pedal, h7-carrier, h7-seed-prototype and h7-seed-bench and
compared each with its committed repair/root/02-pwr-flags.json: all five byte-identical (scratch rootflags.sh). The
output stays in net-name order (root-flags.ts:181). New test tests/draught/root-flags-edge-slot.test.ts:64 passes.

3. PAGES
- RECORD.md: the four changed sheets (root, seed, audio_in, audio_out) each say "the 2026-12-08 verdict does not carry
  over; awaits the owner" with old and new sha256; power/bypass/panel/io unchanged and keep it; six pages deleted with
  their repair/ dirs; docs/schematic/verdicts.md not edited. Correct per EVALUATING-DRAWINGS.md section 5.
- Repair committed: repair/{seed,audio_in,audio_out}/ op-lists and 02-wire.py changed, repair/root/ regenerated,
  replay.sh/REPLAY.md updated to seven blocks and the new ROOT and ROOT_PRO sha256s.
- Replay: run in scratch with replay.sh unmodified except that the `make draw` step was replaced by the existing
  build/draw drafts (to avoid colliding with the full-suite run on build/draw); each draft was still checked against
  draft_sha (all seven matched). Result: exit 0, "replay.sh: every sha256 reached": every generated op-list matched its
  committed copy, all seven block sheets byte-identical (seed b11ef078..., audio_in 719ad348..., audio_out 389e7a42...,
  power/bypass/panel/io unchanged), root 96bed0c8... byte-identical, pages .kicad_pro b114d7ad..., board .kicad_pro
  63d5fe4a..., every block sheet unchanged by the root's assembly.
- tests/circuits/drafted-kicad-round-trip.test.ts: 22 pass, 0 fail.

4. CRITERIA
- APPROVAL.md table sha256s computed from the files on disk: floorplan-intent.json 4c0335bb..., placement-rules.json
  83b2e017..., placement-policy.json 16e8d0c8..., route-fab-floor.txt fa92d3eb..., h7-seed-bench.kicad_dru 39ef9a32...
  (unchanged), renders/intent.png e0085d99...: ALL MATCH.
- The amendment cites G343 verbatim, says the four changed files are NOT approved and await the owner, and lists old hashes.
- Nothing loosened beyond G343 (structural JSON diff, scratch jsondiff.py): intent: blocks codec_path and codec_pads and
  their zones removed, every other block byte-equal, decaps.max_distance_mm/search_radius_mm unchanged; exempt list loses
  exactly C48-C55, C61-C69 (17 codec caps) and C1, C2 (R37g); width.min 80.94 -> 80.48 is the re-derived parts floor (it
  is the parts' necessary minimum, not a tolerance). placement-rules.json: faces.codec_underside (a permission) removed;
  other changes text only, no figure. placement-policy.json: text only. route-fab-floor.txt: comment only.
- R37g: C1/C2 exemption dropped. R37f: derivation written out in context.outline_derivation.why_these_fractions "AFTER
  G343" with both gap figures, fractions unchanged, the 0 mm fractions offered and not applied.

5. SPEC AND FORK.md: say what G343 says. Goal 2's sentence replaced and quoted; ruling 6's second sentence struck and
quoted; goal 1 qualified with G343's own stated cost; Decisions-table row cites G343 verbatim. FORK.md records the named
difference and the SMD resume instruction (R37j), adds nothing G343 did not decide (the R37a-e items it lists are the
controller's, named as such).

6. R37k: tests fail without the fix. I ran the committed tests/pcb/run-closing.test.ts against tools/pcb/run-closing.ts
as at 79604731 (scratch copy, imports repointed): the two R37k tests FAIL, the other 8 pass; against HEAD, 10/10 pass.

7. BOX UNTOUCHED: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype
boards/h7-seed-prototype docs/h7-seed-prototype` exits 0. `git diff 79604731 3046c2a0 -- circuits/h7-platform` is empty.

8. CODE RULES: `bun run typecheck` clean. No `any`, no `as` cast (only `as const`), no @ts-ignore in added lines. Largest
changed .ts file 392 lines. Imports relative with .ts. New refusals (uncrossed-ports.ts, pin38.ts pin38NetOf,
equivalence.ts refuseRenames, run-closing.ts) name what is missing, where and why. Targeted tests run: g343,
equivalence, root-flags-edge-slot, zone-fit (40 pass), run-closing (10 pass), round-trip (22 pass).

------------------------------------------------------------------------------------------------------------------------
FINDINGS

Critical: none.
Important: none.

Minor
M1. Silent defaults in the new zone-overlap check (circuits/h7-seed-bench/layout/zone-fit.ts:228-231):
    `zones.get(a) ?? []` then `za[2] ?? 0` etc. (the same pattern as the pre-existing zone read at :238, which it copies). A resolved zone with fewer than four numbers would be read as 0 and
    could report or hide an overlap without saying so. Zones come from the resolver and always have four, so this does
    not misfire today, but it is a fallback in non-test code; refuse a zone that is not four numbers instead.
M2. Unruled net-class change: 3V3_D is taken out of POWER_NETS (circuits/h7-seed-bench/layout/net-classes.ts:14-20 and the
    committed .kicad_pro). The reason given (it now feeds only TP14, no supply current) follows the class's own rule and is
    recorded in decisions.md "OTHER CHANGES THE REMOVAL FORCED", but no R37 ruling covers it and it changes the routed width
    of Seed pin 38's net. It is a layout setting, not a circuit change; flag it to the controller rather than let it ride.
M3. R37g's outcome is pointed at a gitignored file. decisions.md CR-BENCH-G343 R37g says what the decap rule does with C1/C2
    "is reported from the proof run (task report)"; the task report is under .superpowers/ (gitignored) and itself only
    says "see the hand-back message". No committed record says whether a proof run was made or what it found. Either
    state in decisions.md that no layout run has been made yet (the change map puts it after criteria approval) or record
    the result there.
M4. Dead pointers in bench block comments: circuits/h7-seed-bench/blocks/audio-in.ts:14-19 and blocks/audio-out.ts:14-18
    still describe pin 3 as the ADC driver's / difference amplifier's net "(`codec-path.ts`)", a file this change deleted
    from the bench. If these blocks are kept byte-equal to the fork on purpose, say so in FORK.md; otherwise add a G343 note.
M5. Cosmetic: run-closing.ts R37k deviation is built as `${step.deviation}; GAINED NOTHING ...`, which begins with "; " when
    step.deviation is empty. The carried project path (`kept`) is also not checked to exist; a missing one will still fail
    loudly at engine-project-fab-standard, so this is not a silent pass.

Notes (no action)
- tools/pcb/face-check.ts keeps the "surface-mount part fitted only in another configuration may go on either face" branch,
  citing spec ruling 6 "as written before G343"; R37i keeps the fixture for it. Consistent with the ruling.
- The R37f drafting step was performed by the same implementer that repopulated the board; no layout was produced from the
  amended criteria, and they go to the owner, so the never-the-producer invariant is not breached in this range.
