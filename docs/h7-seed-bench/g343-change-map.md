[Committed copy, h7 Seed bench plan Task 10. This is the change map written BEFORE the G343 work, by the agent that
measured it, so that it is not only in gitignored scratch (.superpowers/). It is not a record of what was done: its
questions Q1-Q10 were decided by the controller's rulings R37a-R37k, recorded with what was done in decisions.md
CR-BENCH-G343. Its figures are as measured at 79604731 and are not maintained.]

Task 10, G343 change map: the h7 Seed bench board without the board codec's footprints

Scope. Owner decision G343 (docs/known-gaps.md, commit f82353ee): the bench board carries no board-codec path
footprints, the parts of circuits/h7-seed-bench/manifest.ts CODEC_PATH_IDS. This is a MAP. Nothing in the repository
was edited for it. Figures below were measured with scratchpad/routing-fix/scripts/g343-probe.ts (the model) and
g343-floor.ts (the zone-fit), both reading HEAD.

------------------------------------------------------------------------------------------------------------------------
1. WHAT LEAVES

CODEC_PATH_IDS is 90 parts out of 319: 83 surface-mount parts (the floorplan's codec_path block) plus 7 through-hole test
pads (the codec_pads block). By block: codec 13, codec_sup 12, sai_iso 11, adc_drv 23, supply 10, diff 21.
Designators: U8-U16, Q2, D7, C36-C71, R47-R82, TP24-TP30.

After it, 229 parts and 4 mounting holes remain (233 footprints, against 323).

------------------------------------------------------------------------------------------------------------------------
2. WHAT HAPPENS TO THE NETS (model, measured)

43 nets are touched ONLY by those parts and vanish: 3V3_CODEC, 5V_A, 5V_A_CODEC, BCK_CODEC, CODEC_RST_N, DIN_CODEC,
DOUT_CODEC, LRCK_CODEC, VINL, VINR, VOUTL+/-, VOUTR+/-, XO_OUT, and every block-local net of the six blocks
(adc_drv_*, codec_*, diff_*, sai_iso_*, supply_LDO_*).

13 nets are shared with parts that STAY. What is left on each:

| net | parts that stay on it | what it becomes |
| --- | --- | --- |
| CODEC_DOUT, CODEC_LRCK, CODEC_BCK, CODEC_DIN | J2 (Seed socket B) pads 12, 14, 15, 13 only | ONE-PAD nets on Seed pins 32-35. The model refuses a one-pin net unless it is a port (board.ts SOCKET_ONLY_NETS holds USB_EN_N for this reason). Design question Q3. |
| 3V3_D | J2 pad 18, TP14 | both in the seed block. The net no longer crosses a block boundary; the sai_iso isolator it fed is gone. net-classes.ts's comment ("supplying the SAI isolator's module side") goes stale. |
| CODEC_IN_L / CODEC_IN_R | J8 / J9 pin 3 (input selectors), R15 / R24 (audio_in_r_cbias_x) | audio_in-internal. The selector's codec position then feeds only its bias resistor. Design question Q2. |
| CODEC_OUT_L / CODEC_OUT_R | J10 / J11 pin 3 (output selectors), R32 / R40 (audio_out_r_cobias_x) | audio_out-internal. The codec position of each output selector then takes only a bias resistor's VMID. Q2. |
| VIN_9V | D2, C1, C2, U1, U2, TP3 | all in the power block. It loses the codec LDO (U15). |
| VA_PROTO | 21 pins remain | loses the two difference amplifiers' supply (U16 and its decoupling). |
| VMID_PROTO | 15 pins remain | loses R_G returns in diff. |
| GND | 112 pins remain | loses 48 codec pins. |

The test pads: TP24-TP30 (the codec_pads block in the centre of the Seed's row) all go; none of the remaining 23 test
pads sits on a vanished net. TP14 (3V3_D) stays, in seed_side.

------------------------------------------------------------------------------------------------------------------------
3. THE CHANGE, ITEM BY ITEM

"OWNER" means the artifact carries an owner approval or verdict bound to its bytes, so changing it sends it back to the
owner. Order numbers refer to section 4.

A. THE CIRCUIT MODEL (agents; order 1)

| file | change | owner? |
| --- | --- | --- |
| circuits/h7-seed-bench/board.ts | blocks() drops `...codec` (the six codec-path includes); PAGE_GROUPS loses six pages; CODEC_POPULATION_NOTE and PAGE_NOTES.codec go; SOCKET_ONLY_NETS gains the four Seed SAI nets (Q3); NOTES loses the codec note | no (model) |
| circuits/h7-seed-bench/blocks/codec-path.ts | deleted (supersede means delete) | no |
| circuits/h7-seed-bench/manifest.ts | CODEC_PATH_IDS, CODEC_PATH_PREFIXES, CODEC_PATH_TEST_PADS go. The board-codec configuration goes (Q1): notFitted seed-default becomes []; AUDIO_PATHS.codec, AUDIO_PATHS.digital and the codec drivers (diff_u_out, codec_sup_u_xo) go; selectors (Q2); the module comment's "two configurations" | no |
| circuits/h7-seed-bench/population.ts | Configuration / CONFIGURATIONS lose "board-codec" (Q1); AudioPaths.codec / digital optional or dropped; SELECTOR_PIN codec side (Q2) | no |
| circuits/h7-seed-bench/designators.ts | 90 entries deleted. Renumbering is Q4 (recommend not: the remaining parts keep their designators, so the approved pages that stay keep their bytes where nothing else changed) | no |
| circuits/h7-seed-bench/test-points.ts | TEST_POINT_STAGES loses adc_drv_u_adc A/B and diff_u_out A/B; supplyNets stops deriving 3V3_CODEC, 5V_A, 5V_A_CODEC (derived, so it follows the model) | no |
| circuits/h7-seed-bench/codec-footprints.ts, parts.ts (CODEC_PATH_BLOCK_FOOTPRINTS / CODEC_PATH_PACKAGES and their imports), footprints.ts, symbol-pin-tables.ts | entries for the codec parts deleted, and the module deleted if nothing else uses it | no |
| circuits/h7-seed-bench/codec-supplies.ts, supplies.ts (board-codec extraA) | the board-codec supply figures go with the configuration (Q1) | no |
| circuits/h7-seed-bench/input-paths.ts, output-paths.ts | the board-codec analysis branches (adcDrvBlock, diffBlock, "board-codec" manifests) go (Q1) | no |
| circuits/h7-seed-bench/nodal.ts, levels.ts, pin21.ts, pin38.ts, equivalence.ts | read for codec use and trimmed where they consume board-codec (equivalence.ts compares both configurations against the fork) | no |
| circuits/h7-seed-bench/FORK.md, fork/snapshot.ts | the fork's board-codec snapshots stay as history (tests/fixtures/h7-seed-bench/fork-point/board-codec-*.json are the fork point's, never edited); FORK.md records the NAMED circuit difference (spec anti-goal 2): the codec path is not carried, by G343. The equivalence test keeps seed-default x {pot, button} and drops board-codec, saying why | no, but the named difference is what the spec's anti-goal 2 demands |
| circuits/h7-seed-bench/layout/net-classes.ts | POWER_NETS loses 5V_A, 5V_A_CODEC, 3V3_CODEC; the 3V3_D comment is corrected | no |
| circuits/h7-seed-bench/layout/heights-smd.ts, heights.ts | SMD_PART_HEIGHTS (the codec's 15 surface-mount footprints, CR-BENCH-HEIGHTS-R8) deleted; heights.ts stops spreading it. The R10 family bound goes with it | no |
| circuits/h7-seed-bench/layout/outline-size.ts | lowerBoundAreas' either-face split has nothing left (no surface-mount part); CODEC_PATH_IDS import goes; the bound becomes topOnlyArea / 108 alone; OUTLINE_SIZE.source rewritten (figures in section 5) | no |
| circuits/h7-seed-bench/layout/model-boards.ts | comment only ("the codec path is unfitted in seed-default") | no |
| circuits/h7-seed-bench/layout/drc-rules.ts | comment names U15 DGN0008D among the G339 parts; the rule itself is generic (A.Parent == B.Parent) and still needed for J19, so the .kicad_dru BYTES DO NOT CHANGE | no |

B. THE DRAFTED SCHEMATIC PAGES (drafted/h7-seed-bench/h7-seed-bench/; order 3, after the model)

EVERY PAGE CARRIES THE OWNER'S VERDICT of 2026-12-08, "schematics approved", bound to its sha256 (RECORD.md;
docs/schematic/verdicts.md entry "h7-seed-bench, all thirteen block pages and the root sheet").

| page | change | owner? |
| --- | --- | --- |
| codec, codec_sup, sai_iso, adc_drv, supply, diff (.kicad_sch, .svg, renders/*.png, repair/<block>/) | deleted with their blocks | OWNER: six approved pages leave the project. Deleting a page is not a new drawing, but the owner should be told the set shrank, in the same message as the new root |
| h7-seed-bench.kicad_sch (root) | redrawn: six sheet symbols and their sheet pins go, and the hierarchical joins that only ran to them | OWNER: new bytes, no verdict until given |
| seed.kicad_sch | changes if the seed block's ports change: CODEC_DOUT/LRCK/BCK/DIN and 3V3_D stop crossing a block boundary (Q3, Q5) | OWNER if its bytes change |
| audio_in.kicad_sch, audio_out.kicad_sch | change if CODEC_IN_x / CODEC_OUT_x stop being ports (Q2, Q5) | OWNER if its bytes change |
| power.kicad_sch | changes if VIN_9V stops being a port (only power parts remain on it) (Q5) | OWNER if its bytes change |
| bypass, panel, io | no codec net; expected unchanged. Verified by the round-trip test, not assumed | unchanged, verdict holds |
| repair/tools/cross-page-drivers.ts | the codec entries (5V_A, 3V3_CODEC, CODEC_RST_N, XO_OUT, DIN_CODEC, VINL, VINR) go | no |
| repair/tools/pwr-flag-homes.ts | the codec rail flags (5V_A etc.) go | no |
| repair/REPLAY.md, repair/replay.sh, repair/root/ | the replay must reach the new root's sha256 (TOOLING.md step 5.5) | no |
| RECORD.md | sheet table, "thirteen blocks", "fourteen sheets", "thirty test pads TP1-TP30" (becomes TP1-TP23), the codec population note | no (it records verdicts; it does not carry one) |
| docs/schematic/verdicts.md | NOT edited; a new verdict for the changed pages is recorded when the owner gives it | the authority |
| tests/fixtures/h7-seed-bench.net | regenerated from the new root (boards/h7-seed-bench/perfboard.json points at it; the file itself is unchanged) | no |

C. THE LAYOUT CRITERIA (drafted/h7-seed-bench/h7-seed-bench/; order 2, after the model, before any layout run)

All five files are bound by APPROVAL.md ("approved. proceed", 2026-12-09, and its amendments). A changed file goes back to
the owner.

| file | change | owner? |
| --- | --- | --- |
| floorplan-intent.json | blocks codec_path (83 refs, side B) and codec_pads (TP24-TP30) deleted; zones codec_path and codec_pads deleted (the resolver REFUSES a zone with no block, so both must go); decaps.exempt loses C48-C55 and C61-C69; context.where_the_blocks_came_from ("every one of the board's 319 parts"); the codec_pads / codec_path entries of why_each_zone and the fractions text ("codec_pads from 0.406, and codec_path on the underside from 0.406"); every_rule_and_severity zone_side text; envelope.size_bounds_mm.width.min and its why (section 5). THE CENTRE OF THE SEED'S ROW (x 0.406 to east-81.5) IS LEFT WITH NO TOP-FACE ZONE (Q6) | OWNER |
| placement-rules.json | faces.codec_underside deleted; faces.top_face what / why / enforced_by ("except the board codec's surface-mount footprints", "every block but codec_path", R6's "seven through-hole test pads"); proximity.decoupling (C40 C41 U8 VCOM and C60 U15 bypasses under R15 go; C1 and C2 were exempt BECAUSE the engine would hold them to U15 - with U15 gone that reason is gone, Q7); proximity.test_pads (TP24-TP30 in codec_pads) | OWNER |
| placement-policy.json | operations.place.post_conditions[0].why (the codec_path side-B flip); operations.route.allowed --grid-step reason (it names the fine-pitch passes, which will not run: no part below the 0.8 mm via pitch remains, U8 / U12 / U15 were the only ones - measured: the scratch run made no fine-pitch pass) | OWNER |
| route-fab-floor.txt | "WHAT IS NOT HERE" paragraph about the codec's surface-mount rows: the reason it gives no longer applies (comment only, no key changes) | OWNER (bound by sha256, so even a comment re-binds) |
| h7-seed-bench.kicad_dru | unchanged (section A, drc-rules.ts) | holds |
| APPROVAL.md | an amendment naming G343, the changed files and their old and new hashes, as each earlier amendment does | it is the record; the files it binds go to the owner |
| renders/intent.png, intent.svg; docs/h7-seed-bench/intent-render/intent.ts | redrawn without the codec blocks. The redrawn G341 page (sha256 1111283d...) is still awaiting the owner's verdict; this would be a second redraw on top of it | OWNER (the intent page is what the owner approves) |

D. THE BOARD AND ITS SIZE (order 4, after criteria are re-approved)

| item | change | owner? |
| --- | --- | --- |
| h7-seed-bench.kicad_pcb (committed) | the 90 footprints removed and the nets re-applied from the new schematic (tools/pcb/update-from-schematic.ts, the board's normal path); geometry rewritten if OUTLINE_SIZE changes (make pcb-geometry) | no (not approved; renders of a routed board go to the owner later) |
| h7-seed-bench.kicad_pro | net classes regenerated (three Power nets go). Not covered by the pages' verdict already (RECORD.md "CHANGED AFTER THE OWNER'S VERDICT") | no |
| model-partition.json | regenerated (229 refs) | no |
| OUTLINE_SIZE (outline-size.ts), OUTLINE_SEARCH lower bound (board-geometry.ts) | the first fit falls from 139.7 to 130.1 (section 5); the provisional size would be 135, not 140 (Q8) | no; the size search's result goes to the owner |
| size-search.json, size-search/, size-search-records/ | every record was made under criteria whose identity changes; superseded, not re-used. The size search is restarted later, not in this task | no |

E. CHECKS (order 5; tools stay generic, the bench's inputs change)

| check | effect |
| --- | --- |
| faces (tools/pcb/face-check.ts) | the bench has no "fitted only in board-codec" parts; its run line reads "229 fitted in seed-default and 0 ...". The tool keeps its multi-configuration logic (the header's "on the h7 bench, the board codec's path" example goes stale) |
| kept-parts (tools/pcb/kept-parts-check.ts) | keptRefs becomes seed-default's not-fitted list (empty) plus the panel alternatives' parts only. The 90 parts that made most of its findings are gone |
| schematic-parity, model-parity-drc, model (board-model-check) | pass only when model, pages, root export and board all drop the parts together. A scratch removal fails them (section 6), which is expected |
| heights | the 15 SMD footprint heights go; the check then judges only through-hole parts |
| engine-project-fab-standard | NOT A G343 CHANGE, found by the measurement: when the closing pass gains nothing it leaves no routed-closing.kicad_pro and this check fails (scratch seed 4). Open, undiagnosed; it will recur on any candidate whose whole-board pass leaves something the closing pass cannot join |
| route chain | no fine-pitch pass runs on the bench (no fine-pitch part). The ties / fine-pitch code in tools/pcb/route-order.ts stays (the box uses it); its comments cite the bench's U8 / U12 / U15 measurements as history |

F. TESTS (order 1-5, beside each change)

Files with codec references, by count: h7-seed-bench-codec-path.test.ts (56; deleted), h7-seed-bench.test.ts (42),
-audio-in (36), -population (33), -audio-out (30), -test-points (20), -parts (19), -intent (12), -geometry (6),
-panel-io (4), -board (3), -equivalence, -exemptions, -fork-point, -page-notes (1 each); integration/pcb/face-check.test.ts
(20) and kept-parts-check.test.ts (1) use tests/fixtures/pcb/layout-checks/bench-layout-data.json, which carries a
board-codec configuration (Q9). Also integration/circuits/drafted-kicad-round-trip.test.ts (the h7-seed-bench entry, through
the regenerated pages) and -zone-fit.test.ts (the floor and first fit figures).

G. SPEC AND DOCS (order 0 for the spec: G343 says the spec is amended citing it)

| item | change | owner? |
| --- | --- | --- |
| docs/superpowers/specs/2026-12-05-h7-seed-bench-board-design.md | Goal 2's "The board codec's path stays as unfitted surface-mount footprints." replaced by its absence under G343; ruling 6's second sentence ("The board codec's unfitted surface-mount footprints may go on either face, by room.") struck; Decisions table gains G343; goal 1 ("tests the circuit the SMD version will carry") qualified: the board-codec path is tested only on the SMD version (G343's stated cost); "the unfitted parts' reserved space" (the layout section) still stands for the panel alternatives | the spec is the owner's; G343 authorises this amendment, so it is made citing G343 and shown to the owner |
| citations of spec ruling 6 | the FIRST sentence (every fitted part on the top face) is what seed.ts, seat.ts, layout-data.ts (bench and tools), run-checks-layout.ts and the geometry tests cite; they stay. The SECOND sentence is cited by outline-size.ts, face-check.ts (header), placement-rules.json faces, floorplan-intent.json codec_path note: each changes as above | as above |
| docs/h7-seed-bench/decisions.md | a CR-BENCH-G343 entry: what was removed, what was decided on Q1-Q9, which earlier entries it ends for the bench (CR-BENCH-HEIGHTS-R8 / R10, R15's VCOM / NR bypasses, R6's test-pad clause, CR-BENCH-ROUTE-ORDER / TIES / GRID as applied here). Earlier entries are not rewritten | no |
| docs/known-gaps.md | nothing new unless the owner decides one of Q1-Q9 (an owner decision is the only thing that goes there) | - |

------------------------------------------------------------------------------------------------------------------------
4. ORDER OF WORK

0. Spec amendment citing G343 (and the decisions entry stating the rulings on Q1-Q9).
1. Model: board.ts, manifest.ts, population.ts, designators, test points, parts / footprints / supplies / paths,
   net classes, heights; tests beside each. bun run typecheck; the h7-seed-bench tests.
2. Criteria: intent, rules, policy, fab floor text; APPROVAL.md amendment; zone-fit width floor and first fit; intent
   render redrawn. Owner review of the criteria (they bind only once approved).
3. Pages: delete six pages, redraw root, regenerate any page whose ports changed; replay; round-trip test; RECORD.md.
   The changed pages go to the owner for a verdict (EVALUATING-DRAWINGS.md).
4. Board: update from schematic, geometry at the new OUTLINE_SIZE, net classes, model partition.
5. Checks on the committed board; then a layout run, then the size search (after the criteria are approved).

Steps 2 and 3 both depend on 1 and not on each other; both put something before the owner, so they can go together.

------------------------------------------------------------------------------------------------------------------------
5. THE ZONE-FIT FIGURES WITHOUT THE PARTS (computed by scratchpad/routing-fix/scripts/g343-floor.ts, not run)

Reproduces HEAD first: all parts, committed intent: width floor 80.94 (area 80.94, south 79.08, north 61.74), first fit
139.7, binding codec_pads (49.1 mm2 needed, 48.4 held). Those are the committed figures.

Without the 90 parts and with the codec_path / codec_pads blocks and zones removed:
- width floor 80.48 (area 80.48, south edge 79.08, north 61.74). The top-face courtyards are 8547.5 mm2 over 229
  parts (8596.6 over 236 before: the seven test pads were 49.1); no either-face area. Area lower bound 80.
- first fit 130.1; binding below it: controls_north, its 4 wire pad groups need 44.84 mm along the north edge and the
  zone holds 44.81. So the provisional size would be 135 x 108 (first 5 mm step at or above it), against 140.

------------------------------------------------------------------------------------------------------------------------
6. DESIGN QUESTIONS (listed, not decided)

Q1. The board-codec configuration: delete it from the bench's manifest and population types (my reading of G343 - the
    parts it fits are gone), or keep a one-configuration manifest type that still names it as "not on this board"?
    Deleting it also removes the codec and digital audio paths and their checks from the bench.
Q2. The four selectors J8-J11 and the four bias resistors R15 R24 R32 R40: they are fitted through-hole parts, so G343
    does not remove them. With the codec gone, each selector's codec position goes to a bias resistor and nothing else.
    Keep them (the circuit stays the prototype's on the fitted side; the codec side becomes a probe / off-board wiring
    point), or replace each with a fixed link? The latter is a circuit difference G343 did not name, so it would be the
    owner's.
Q3. The Seed's SAI pins 32-35 (J2 pads 12-15): one-pad nets. Make them socket-only ports as USB_EN_N is, or bring them
    to a header or test pads so an off-board codec could be wired? The first is the smaller change.
Q4. Designators: keep the gaps (U8-U16, C36-C71, R47-R82, Q2, D7, TP24-TP30 unused) or renumber? Renumbering changes
    every approved page that carries a later designator.
Q5. Block ports that no longer cross a boundary (3V3_D, CODEC_IN_x, CODEC_OUT_x, VIN_9V): prune them from the blocks'
    ports, which changes the seed / audio_in / audio_out / power pages, or keep them as ports joined only on the root,
    which leaves sheet pins on the root with one end each?
Q6. The centre of the Seed's row (the old codec_pads zone, x 0.406 to east-81.5, y 44.5 from north and south): give it
    to a neighbouring block (centre_west or seed_side), leave it unzoned, or re-derive the fractions? The approved
    fractions included codec_pads' need. The scratch run left it unzoned.
Q7. C1 and C2's decoupling exemption: its stated reason (the engine would hold them to U15) is gone. Keep the exemption
    with a new reason, or drop it and let the rule hold them to their regulator?
Q8. OUTLINE_SIZE: move the provisional size from 140 to 135 with the new first fit, or leave it until the size search.
Q9. tests/fixtures/pcb/layout-checks/bench-layout-data.json carries a board-codec configuration and exercises the
    multi-configuration path of the face and kept-parts checks. Keep it as a tool fixture (the tools stay generic) or
    regenerate it from the new bench? If regenerated, the multi-configuration path needs another fixture.
Q10. The box version shares the h7-platform codec blocks; nothing there changes. Confirm the bench's FORK.md is the
    only place the difference is recorded, so the SMD resume step carries "re-add the codec path" across.
