# SDD ledger — plan: docs/superpowers/plans/2026-11-30-h7-carrier-loopback.md

Spec: docs/superpowers/specs/2026-11-10-h7-platform-models-and-schematics-design.md (Sequence step 5). Start: 04705fd2. Execution method: subagent-driven (owner, 2026-11-30).

## Pre-flight scan

| Pair / task | Produces vs consumes | Found |
| --- | --- | --- |
| T1 -> T4 | LOOPBACK_ATTENUATOR, CARRIER_CODEC_SUPPLY, CARRIER_PF_TRIP_NET, UNUSED_DAC_LEG, CARRIER_BLOCKS consumed by T4 | consistent; T1 may end with the attenuator unruled (no data sheet), T4 then omits loopback - stated in both |
| T2 -> T4 | ldo5v(input, output): Component[] consumed by codec5vBlock | consistent; CR-CARRIER-CODEC-SUPPLY output 5V_A_CODEC directly |
| T3 -> T4 | both modify carrier-board.ts; T3 BLOCKS = [carrier]; T4 appends | cut-one ports must cover every net T4 binds (GND, VIN_MOD, 3V3_D, CODEC_DOUT/DIN/LRCK/BCK) - stated in T3 |
| T3 -> T5 | round-trip carrier entry may be marked pending until T5 | allowed red-to-pending, named; see ruling 1 |
| T4 -> T5 | DESIGNATORS for every prefixed id; drawingPages | consistent |
| T1 -> T5 | CR-CARRIER-DESIGNATORS keeps pedal refs so pedal sheets can be starting points | consistent |
| T6 | independent of T1-T5; edits open-items.md only (and decisions.md for blocker-9 ruling) | shares decisions.md with T1: run sequentially, never in parallel |
| T7 | edits open-items, architecture.md:358, RECORD.md | architecture.md is a ported doc under provenance check; edit keeps its pinned link |
| T1 self | tests vs code: constants carry ruling ids that are decisions.md headings | agrees |
| T2 self | snapshot fixture taken before the change | agrees |
| T3 self | pre-move fixture pinned before editing | agrees |
| T4 self | tests reference T1 constants and pedal block fns | agrees; checkInterface BoardKind "carrier" exists (interface-check.ts:26) |
| T5 self | "copy ... by reference" for reused pages is ambiguous | ruling 2 |
| Global | "every pedal/module page keeps sha256" vs T2's pedal edit | consistent (T2 requires unchanged) |

Ruling: (1) T3's round-trip carrier entry may become a named pending test (test.todo naming Task 5) only if the flat page cannot bind to the block-composed model; it is not counted as the pre-existing failure, and T5 must restore it — why: the plan allows it explicitly — cost if wrong: one test pending across two tasks.
Ruling: (2) T5 "copy by reference" means: the pedal's committed sheet is copied byte for byte into the carrier's project, and the carrier's repair/<block>/ holds a README plus a replay step that copies from drafted/h7-platform/h7-pedal/<block>.kicad_sch and checks the sha256; no op-list is duplicated — why: replay must reach the sha without a second copy of the pedal's repair — cost if wrong: a carrier replay depends on the pedal's committed page.

## Tasks
Task 1: dispatched (BASE 04705fd2, implementer opus, agent aecaf8335338ca147)
Task 1: implementer DONE_WITH_CONCERNS (commit 5addfa7d); concern 1: codec LDO on VIN_MOD puts F1 over its 0.75 A hold at the module's brown-out peak (786 mA).
Ruling: (3) CR-CARRIER-CODEC-SUPPLY's input moves to VIN_IN, ahead of F1, so F1 carries the module alone as CR-CARRIER-VIN sized it — why: the fuse's sizing is CR-CARRIER-VIN's and its margin is the module's; a test-carrier codec branch is covered by the bench supply's current limit (architecture.md:356, "the supply, not the board, sets the limit") — cost if wrong: a codec-branch fault is limited only by the bench supply, not by F1.
Ruling: (4) designators "next free" read as next above the highest in use (implementer's reading) — why: reusing a pedal number on the carrier would name a different part than the pedal's page — cost if wrong: gaps in the carrier's numbering.
Task 1: minor (deferred): attenuator entry should name its departure from AIO-11 (series R at VINx) rather than read as compliance
Task 1: minor (deferred): test.ts:213 says "minimum VIN_MOD", input is now VIN_IN
Task 1: minor (deferred): swing+offset check omits the two gain errors (passes with them)
Task 1: minor (deferred): bound takes bias node 1.0 kOhm at nominal, not tolerance
Task 1: minor (deferred): SLAS533B recommended input max 3 Vpp not cited (met, 2.25 Vpp)
Task 1: minor (deferred): LDO dissipation from VIN_IN up to 18 V not stated for the carrier
Task 1: minor (deferred): test hard-codes 7.93 V instead of reading the contract minimum
Task 1: complete (commits 04705fd2..a5ff37d9, review clean)
Task 2: dispatched (BASE a5ff37d9, implementer sonnet, agent abf2d67b3a2224e98)
Task 2: minor (deferred): ldo5v test checks only U_LDO pins 1/5/8, not the other six parts' nets
Task 2: minor (deferred): ldo5v provenance strings name VIN_A/5V_A (kept deliberately; carrier block adds its own citation in Task 4)
Task 2: minor (deferred): snapshot fixture path is cwd-relative
Task 2: complete (commits a5ff37d9..0ab31233, review clean)
Task 3: dispatched (BASE 0ab31233, implementer opus, agent a3a17c45e63097513); dispatch adds VIN_IN to cut-one ports per ruling 3
Ruling: (5) cutOneBlock ports every contract net plus VIN_IN (about 41 root sheet pins), as the pedal's interfaceBlock does — why: checkInterface needs the contract names unprefixed on the root, and the pedal precedent already carries every contract net as a port — cost if wrong: a root sheet with ~41 pins on the carrier block.
Task 3: note: drafted/h7-platform/h7-carrier/repair/replay.sh now stops at step 1 (its start sha is the old flat draft); no gate runs it; Task 5 must replace it.
Task 3: minor (deferred): carrier replay.sh unrunnable until Task 5; note it in carrier-board.drawing.ts comment or Task 5 (carried to Task 5's dispatch)
Task 3: minor (deferred): prefix-strip test cannot tell shared from private nets (ports test covers it)
Task 3: minor (deferred): for Task 5 - ~41 sheet pins on the carrier block; every net now drawn as signal (no GND/power symbols), as on the pedal
Task 3: minor (deferred): carrier_ prefix rule written three times (rail-budget.ts, vbus-sense.ts, test)
Task 3: minor (deferred): new staged-board sha256 pin recorded only in the test
Task 3: complete (commits 0ab31233..6669ef33, review clean)
Task 4: dispatched (BASE 6669ef33, implementer opus, agent a8ac2278fa908006c); told to stop NEEDS_CONTEXT if PF_TRIP->GND binding trips drawingPagesFromNetwork's two-ports-one-parent refusal; may fix T1 minor (AIO-11 departure wording)
Task 4: implementer NEEDS_CONTEXT: binding PF_TRIP to GND trips drawingPagesFromNetwork's two-ports-one-parent refusal (tools/draught/drawing-pages.ts:56-71).
Ruling: (6) CR-CARRIER-PF-TRIP amended: PF_TRIP stays its own carrier net, held low by a 100 kOhm pull-down to GND (the pedal's R_PFTPD value and role, bypass-relay.md:186, parts.md:74) plus a test pad on PF_TRIP, both in the codec_5v block; Q_PFR is held off by default, and a bench probe can drive PF_TRIP high to assert the codec reset — why: the drawing tool's refusal exists to keep one net to one port, and a real part is the carrier's own way to hold the gate low (no tool change needed) — cost if wrong: two extra parts and designators on the carrier; a floating probe lead could assert reset.
Task 4: implementer NEEDS_CONTEXT (commits aee05a61, 9ab58ca3, f6631d4a, 79c91997): with sai_iso's U_ISO_M (2.15 mA, power.md:402) on 3V3_D, the 147 Ohm dummy puts the rail at 26.715 mA worst case, over 25 mA.
Ruling: (7) CR-CARRIER-DUMMY-LOADS applied by its own rule (smallest E96 value keeping every supported state within the limit) with U_ISO_M now on the rail: 3V3_D dummy becomes 162 Ohm (24.480 mA by the implementer's sum, to be re-derived in the test); amended within the ruling's existing lines; cut one's pinned fixture changes by that one value, with the test stating it — why: the dummy's purpose is the contract limit with everything else on the rail, and the ruling's own rule sets the value — cost if wrong: the 3V3_D load test draws ~0.5 mA below the contract limit.
Ruling: (8) the provenance check is extended to accept a data-sheet citation (document number + page) rather than exempting cut one; carrier_c_usbsw's "TI SCDS220M p. 15 section 8.3" is such a citation — why: the global constraint accepts a data-sheet page as a source — cost if wrong: a looser pattern could admit a weak citation.
Ruling: (9) the carrier draw test in tests/draught/draw-pages.test.ts also becomes a named test.todo for Task 5 (its per-block check compares every block against the flat page's netlist) — why: same cause as ruling 1, the flat page predates the blocks — cost if wrong: the carrier's draft path is untested until Task 5 restores it; Task 5 must restore both todos.
Task 4: note for Task 5: drafted/h7-platform/h7-carrier/RECORD.md:42 still says R7 147R (now 162 Ohm).
Task 4: review: spec OK, quality not approved — Important: provenance DATASHEET_PAGE pattern admits part-number + page (TL072 p. 3); fix round 1 dispatched to implementer with the interface-control exact-strings and as-const minors folded in (FIX_BASE e15e0acc)
Task 4: fix round 1/5 (3 addressed, 0 open; commits e15e0acc..2edf28c8)
Task 4: minor (deferred): see task-4-review.md Minor list (seven; the interface-control and as-const ones fixed in round 1)
Task 4: minor (deferred): DATASHEET_PAGE accepts only TI literature and DS numbers; another vendor's shape needs its own pattern and control
Task 4: complete (commits 6669ef33..2edf28c8, review clean after round 1)
Ruling: (10) Task 5 split into two dispatches: 5a = the six block pages (Steps 1-4), 5b = root, binding, the two todos restored, replay (Steps 5-6); pages are sent to the owner as 5a returns rather than one by one mid-dispatch — why: one agent over six pages plus a root is the stall risk the precedent saw; the controller cannot see commits mid-dispatch without polling — cost if wrong: the owner gets the six pages together, not as each lands.
Task 5a: dispatched (BASE 2edf28c8, implementer opus, agent a968f614e771d4350)
Task 5a: implementer DONE (commits 89b08cf3, 9096f7f5, da3289cf, 57b6fb78); concerns: replay step 1 refuses until 5b binds perfboard.json to the root export; carrier page 63 crossings vs flat 33 (rails now wire); copied pages' title blocks read h7-pedal; cross-page-drivers has 3 passive-pin entries (PF_TRIP R43, VINL R44, VINR R48) for 5b's root-drivers check; flat record moved to repair/carrier/flat/, flat sheet left for 5b.
Task 5a: review (opus): spec OK, quality approved, no Critical/Important; replay's full reach unverifiable until 5b
Task 5a: minor (carried to 5b): flat/REPLAY.md and flat/replay.sh moved unchanged, now stale; mark historical/unrunnable, fix RECORD.md "stops at its first step" wording
Task 5a: minor (carried to 5b): RECORD.md:451, :510 say codec/sai_iso follow codec_5v's page; true only of codec_sup
Task 5a: minor (deferred): layout.py parents[4] points at drafted/ not repo root (pedal's do the same; later sweep)
Task 5a: minor (deferred): three copied pages in one commit
Task 5a: complete (commits 2edf28c8..57b6fb78, review clean); six renders sent to the owner with a question
Ruling: (11) the old flat carrier sheet is deleted from the tree in 5b once the root project replaces it; RECORD.md keeps its sha256 c9355a88 and the commit that last holds it, so the 2026-11-12 verdict stays bound to bytes git can reproduce — why: supersede means delete, and two carrier drawings on disk would let a reader take the flat one as current — cost if wrong: the flat page is reachable only through git history.
Task 5b: dispatched (BASE 57b6fb78, implementer opus, agent a1299b1bb01ff1753); carries ruling 11 and the two 5a minors
Task 5b: implementer NEEDS_CONTEXT (commit f605914e, carried minors fixed): scratch root has 33 label_dangling ERC errors on root stub labels of carrier-only ports (FSW1, POS1-6, SPARE1-5, USB_*, VIN_MOD, VREF_A, ...); cause ruling 5's port-every-contract-net; the root-label allowance requires a board port and h7Carrier() has none. Third Task-5 todo found at tests/circuits/h7-carrier.test.ts:339.
Ruling: (12) supersedes ruling 5: cutOneBlock ports only the nets another carrier block (or the root's PWR_FLAG homes) binds; the 33 carrier-only contract nets stay inside the block (exported as carrier_<NET> by include()); checkInterface moves to cutOneBlock(), whose own nets carry the contract names unprefixed; the carrier page is re-repaired to drop those 33 hierarchical labels (new sha256, re-sent to the owner) — why: CLAUDE.md's composition rule makes a port a net that crosses a block boundary, and these do not; option A would make the allowance true of every dangling stub (a check that cannot fail), option B declares board ports the carrier does not have, option D trades the error for a renamed net or another error — cost if wrong: one more repair of the carrier page, and the 33 nets read carrier_<NET> in the carrier's netlist.
Task 5b: implementer DONE (commits f605914e, 7b8d0322, 73eae345, 7b4d26ca, 92173741, 8bc0590f); root 0 ERC errors no allowance, replay reaches every sha256; concerns: 33 carrier-only nets keep one local label each; top-level make check fails on pt2399-core/transistor-preamp-lab/loop (claimed pre-existing, untouched files)
Task 5b: root and new carrier page sent to the owner with a question
Task 5b: review (opus): spec OK except ruling 12 gap; Important: population.ts:41 looks up literal EXP_I2C_SCL/SDA, empty on the carrier after ruling 12, control passes vacuously (h7-carrier-loopback.test.ts:206-208); reviewer confirmed the make check failures untouched by this branch since 2edf28c8
Ruling: (13) the population check takes the nets it inspects as a required argument (no default); the pedal passes its own names, the carrier passes carrier_EXP_I2C_SCL/SDA and carrier_VREF_A; the check refuses when a named net is absent from the network — why: a check that reads a name the network lacks passes on nothing, and the pedal's behaviour stays the same with its names passed explicitly — cost if wrong: one more argument at the pedal's call sites.
Task 5b: fix round 1 dispatched (resume implementer, FIX_BASE 8bc0590f) with Important + minors (swap control, railDraw refusal test, cutOneBlock negative control)
Task 5b: fix round 1 implementer DONE (commit e92d7ebe, 5 addressed, 0 disputed); scoped re-review dispatched (sonnet)
Task 5b: fix round 1/5 (5 addressed, 0 open; commits 8bc0590f..e92d7ebe)
Task 5b: minor (deferred, owner question candidate): the 33 carrier-only nets keep one local label each with the contract name
Task 5b: minor (deferred): lone-block pedal population tests pass empty net lists for the codec block (board-level test covers the rules)
Task 5b: note: top-level make check fails on pt2399-core, transistor-preamp-lab, transistor-preamp-loop; reviewer confirmed no input touched since 2edf28c8 (pre-existing; final review to see)
Task 5: complete (commits 2edf28c8..e92d7ebe, reviews clean after 5b round 1)
Ruling: (14) blocker 9: correct the wrong source strings in a later plan (contract byte change with its own verifier amendment and controls) rather than freeze with them; blocker 9 stays open until that plan lands; recorded as CR-CONTRACT-SOURCE-STRINGS in decisions.md, no byte change here — why: a frozen contract would freeze citations known to be wrong, and every later reader of a frozen value checks it by its source string — cost if wrong: the freeze waits on one more plan.
Task 6: dispatched (BASE e92d7ebe, implementer opus, agent af66c90eaf529e10f)
Task 6: implementer DONE_WITH_CONCERNS (commits 3f273b78..1c1f0159): closed 1 (AN2606 Rev 71, PB5 absent), 3 (LCSC C22427584, 4,395); open 2, 5, 6, 7 (start-up bound only; loop needs TI model), 8, 9 (ruling 14), 10 (seven per-pin current nulls); concerns: 33 nulls classed structural by own reasoning; AN2606 Table 145 has boot ROM driving PB14, PA2 (CODEC_BCK), PA6, PC11 as outputs - possible contention with the isolator driving PA2 in bootloader mode (unanalysed); FB-AN2606 recorded in the row, not beside the contract; architecture.md:389 still cites Rev 70.
Task 6: review (opus): Needs fixes. Important: (1) blocker 10's "derived" class (33 nulls) passes on the implementer's own reasoning, test pins only the 7 open; pins 20/40 seedMcuPin reads "power" as covering ground against architecture.md:191; (2) open-items.md:20 false sentence on where PB5 appears in AN2606 (conclusion holds). Minor: ROM-boot outputs already designed for (architecture.md:392, firmware-facing-requirements.md:146/155/165, decisions.md:853 470R, :887 R-14) - row's "not analysed" misleading; architecture.md:389/392 stale Rev 70; "beside the contract" interpretation unstated; loop-stability test asserts its own constant; "that plan" antecedent; ripple equation comment; report overclaims split-spec drift check.
Ruling: (15) a "derived" null is not a closure: blocker 10 stays open until each derived null is accepted by a reviewer who did not class it (the final whole-branch review is asked to), and any null whose cited line does not say what the class claims (pins 20/40 port fields first) is reclassed missing; the test pins the derived list too, so a reclass is visible — why: an agent may not author the acceptance criteria for its own artifact (CLAUDE.md) — cost if wrong: blocker 10 stays open one review longer.
Task 6: fix round 1 dispatched (resume implementer, FIX_BASE 1c1f0159)
Task 6: fix round 1 implementer DONE (commits bcf57b4e, 52967a08; all addressed): 136 nulls = 96 stated, 21 derived, 19 missing (pins 20, 21, 40 port fields reclassed); Rev 71 Table 145 agrees with the repo's ROM-boot entries; two claims at firmware-facing-requirements.md:146 (PB15 low at boot; V9.1 cross-driving) not found in Table 145; implementer disclosed one sed -i write; scoped re-review dispatched (sonnet)
Task 6: fix round 1/5 (all addressed, 0 open; commits 1c1f0159..52967a08)
Task 6: final-review item: the 21 derived nulls (tests/circuits/h7-contract-nulls.test.ts:72-100) need acceptance by a reviewer who did not class them (ruling 15); spot-check SLUSEA4D Table 10-2 40 uF
Task 6: minor (deferred): pointer from firmware-facing-requirements.md:146 to the FB-AN2606 row for the PB15 / V9.1 claims not in Table 145
Task 6: complete (commits e92d7ebe..52967a08, review clean after round 1); blockers 1, 3, 4 closed; 2, 5, 6, 7, 8, 9, 10 open; no freeze
Ruling: (16) Task 7 commits the execution record as it stands (ledger, briefs, reports, reviews; not the review-package diffs, which regenerate from git); the controller re-copies the ledger and adds the final review and its fix wave to that directory after the final review — why: the final review is part of the record and happens after Task 7 — cost if wrong: one extra docs commit.
Task 7: dispatched (BASE 52967a08, implementer sonnet, agent a11f1bbbb88337027)
Task 7: implementer DONE_WITH_CONCERNS (commit b709a75d); row kept a test-asserted phrase and appended the final state; controller ran full bun test at b709a75d: 3480 pass, 1 fail (known temp-scratch); review dispatched (sonnet)
Task 7: minor (deferred): absolute home paths in 8 execution-record files; open-items.md:50 first cell present tense; ruling index covers nine rulings
Task 7: complete (commits 52967a08..b709a75d, review clean)
Final review: dispatched (range 04705fd2..b709a75d, opus)
Owner verdict 2026-11-30: root (2363b45b) and carrier (ad8e151c) "good. both approved"; recorded in verdicts.md and RECORD.md, commit e88d7b01. codec_5v, codec_sup, codec, sai_iso, loopback verdicts on the carrier still open.
Final review: ready for the fix wave; no Critical/Important; 8 new minors (fix 1-6); all 21 derived nulls ACCEPTED by an independent reviewer (ruling 15 satisfied for them; blocker 10 narrows to the 19 missing); SLUSEA4D Table 10-2 40 uF verified; attenuator and 24.480 mA re-derived; deferred minors to fix now listed in final-review.md item 5
Final fix wave: dispatched (BASE e88d7b01, opus)
Final fix wave: DONE (commits eb7da030..61e04b26); all addressed; disputed SLAS533B 3 Vpp as MAX (NOM column per text positions, carried as nominal); prefix helpers moved into lib/model/include.ts; 16 pedal layout.py files share the parents[4] bug (recorded, not changed); full bun test 3484 pass, 1 known fail; scoped re-review dispatched (opus, core model change)
Final re-review: all ADDRESSED, no new Critical/Important; 3 Vpp confirmed NOM by text positions; residuals parked: include() now throws on an empty net name (previously "<prefix>_"; malformed input only, undocumented), 3 Vpp test title says "within" a nominal, pedal layout.py bug noted in carrier RECORD.md not beside the pedal files, carrier-rulings.ts:78 missing space, split spec 764 not cited for pins 16-19
Ruling: (17) the final re-review's residuals are parked, not fixed: none changes behaviour on any circuit or a drawing, and the skill allows one fix wave — why: each is cosmetic or a refusal of already-malformed input — cost if wrong: a later reader takes the 3 Vpp nominal as a limit, or meets the empty-name refusal without a docblock line.
Plan complete: execution record re-copied with the final review, fix wave and re-review (ruling 16), home paths made repo-relative
