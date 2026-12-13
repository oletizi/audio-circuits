Task 3 review: junction groups, the off-board rig and the equivalence check

Range: 3468d083..f7d48d9f. Read in passes: the new modules (junctions.ts, off-board.ts, rig.ts, equivalence.ts additions), the
two new test files, the block, manifest, board, designators, parts, pin21 and pin38 diffs, the changed copied tests, FORK.md and
decisions.md. One focused run: `bun test tests/circuits/h7-seed-bench-equivalence.test.ts`, 17 pass, 0 fail. The full suite was not
re-run.

Spec compliance: ✅

- Ruling 2 (jack groups carry every contact their jack uses, switched ones included): IN R carries TN on IN_TIP_L and EXP carries
  RN (junctions.ts:63, :69). The test that each fork contact on a net has a pad, and no NC contact does, reads the fork-point
  snapshot rather than a typed list (h7-seed-bench-junctions.test.ts:78-98).
- Ruling 3 (GND / NODE / VREF / BTN; pot ccw GND, wiper NODE, cw VREF; button NODE and BTN): junctions.ts:41-50 and
  off-board.ts:94-95. R_BTN stays on the board (panel.ts position()), and CONTROL_FITS is `pot: []`, `button: [r_pu<n>]`.
- Anti-goal 2: NAMED_DIFFERENCES is empty and the positive test asserts the difference list equals it, in all four snapshots.
- CR-BENCH-JUNCTION-IDS, -PIN-NAMES, -NOT-CARRIED and -OFF-BOARD-PARTS are implemented and recorded in decisions.md, each labelled
  "Controller ruling (the owner may override)" and each with its cost.
- CR-BENCH-FORK-SNAPSHOT: the fixtures are not touched in the diff. The rig is compared to them.
- Supersede means delete: both forked .kicad_mod files are gone. The parts specs lose their footprints and their THT_PARTS rows.
  FOOTSWITCH_HEADER, FOOTSWITCH_WIRE_PADS, MIDI_JACK_PIN_NUMBERS, HUNG_BOARDS and the bypass `tsJack` are deleted. A test holds
  that no file in the library, model part or spec names PTV09A-6 or PJ-057AH as a footprint.
- Isolation: no added line under circuits/h7-seed-bench or tests/circuits/h7-seed-bench* names `h7-seed-prototype` outside a
  comment. The one hit is panel.ts's header comment. Nothing under the four prototype directories is in the diff.
- TypeScript: no `any`, no `as Type`, no `@ts-ignore` in added lines (only `as const`). Imports are relative `.ts`. The largest
  touched file is 392 lines.

Departures from the brief, each acceptable:
- The 64-combination population sweep stays in h7-seed-bench.test.ts on the new ids rather than being repeated in the junctions test.
  The junctions test header says where it is.
- CR-BENCH-JUNCTION-SYMBOLS (see below).
- The pin-21 and pin-38 checks moved onto the rig (see below).

Quality: approved with one Important finding

The central question: can the equivalence check fail on the defects it claims to catch?

Yes, for every listed control, and the mechanism is sound:

- rig.ts:47-52 rebuilds every pin of an off-board part. A pin named in `wiring` takes its junction pad's net from the board; any
  other pin is NC. The nets the part was built with (the fork's block-local ones) are discarded. So the rig is not built from the
  fork's own nets: a junction pad's net reaches the comparison only through the wired part, which is not exempt. Contacts and
  taper come from the bench's copied builders and are compared against the frozen snapshot.
- Button on the GND pad (test :93): reported as panel_sw_btn1 pin 2, fork panel_POS1_BTN, bench GND.
- Pot ccw and cw swapped (:99): reported on pin ccw with both nets.
- TN or RN dropped (:106): the pad and the wire are both removed, the contact falls to NC, and the finding is reported against
  the fork's net. A pad dropped while the wiring still names it refuses in the rig (rig.ts:43-44). That is a loud failure, not a pass.
- A contact moved or removed while every pin and net is kept (:128, :133), and a taper changed (:138): partDifferences compares
  the normalised contacts and the taper (equivalence.ts:246-247).
- R_PU fitted beside a pot (:147): reported as panel_r_pu1, fork absent. This is exercised through a mutated manifest. The real
  manifest would be caught by the positive test in the same way.
- Wrong junction net (:154): reported through bypass_j_in_l pin T.
- Exemptions: a bench-only id must be in the rig, a connector and absent from the fork. A not-carried id must be in the fork, a
  connector and absent from the rig, and every net it holds must be held by a carried fork part (equivalence.ts:220-239). Both
  refusals are tested (:159, :165). A connector cannot join two nets in this model, so a bench-only connector cannot hide a
  connectivity change. Selector joins happen in fittedNetwork, which renames nets on every part, so they surface as well.

Pin 21 and pin 38: the change is justified, and neither check is weakened for the inputs it is run on.
- pin21: run on the all-pots rig, the six pot tops are still counted (the roles list is asserted, including six zero-amp
  "junction pad" rows). The bare board now refuses through requireWiredPart, with a negative control (pin21 test :71).
- pin38: run on the all-buttons rig over the unfitted board, every button and footswitch pull-up is traced, as the fork's composed
  board did. The bare blocks refuse, with a negative control (panel-io test :171). The ALL_POTS per-configuration check in
  h7-seed-bench.test.ts now runs on the pot rig and is equivalent to the fork's.
- One residual softening is noted under Minor 1.

CR-BENCH-JUNCTION-SYMBOLS: sound. PIN_NUMBERS numbers each junction pin as its name (board.ts:48-56, refusing a clash with the
pedal's map), so a stock Conn_01x0N, numbered 1..N, could not be drawn against the footprint. Generating the symbol from the
installed generic one, with exact-count replacements that refuse on drift (junction-symbols.ts:41-47), and comparing the
committed file byte for byte, follows the repository's "copied from disk, never typed" rule. The KICAD_SYMBOLS-or-install root
copies tests/kicad/symbol-library-disk.ts:43. The open item (draw-intent reads one PROJECT_SYMBOL_LIBRARY) is recorded for Task 5.

Findings

Important 1. Nothing pins the off-board wiring tables or the jack junctions' pad nets, so a pad swap and a matching wiring swap
pass every check while the silkscreen is wrong.
- Where: off-board.ts:56, :74-78, :94-95, :104, :121-123, and junctions.ts:61-71. The tests are h7-seed-bench-junctions.test.ts:78-98
  and h7-seed-bench-equivalence.test.ts.
- What: the equivalence check compares the rig's nets, and the rig's nets are each pad's net seen through `wiring`. If a junction's
  two pads have their nets exchanged and the item's wiring is exchanged to match, the rig equals the fork. One example is IN L
  `{ T: GND, S: IN_TIP_L }` with wiring `{ T: "S", S: "T" }`. Another is POS1 with GND and VREF exchanged and the pot wired
  ccw to "VREF" and cw to "GND". The label printed beside each pad then says the opposite of its net. A person wires by the label
  (jack T to pad T, pot ccw to pad GND), so the built rig is not the modelled rig.
- What the tests miss: the junctions test checks only that the wiring's keys are the fork's netted pins and that its values cover
  the pads. panel-io pins a few pads (POS VREF on VREF_A, POS NODE, FSW GND, MIDI OUT S), but none of the audio, EXP or MIDI-IN
  T/R pads, and not the 9V pads.
- Why it matters: spec ruling 3's table is a criterion, so it belongs in a test as a transcribed literal, not only in the
  producer's data.
- Fix: in h7-seed-bench-junctions.test.ts, assert each OFF_BOARD item's wiring against a literal table:
  - controls: `pot { ccw: GND, wiper: NODE, cw: VREF }` and `button { 1: NODE, 2: BTN }`, from spec ruling 3;
  - every jack: the identity (`T→T`, `S→S`, `TN→TN`, `R→R`, `RN→RN`);
  - DC: `{ 1: GND, 2: +9V }`;
  - footswitch: `{ 1: SW, 2: GND }`.

  Once the wiring is pinned, a pad-net swap alone is caught by the equivalence test.

Minor 1. requireWiredPart accepts any fit's part, so pin21Budget no longer refuses a rig that is not the worst case.
- Where: off-board.ts:147-157, used by pin21.ts:164.
- What: `pin21Budget(benchRig(BUTTON))` passes with no pot tops and a smaller sum. Before, any composed board carried all six
  pots, so it was the worst case. The only caller (the pin21 test) uses the pot rig and asserts six "pot top" rows, so nothing is
  wrong today.
- Fix: let pin21 demand the pot fit at every position junction (a `requireWiredPart(network, id, check, fit)` form), or state in
  pin21's header that the worst case is the caller's job and keep the role-count assertion as the guard.

Minor 2. The exemption refusals are asymmetric: a bench-only connector holding a net that no other rig part holds is not refused.
- Where: equivalence.ts:221-226.
- What: a junction pad on a misspelt or fabricated net with nothing wired to it passes benchDifferences. The structural "every pad
  is used" assertion (junctions test :96) covers the real OFF_BOARD, so this is defence in depth only.
- Fix: mirror the not-carried rule. Refuse a bench-only id whose pad net no non-exempt rig part holds.

Minor 3. NamedDifference can name only a pin difference.
- Where: equivalence.ts:191-199 and equivalence test :41.
- What: the test formats each entry as `pin <pin>`, while benchDifferences also emits `part`, `contacts`, `taper`, `ohms`, `kind`
  and `value` lines. A meant change of those kinds cannot be named without changing the type, so anti-goal 2's escape valve is
  narrower than the check.
- Fix: replace `pin` with a `what` field matching differenceLine's second argument.

Minor 4. Ids and nets are restated in a second place instead of read from the source.
- onPage (off-board.ts:46) rebuilds include()'s prefixing by hand. lib/model/include.ts exports prefixedName.
- junctions.ts:61-71 types the jack net names ("VIN_JACK", "IN_TIP_L", "EXP_RN"...) as literals, although its header says the
  nets are "named from the same constants the fork's parts used".
- chosenFit's `/^panel_jn_pos([1-6])$/` (rig.ts:27) and off-board.ts:131's `[1..6]` hard-code the position count, which
  junctions.ts takes from CONTROL_POSITION.positions.

Any drift fails the rig test loudly, so the cost is maintenance only. Fix: use prefixedName, export the net names from the blocks
or say in the header that they are literals, and derive the position range from CONTROL_POSITION.

Minor 5. The recorded RED is module-not-found only.
- Where: task-3-report.md.
- What: no negative control was shown to fail against a check that lacks its rule. By reading equivalence.ts, each control's
  assertion depends on the line its rule emits, so this is a record gap, not a test gap.

Minor 6. The tests that used to tie the snapshots to the forked model are gone.
- Where: h7-seed-bench-fork-point.test.ts.
- What: the test holding the snapshots equal to the bench's own network is removed, so nothing now re-derives the snapshots from
  anything. They are frozen JSON whose provenance is commit history and FORK.md.
- Why it is acceptable: the prototype may not be read, so this is inherent. The designators half moved to the junctions test,
  and FORK.md says so.

⚠️ Cannot verify from diff

- Whether `make check` and the drafted round-trip test still pass with junction connectors whose symbols are in
  h7_seed_bench.kicad_sym, which no sym-lib-table or draw-intent export names yet. The report says `make check` shows only the
  three known .vrt failures. Drawing is Task 5's.
- The report's full-suite figure (16 failures, all in prototype tests and named as pre-existing) was not re-run.
- `kicad-cli sym export svg` loading all eight generated symbols is the implementer's claim. No test runs it.
