# h7 Seed bench board Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A through-hole lab-test version of the h7 Seed prototype: its own forked model with every panel part replaced by a wired junction group, its own schematic pages with the owner's verdicts, and a rectangular board placed and routed by the pinned engine under an enclosure-free mechanical profile, released as a gerber package once the owner approves the layout.

**Architecture:**
- **A fork, not a share.** `circuits/h7-seed-bench/` starts as a copy of `circuits/h7-seed-prototype/`'s model at the fork point below. Panel parts leave the board and become *off-board items* wired to junction groups; a *rig* network (board plus off-board items joined to the junction pads) is checked equal to the fork point's fitted networks, so any circuit difference has to be named.
- **Pages, then board.** The bench's pages are drawn from its own model (TOOLING.md loop) and carry the footprints; the board is populated from them, as plan 2's amendment 2 does for the prototype.
- **Shared tooling, one new profile.** `tools/pcb/` is reused, not copied. It gains an enclosure-free mechanical profile, a face check, an outline-size search and a gated fab export. The box profile's results are held unchanged by a golden regression test.

**Tech Stack:**
- TypeScript on Bun (`bun test`, `bun run typecheck`);
- KiCad 10.0.5 (`kicad-cli`, bundled Python `pcbnew`);
- copperhead and akcli per `TOOLING.md`;
- KiCadRoutingTools pinned by `krt.pin`.

**Spec:** `docs/superpowers/specs/2026-12-05-h7-seed-bench-board-design.md` (APPROVED 2026-12-07). Its parent, `docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md`, is paused and is the circuit this board forks. Owner decisions G332, G333, G334 (`docs/known-gaps.md:5039-5100`). Review issue 38 and its controller reply; the spec carries the outcome. Plan 2 (`docs/superpowers/plans/2026-12-02-h7-seed-prototype-layout.md`, Tasks 5-12 and amendment 2) is the layout pattern.

**The fork point:** `62f46517e8093e3b5d06081dac45eee3868fcfa8`. `circuits/h7-seed-prototype/` last changed at `7719dd00`.

## Global Constraints

- **The box version is not edited.** No task edits anything under `circuits/h7-seed-prototype/`, `drafted/h7-seed-prototype/`, `boards/h7-seed-prototype/` or `docs/h7-seed-prototype/`. Never touch `drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro` (dirty in the worktree; not ours). Never edit the prototype's four approved criteria files or its `APPROVAL.md`. Every task's check step runs `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype` and expects exit 0.
- **Nothing serves both versions** so that changing it changes both, **except `tools/pcb/`** (reused, not copied). Shared registries that list boards (the round-trip test's `PROJECTS`, the footprint-library sweep, `docs/schematic/verdicts.md`, `boards/`) get a separate entry per version (ruling CR-BENCH-REGISTRIES). No file under `circuits/h7-seed-bench/`, `drafted/h7-seed-bench/` or `tests/circuits/h7-seed-bench*` imports from or reads `circuits/h7-seed-prototype/`, `drafted/h7-seed-prototype/` or `docs/h7-seed-prototype/`.
- **TypeScript:** no `any`, no `as`, no `@ts-ignore`. Relative imports with the `.ts` extension. Files under 500 lines.
- **No fallbacks or defaults.** A missing input throws, naming what is missing, where to fix it, and why it is not defaulted.
- **TDD with RED recorded.** Each task's report quotes the failing run before the implementation.
- **KiCad names are verified on disk** (`/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints/`). Never written from memory.
- **Supersede means delete**, within the bench board's own files.
- **Records.** `docs/known-gaps.md` takes owner decisions only, verbatim. Rulings go to a new `docs/h7-seed-bench/decisions.md`, each labelled "Controller ruling (the owner may override)" with its cost if wrong.
- **Checks after every task:**
  - `bun run typecheck`: clean;
  - `bun test`: report the counts and classify every failure (pre-existing with its cause, or new);
  - `make check`: only the known `.vrt` failures.
- **Git:** commit with explicit paths (`git commit -F <msgfile> -- <paths>`) and push after each task. No AI attribution in any commit. No `#` inside Bash heredocs or multi-line quoted arguments (write a message file). No `sed` writes. Runs over 10 minutes go under `nohup ... > run.log 2>&1 &` and are resumable.
- **Drawings and renders are the owner's to judge** (`EVALUATING-DRAWINGS.md`). The render goes out first; the message carries only the question. Only an electrical fault (model disagreement, ERC error, DRC error) withholds one. The words better, best, good, clean, readable and legible are never used about a drawing.
- **Criteria are never the producing agent's.** The bench's intent, rules, policy and fab floor are drafted by one agent, reviewed independently by another, and approved by the owner before they bind. The agent that runs the layout (Task 10) is neither.

## Review Focus

1. **A junction pad on the wrong net, most of all a button wired to GND past R_BTN.** Expected: the equivalence check names the off-board part, its pin, the fork's net and the bench's. Test in Task 3: `a button returned to the GND pad is reported`.
2. **A switched contact dropped from a jack junction** (the right input's TN normalling to the left tip, or the expression jack's RN detect). Expected: the equivalence check reports the contact's net as missing. Test in Task 3: `the right input without its TN pad, and the expression jack without RN, are each reported`.
3. **The Seed sockets laid with the underside's handedness on the top face.** The pads' nets all match and the Seed plugs in mirrored. Expected: the bench pair check refuses. Test in Task 7: `the prototype's underside handedness, moved to the top face, is refused`.
4. **An enclosure check that quietly passes on the bench**: a box judgement skipped and its absence read as a pass, or a large box invented to stand for no box. Expected: bench data carrying a `box` key is refused; each bench check's detail names the judgements it did not make; a body or access obstruction still fails. Tests in Task 6.
5. **A fitted part on the bottom face** (spec ruling 6), which the engine's seeder never flips on its own. Expected: the face check fails the candidate, naming the part. Test in Task 6: `a fitted part on B.Cu fails the face check; an unfitted SMD codec part there passes`.

---

## Rulings this plan rests on

Each is recorded in `docs/h7-seed-bench/decisions.md` by the task that implements it, labelled "Controller ruling (the owner may override)".

1. **CR-BENCH-FORK** (Task 1). The model files are copied at the fork point, leaving out `layout/` (box-only).
   - `footprints.pretty` and `footprint-library.ts` are copied too, under the library nickname `h7_seed_bench`. At the fork the pot and DC jack still carry project footprints, and the copied population and footprint tests resolve them.
   - Task 3 deletes the PTV09A-6 and PJ-057AH footprints and their resolver entries in the same change that moves those parts off-board (supersede means delete). The prototype's mounting-hole and mouse-bite footprints are not copied, because nothing in the bench model uses them.
   - `circuits/h7-platform/` and `lib/` are upstream of both versions and stay shared imports, as the prototype already has them.

   Cost: an `h7-platform` change moves both versions; the Task 3 equivalence test then fails on the bench, so the change surfaces.
2. **CR-BENCH-FORK-SNAPSHOT** (Task 1). The fork point is pinned as committed JSON: the prototype's fitted network in {seed-default, board-codec} × {all six pot, all six button}, in a canonical form.
   - **Kept:** id, kind, value, units, pin-to-net, and the electrically meaningful parameters. These are a switching part's positions and contacts (`switchingPart`, `circuits/h7-platform/pedal/build.ts:83`), normalised with each pair sorted, the pairs sorted and the positions sorted, and a potentiometer's taper and ohms.
   - **Dropped:** footprint, MPN and provenance.
   - **Coverage:** one position's fit does not interact with another's, so the two uniform sweeps cover both fits at every position.

   Cost: a footprint-only difference is not an equivalence finding. Footprints are checked on the board by the model check instead.
3. **CR-BENCH-JUNCTION-IDS** (Task 3). Junctions are new components `jn_<item>` in the block that owned the panel part. Their designators are J22 upward in page order. Kept parts keep their fork designators, and retired designators are never reused: J3-J7, J12-J18, RV5-RV10, SW1-SW8. Cost: none to the circuit; a lookup table if the owner wants the old numbers.
4. **CR-BENCH-JUNCTION-FOOTPRINTS** (Task 2). Each junction footprint is generated into the bench's project library `h7_seed_bench`, the one Task 1 forked, beside the forked footprints until Task 3 deletes them. Pads are copied from `Connector_PinHeader_2.54mm:PinHeader_1x0N_P2.54mm_Vertical` on disk. The pad numbers are the pin names. The pin names are on F.SilkS beside each pad. The Value field, the item name, is on F.SilkS above the pads.
5. **CR-BENCH-WIRE-HOLE** (Task 2). A junction hole must exceed the 22 AWG stranded conductor's diameter by at least 0.2 mm. The diameter is transcribed from a fetched wire data sheet, cited.
6. **CR-BENCH-PIN-NAMES** (Task 3). The pin names, in pad order:

   | Group | Pins |
   | --- | --- |
   | control `POS<n>` | GND, NODE, VREF, BTN |
   | `IN L`, `OUT L`, `OUT R` | T, S |
   | `IN R` | T, S, TN |
   | `EXP` | T, R, S, RN |
   | `MIDI OUT` | T, R, S |
   | `MIDI IN` | T, R |
   | `FSW<f>` | SW, GND |
   | `9V` | +9V, GND |

   Contacts the fork leaves NC carry no pad: the MIDI IN sleeve (io.ts:150), the DC jack's switch pad 3 (power.ts:58), and the audio jacks' R, RN, SN, and TN where unused (bypass.ts:63-66). The spec's "every contact its jack uses" is read as every contact on a net.
7. **CR-BENCH-NOT-CARRIED** (Task 3). `panel_j_fsw<f>` and `panel_j_fsw<f>_hung` (panel.ts:137, :143) are not carried. They are connectors whose every net another carried part also holds, so leaving them off changes no connectivity, and a check asserts that. The footswitch is wired straight to its junction.
8. **CR-BENCH-OFF-BOARD-PARTS** (Task 3). An off-board item keeps its fork id, kind, value, MPN and symbol, with no footprint. It is in the rig, not in the board's network.
9. **CR-BENCH-TEST-POINTS** (Task 4).
   - **Rails:** a `TestPoint:TestPoint_THTPad_D2.0mm_Drill1.0mm` pad on every supply net the model has. The list is derived from the model, not typed (Task 4's `supplyNets`). The fourteen expected: VIN_9V, VIN_MOD, 3V3_PROTO, V_COIL, V_LED, V_MIDI, 3V3_PU, VA_PROTO, VMID_PROTO, VREF_A, 3V3_D, 5V_A, 5V_A_CODEC, and 3V3_CODEC (the codec regulator's output, `circuits/h7-platform/pedal/codec-sup.ts:34`). A derived net outside these, or one of these missing, is reported to the controller, not absorbed by changing the rule.
   - **Stage outputs:** a pad on each audio stage's output, twelve op-amp unit outputs:
     - `audio_in` u_in and u_lvl;
     - `audio_out` u_olvl and u_ocom;
     - `adc_drv` u_adc;
     - `diff` u_out;
     - each in units A and B.
   - **Ground:** four `TestPoint:TestPoint_Loop_D2.50mm_Drill1.0mm` loops on GND.
   - **In the model:** each pad sits in the block that owns its net; the designators are TP1 upward.

   Cost: a rail or stage the owner wants probed is one added part.
10. **CR-BENCH-FRAME** (Task 7). The bench profile's tolerance is 1.0 mm, carried from the box profile's R39 as the same measurement margin. The board thickness is 1.6 mm (the fab standard's). Cost: a tolerance that is too tight reports a fit that a real part's spread breaks.
11. **CR-BENCH-SEED-HANDEDNESS** (Task 7). On the top face the Seed's chip side faces up, so seen from above its pins are the chip-side view, the mirror of the prototype's underside case (`owner-placement.ts:14-28`). J2's row is expected a quarter turn **counter-clockwise** from J1's pad 1 to pad 20 direction. The task derives this independently from `seed-measurements.md` and stops if it disagrees. Seating: the Seed's PCB bottom is at z = +8.52 (socket 4.19, bore 3.71, post 8.04, as SEED_SEATED's derivation). Its bottom-side parts reach 1.97 toward the board, to z 6.55.
12. **CR-BENCH-SEED-POSE** (Task 8). The socket pair's long axis is perpendicular to the right edge, the Seed's USB end toward it, and the Seed's board end flush with Edge.Cuts. The debug header is at the USB end on the chip side (`seed-measurements.md:25, :67`), so it is reached from above. The pose is a function of the outline, computed before the engine runs and locked as an anchor. Cost: if the owner wants it elsewhere, one function changes and the layout re-runs.
13. **CR-BENCH-OUTLINE-SEARCH** (Task 10). The owner bounds the board to fit orthogonally behind a Eurorack front panel (G335, G336). One side, parallel to the panel, is fixed at `EURORACK_PANEL_SIDE_MM = 108` (spec ruling 8, cited there); the other, the depth behind the panel, may not exceed `EURORACK_MAX_DEPTH_MM = 406.4`. Candidates step 5 mm in depth, ascending from a lower bound: the summed top-face courtyard area of the fitted parts divided by 108, rounded up to the next 5 mm. A candidate past 406.4 mm is refused by name, not searched. "Succeed" means a run whose verdict is pass on at least one of seeds 1-4. The first size that succeeds is taken, assuming success is monotone in size. Cost: up to 5 mm over the true minimum, or a smaller non-monotone size missed.
14. **CR-BENCH-MOUNTING** (Task 8). Four `MountingHole:MountingHole_3.2mm_M3` (NPTH), centres 5.0 mm in from each edge.
15. **CR-BENCH-REGISTRIES** (Task 1). A shared registry (see Global Constraints) carries the bench as its own entry; no entry serves both versions.
16. **CR-BENCH-PROFILE-SHAPE** (Task 6). The profile is told by the layout data's shape: a `box` key is the box profile, a `bench` key the bench profile. Both, or neither, refuses. Nothing is defaulted, and the prototype's `layout/layout-data.ts` stays untouched. Cost: none known.
17. **CR-BENCH-LAYOUT-APPROVAL** (Task 10). The owner's verdict on the routed board goes in `LAYOUT-APPROVAL.md`, separate from the criteria approval in `APPROVAL.md`. It binds the candidate's full input set, its `run.json` and each render shown.

---

### Task 1: Fork the model at 62f46517

**Files:**
- Create: `circuits/h7-seed-bench/`, a copy at the fork point of every `.ts` under `circuits/h7-seed-prototype/` and `blocks/`, except `layout/`. A copied file that imports `layout/` is listed in FORK.md, and either loses that import or is not copied. Then rename: `h7SeedPrototype` to `h7SeedBench`, and module comments to "h7 Seed bench board".
- Create: `circuits/h7-seed-bench/footprints.pretty/` with `Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod` and `BarrelJack_CUI_PJ-057AH_Horizontal.kicad_mod`, copied, and `footprint-library.ts` with the nickname `h7_seed_bench`. Then rename the nickname in `parts.ts`'s fpids (CR-BENCH-FORK).
- Modify: `tests/kicad/footprint-library.ts:28`, adding the bench's library as its own entry.
- Create: `tests/fixtures/h7-seed-bench/fork-point/designators.json`, the fork's `DESIGNATORS`, written by the snapshot script.
- Create: `circuits/h7-seed-bench/FORK.md`: the fork sha, every file copied or not copied with its reason, the snapshot command, and how a later carry-across to the SMD version is made (a diff against `62f46517`).
- Create: `circuits/h7-seed-bench/equivalence.ts`, `circuits/h7-seed-bench/fork/snapshot.ts`.
- Create: `tests/fixtures/h7-seed-bench/fork-point/{seed-default,board-codec}-{pot,button}.json`.
- Create: `tests/circuits/h7-seed-bench-*.test.ts`, copies of the prototype's circuit tests that read only the copied model. Classify each of the 31 `tests/circuits/h7-seed-prototype*` files and record the classification in FORK.md. Tests of `layout/`, of committed sheets, or reading `docs/h7-seed-prototype/` are not copied.
- Create: `tests/circuits/h7-seed-bench-isolation.test.ts`.
- Create: `docs/h7-seed-bench/decisions.md` (CR-BENCH-FORK, -FORK-SNAPSHOT, -REGISTRIES).

**Interfaces:**
- Produces:
  - `h7SeedBench(): Network`, `DESIGNATORS`, `PIN_NUMBERS`, `PAGE_GROUPS` and `drawingPages()` in `circuits/h7-seed-bench/board.ts`, unchanged in behaviour from the fork;
  - `interface CanonicalComponent { id: string; kind: string; value: string | null; pins: Readonly<Record<string, string>>; units: Readonly<Record<string, Readonly<Record<string, string>>>>; switching: Readonly<Record<string, readonly (readonly [string, string])[]>> | null; pot: { taper: string; ohms: number } | null }`. A pin's value is its net or `"NC"`; `switching` is position to contact pairs, normalised (CR-BENCH-FORK-SNAPSHOT);
  - `canonicalNetwork(n: Network): readonly CanonicalComponent[]`, sorted by id, in `equivalence.ts`;
  - `bun circuits/h7-seed-bench/fork/snapshot.ts <circuit-dir> <out-dir>`, which dynamically imports `<circuit-dir>/board.ts`, `manifest.ts` and `population.ts` by the path given (no static import) and writes the four fitted networks through `canonicalNetwork`.

- [ ] **Step 1:** Verify the fork point: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype` exits 0. If it does not, stop and report: the prototype changed after this plan.
- [ ] **Step 2:** Write the failing tests:
  - `h7-seed-bench-isolation.test.ts`:
    - `no bench source or test imports or reads a prototype path`: scans `circuits/h7-seed-bench/**` and `tests/circuits/h7-seed-bench*` for the three prototype path prefixes in import specifiers and in string literals passed to fs reads;
    - negative control: a fixture string with such an import is caught;
  - `canonicalNetwork is order-independent, drops footprint and mpn, and keeps switch contacts and pot taper`. Contact pairs given in either order and positions in either order canonicalise alike;
  - `the fork-point snapshots equal canonicalNetwork of the bench's own fitted networks`, for all four, while the bench is still an unmodified copy. This is the proof that the copy is faithful.

  Run them and expect FAIL.
- [ ] **Step 3:** Copy, rename, write `canonicalNetwork` and the snapshot script. Run `bun circuits/h7-seed-bench/fork/snapshot.ts circuits/h7-seed-prototype tests/fixtures/h7-seed-bench/fork-point` and record the command in FORK.md. Run the tests and expect PASS. The copied circuit tests, the population and footprint tests among them, must PASS against the bench's own library with the same counts as their originals. None is suppressed to meet the task boundary.
- [ ] **Step 4:** Full checks. Commit "h7 Seed bench board: model forked from the prototype at 62f46517" and push.

### Task 2: Junction footprints in the bench's own library

**Files:**
- Create: `circuits/h7-seed-bench/junction-footprints.ts`, the generator.
- Create: `circuits/h7-seed-bench/footprints.pretty/Junction_*.kicad_mod`, generated and committed into the library Task 1 forked.
- Test: `tests/circuits/h7-seed-bench-junction-footprints.test.ts`.

**Interfaces:**
- Produces:
  - `interface JunctionFootprintSpec { name: string; pins: readonly string[] }` with one spec per pin list of CR-BENCH-PIN-NAMES (eight specs). The name is `Junction_1x0<N>_P2.54mm_<pins joined by "-">`, with `+9V` written `9V` in the name only;
  - `junctionFootprint(spec): string` (the `.kicad_mod` text);
  - `writeJunctionLibrary(dir: string): void`;
  - `JUNCTION_FOOTPRINTS: Readonly<Record<string, string>>`, pin list key to fpid `h7_seed_bench:<name>`.

- [ ] **Step 1:** Fetch a 22 AWG stranded hook-up wire data sheet. Record the conductor diameter, the document, its revision and the URL in decisions.md (CR-BENCH-WIRE-HOLE).
- [ ] **Step 2:** Write the failing tests:
  - `each junction's pads equal PinHeader_1x0N_P2.54mm_Vertical's on disk`: position, shape, size and drill, read from the installed file, pad number aside;
  - `pad numbers are the pin names, in order`;
  - `each pin name is on F.SilkS beside its pad, and the Value field is on F.SilkS`;
  - `the drill exceeds the 22 AWG conductor by at least 0.2 mm`;
  - `silkscreen text height and stroke meet the fab standard's minimums`, read through `tools/pcb/fab-standard.ts`;
  - `the committed library equals a regeneration, byte for byte`;
  - `isThroughHole holds for every junction footprint`.

  Run them and expect FAIL.
- [ ] **Step 3:** Implement and generate. Run the tests and expect PASS.
- [ ] **Step 4:** Full checks. Commit "h7 Seed bench board: junction footprints for wired controls and jacks" and push.

### Task 3: Junction groups, the off-board rig and the equivalence check

What this replaces, from the code (in the bench's copies; line numbers are the fork's):
- **Control positions**, `blocks/panel.ts:104-122`: `rv_pos<n>` and `sw_btn<n>` leave the board. The always-fitted `r_btn<n>`, `r_pos<n>` and `c_pos<n>` stay. `r_pu<n>` stays as the button option.
- **Footswitches**, `:132-148`: `j_fsw<f>`, `j_fsw<f>_hung` and `sw_fsw<f>` leave. `r_fsw_pu<f>`, `c_fsw<f>` and `r_fsw<f>` stay. `HUNG_BOARDS` is deleted.
- **Audio jacks**, `blocks/bypass.ts:71-74`.
- **Expression jack**, `blocks/io.ts:93`.
- **MIDI jacks**, `:143`, `:150`.
- **DC jack**, `blocks/power.ts:58`.
- **They stay:** USB-C `j_usb` (spec ruling 4), the LEDs, the relays and the Seed sockets (ruling 5).

**Files:**
- Create: `circuits/h7-seed-bench/junctions.ts`, `off-board.ts`, `rig.ts`.
- Modify: `circuits/h7-seed-bench/blocks/{panel,bypass,io,power}.ts`, `designators.ts`, `manifest.ts`, `parts.ts` (off-board specs; CONTROL_POT and DC_JACK lose their footprints), `board.ts` (`PIN_NUMBERS.connector` gains each junction pin name as itself).
- Delete: `circuits/h7-seed-bench/footprints.pretty/Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod` and `BarrelJack_CUI_PJ-057AH_Horizontal.kicad_mod`, with any resolver or sweep entry naming them, in this same change (CR-BENCH-FORK).
- Extend: `equivalence.ts` with `benchDifferences`, `NOT_CARRIED` and `NAMED_DIFFERENCES`.
- Test: `tests/circuits/h7-seed-bench-junctions.test.ts`, `tests/circuits/h7-seed-bench-equivalence.test.ts`. Update the copied population and board tests for the new ids.

**Interfaces:**
- Consumes: `JUNCTION_FOOTPRINTS` (Task 2); `canonicalNetwork` and the fork-point fixtures (Task 1).
- Produces:
  - `interface JunctionGroup { id: string; block: string; item: string; pins: Readonly<Record<string, string>> }`: pin name to net, in pad order; `item` is the silkscreen name (`POS1`, `IN L`, ..., `9V`).
  - `JUNCTIONS: readonly JunctionGroup[]`, sixteen groups. Each is built by `junctionPart(g: JunctionGroup): Component` with `kind: "connector"`, `value: g.item` and the Task 2 footprint.
  - `interface OffBoardItem { junction: string; fits: Readonly<Record<string, { component: Component; wiring: Readonly<Record<string, string>> }>> }`. `junction` is the board id; `wiring` maps the item's pin to a junction pin name. The fit key is `pot` or `button` for a control and `always` otherwise. The component is the fork's, under its fork id.
  - `OFF_BOARD: readonly OffBoardItem[]`. The control wiring is spec ruling 3's table: pot ccw to GND, wiper to NODE, cw to VREF; button `1` to NODE, `2` to BTN.
  - `benchRig(fits: ControlFits): Network`: the board plus each off-board item's fitted component, each pin on the net of the junction pin it is wired to.
  - `benchDifferences(rig: Network, forkPoint: readonly CanonicalComponent[], exempt: { benchOnly: readonly string[]; notCarried: readonly string[] }): readonly string[]`. Every difference names the component, the pin, the fork's net and the bench's. It refuses a `benchOnly` or `notCarried` id that is not a `connector`, and a `notCarried` part with a net no carried part holds.
  - `NOT_CARRIED`: `panel_j_fsw1`, `panel_j_fsw1_hung`, `panel_j_fsw2`, `panel_j_fsw2_hung`, each with its reason.
  - `NAMED_DIFFERENCES: readonly { component: string; pin: string; fork: string; bench: string; reason: string }[]`: empty. A future circuit change is added here or the test fails (anti-goal 2).
  - The bench manifest: `BOARD_CONTROL_FITS` options become `pot: []` and `button: ["panel_r_pu<n>"]`. The audio paths start and end at the jack junctions' `T` pins (`manifest.ts:93-98` and the output path's end).

- [ ] **Step 1:** Write the failing tests:
  - `h7-seed-bench-equivalence.test.ts`:
    - `the rig equals the fork point`, for each of the four fixtures: `benchDifferences(fittedNetwork(benchRig(fits), MANIFEST', config), fixture, exempt)` is empty, where `MANIFEST'` is `withControlFits` over the matching uniform fits;
    - negative controls, each reported and naming the part and pin:
      - `a button returned to the GND pad is reported` (Review Focus 1);
      - `pot ccw and cw swapped is reported`;
      - `the right input without its TN pad, and the expression jack without RN, are each reported` (Review Focus 2);
      - three controls that keep every pin and net but change behaviour, each producing a finding: `the right input's T-TN contact removed`, `the expression jack's R-RN contact moved to the plug-in position`, `a pot's taper changed`;
      - `R_PU fitted beside a pot is reported`;
      - `an IN L junction pin on IN_TIP_R is reported`;
      - `a resistor listed as bench-only is refused`;
      - `a not-carried connector whose net nothing else holds is refused`;
    - `NAMED_DIFFERENCES is empty`;
  - `h7-seed-bench-junctions.test.ts`:
    - `the sixteen groups carry exactly CR-BENCH-PIN-NAMES's pins in order`;
    - `every jack contact the fork puts on a net has a junction pin, and none it leaves NC does`, derived from the fork-point fixture, not typed;
    - `junction designators are J22-J37 in page order; no retired designator is reused; every kept part keeps its fork designator`, against the fork's `DESIGNATORS` copied as a fixture in Task 1;
    - `no rv_pos, sw_btn, sw_fsw or jack part is on the board`;
    - `the bench library holds no PTV09A-6 or PJ-057AH footprint, and no model part names one`;
    - the copied population sweep: `all 64 fit combinations in both configurations pass populationFindings`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. Run the tests and expect PASS. Record CR-BENCH-JUNCTION-IDS, -PIN-NAMES, -NOT-CARRIED and -OFF-BOARD-PARTS in decisions.md.
- [ ] **Step 3:** Full checks. Commit "h7 Seed bench board: controls and jacks wired to junction groups; the rig equals the fork point" and push.

### Task 4: Test points

**Files:**
- Create: `circuits/h7-seed-bench/test-points.ts`.
- Modify: the owning blocks (`power`, `audio_in`, `audio_out`, `adc_drv` and `diff` through `blocks/codec-path.ts`, `seed` or `io` for VREF_A and 3V3_D, whichever already has the net as a port), `designators.ts` (TP1 upward), `parts.ts` (`TEST_PAD`, `GROUND_LOOP`).
- Extend: the copied designator-letter test with `TP`.
- Test: `tests/circuits/h7-seed-bench-test-points.test.ts`.

**Interfaces:**
- Produces:
  - `supplyNets(network: Network): ReadonlySet<string>`, derived from the model, never typed. A supply net is a non-GND net on any of:
    - an op-amp package's `v+` or `v-`;
    - a regulator's input or output pin, from `REGULATOR_PINS`, a table keyed by MPN with each pin read from its data sheet and cited;
    - a Seed socket pad the contract marks as power;
    - either end of a 0 Ω rail link.
  - `TEST_POINT_RAILS = supplyNets(benchRig(...))`; CR-BENCH-TEST-POINTS names the fourteen expected;
  - `TEST_POINT_STAGES: readonly { component: string; unit: "A" | "B" }[]`, twelve entries;
  - `GROUND_LOOPS = 4`;
  - the test pad ids `tp_<net lowercased>` and `tp_gnd1`..`tp_gnd4`, added to `benchOnly` in Task 3's exemptions.

- [ ] **Step 1:** Write the failing tests:
  - `every supply net the model has carries exactly one test pad`, over `supplyNets` of the rig in both configurations;
  - `supplyNets finds the fourteen rails CR-BENCH-TEST-POINTS expects, 3V3_CODEC among them`;
  - `every stage output carries exactly one test pad` (on the op-amp unit's `out` net in the fitted rig);
  - `four ground loops on GND`;
  - `every test pad is a one-pin connector, through-hole`;
  - `the rig still equals the fork point`, with the pads bench-only;
  - `the footprint names exist on disk`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. Run the tests and expect PASS. Record CR-BENCH-TEST-POINTS.
- [ ] **Step 3:** Full checks. Commit "h7 Seed bench board: test pads on every rail and audio stage output, and ground loops" and push.

### Task 5: The bench's schematic pages, one owner verdict per page

**Files:**
- Create: `boards/h7-seed-bench/perfboard.json`: kind `pcb`; `sch` `../../drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_sch`; `circuit` `../../circuits/h7-seed-bench/board.ts`; `export` `h7SeedBench`; `netlist` `../../tests/fixtures/h7-seed-bench.net`.
- Create: `boards/h7-seed-bench/Makefile`, as the prototype's.
- Create: `drafted/h7-seed-bench/h7-seed-bench/`: the root and block pages, `RECORD.md`, `repair/` with `replay.sh` reaching every sha256, and `renders/`.
- Create: `tests/fixtures/h7-seed-bench.net`.
- Modify: `tests/circuits/drafted-kicad-round-trip.test.ts:117` `PROJECTS`, adding the bench as its own entry.
- Create: `tests/circuits/h7-seed-bench-page-notes.test.ts`, the copy of the prototype's, bound to the bench's sheets.
- Modify: `docs/schematic/verdicts.md` (the owner's words only).

Follow `.claude/skills/drawing-a-schematic/SKILL.md`: `make draught-doctor`, then `make -C boards/h7-seed-bench draw`, repair with akcli, and commit the repair (TOOLING.md step 5.5). Each page is drafted from the bench model. Where a block's net partition equals the fork's, the prototype's committed repair op-lists for that block may be **copied** into the bench's `repair/` as the starting point, never referenced in place. Each page still goes to the owner (spec ruling 10).

- [ ] **Step 1:** Draft and repair each page, reporting the verification set before and after each repair.
- [ ] **Step 2:** `bun test tests/circuits/drafted-kicad-round-trip.test.ts`. Expected: PASS, the bench included. Run `sh draughting/pages/verify.sh` per block and `verify-root.sh`: no disagreement, ERC clean.
- [ ] **Step 3:** Send each page to the owner as its own message: the render first, then only *"What is your verdict on the <block> page of the bench board?"*. Record each answer verbatim in `RECORD.md` against the page's sha256, and in `docs/schematic/verdicts.md`.
- [ ] **Step 4:** Commit each page with its record as it is approved: "h7 Seed bench board: <block> page, owner verdict recorded". Push. Task 7 starts only when every page has a verdict.

### Task 6: An enclosure-free mechanical profile in the shared tooling

The checks assume a box today:
- `layoutData` requires `box` (`tools/pcb/layout-data.ts:48-54, 103-113`);
- `layoutCheckInputs` always builds `boxRules` (`layout-check-inputs.ts:49-53`);
- `faceRoom` judges against the panel and the back plate (`height-check.ts:51-80`);
- `seedFindings` judges the Seed against the back plate (`height-pairs.ts:161-184`);
- `inputSet` binds `box` (`input-set.ts:129-140`);
- `renderBoard` draws no view without one (`render-board.ts:55-56`).

**Files:**
- Modify: `tools/pcb/layout-data.ts`, `height-rules.ts`, `height-check.ts`, `height-pairs.ts`, `volume-check.ts`, `layout-check-inputs.ts`, `run-checks-layout.ts`, `input-set.ts`, `box-view.ts`, `render-board.ts`.
- Create: `tools/pcb/face-check.ts`.
- Create: `tests/fixtures/pcb/box-profile-golden/`: before any code change, the box profile's results on two boards. (a) pt2399-core's routed fixture with `tests/fixtures/pcb/layout-checks/pt2399-layout-data.json`. (b) A scratch copy of the prototype's committed board with its layout data. Captured: `heightsFit`, `volumesClear` and `notFittedKept` findings, and `inputSet`'s role names and sha256s.
- Create: `tests/fixtures/pcb/layout-checks/bench-layout-data.json` (test figures, stated as such in that directory's NOTES).
- Test: `tests/pcb/mechanical-profile.test.ts`, `tests/pcb/face-check.test.ts`.

**Interfaces:**
- Produces:
  - `type LayoutData = BoxLayoutData | BenchLayoutData`. Both carry `volumes`, `outlines`, `heights` and `population`. `BoxLayoutData` has `box: LayoutBox` as today. `BenchLayoutData` has `bench: BenchFrame`, where `interface BenchFrame { thickness: number; tolerance: number; fittedFace: "top"; source: string }`. CR-BENCH-PROFILE-SHAPE governs which is which.
  - `interface FrameRules { undersideZ: number; tolerance: number }` and `interface EnclosureRules { inside; panelZ; lipTopZ; rimZ; backPlateZ; lipBandWidth }`, split from today's `BoxRules`.
  - `type MechanicalProfile = { kind: "box"; frame: FrameRules; enclosure: EnclosureRules } | { kind: "bench"; frame: FrameRules; fittedFace: "top" }`, from `profileRules(data: LayoutData, where: string): MechanicalProfile`.
  - `heightsFit(boardPath, rules, profile, volumes, options)` and `volumesClear(boardPath, volumes, rules, profile, options)` take the profile in place of `BoxRules`.
  - Under `bench`:
    - no face-room finding is made, and the check's detail names what was not judged: "face rooms (no enclosure, G333)";
    - pot bodies, lead over body, the Seed's bottom-side parts and every volume are judged as before, in the frame's z;
    - `throughPanel`, `openFits`, `referenceFit` and `hungBoards` must be empty or the heights refuse, naming the key ("an enclosure notion under the bench profile");
    - `heights.seed` must carry `side: "top" | "bottom"`. A top-side Seed is judged against the board's top-face parts under its plan, and has no back-plate finding.
  - `partsOnFace(boardPath: string, refs: readonly string[], face: "top"): string[]` in `face-check.ts`.
  - `layoutChecks(ctx)` returns the six box checks unchanged under `box`. Under `bench` it returns: anchors-unmoved, kept-parts, heights, volumes, `faces` (the seed-default fitted parts, every model part not in `notFitted["seed-default"]` nor in an unchosen option), policy, model-parity-drc.
  - `inputSet` binds the role `bench-frame` in place of `box` under `bench`.
  - `renderBoard` draws the bench view (outline, holes, the Seed's outline, volumes, courtyards) under `bench`.

- [ ] **Step 1:** Write `tests/fixtures/pcb/box-profile-golden/` from the unmodified code, with a committed script `tests/pcb/box-profile-golden.ts` that writes it. Commit the golden before any change: "PCB tooling: box-profile golden results before the bench profile". Push.
- [ ] **Step 2:** Write the failing tests:
  - `mechanical-profile.test.ts`, the spec's three named tests:
    - `a bench fixture with no enclosure data passes`: pt2399's routed fixture under `bench-layout-data.json`; the verdicts pass and the details name the judgements not made;
    - `a fixture with a body or access obstruction still fails`: a tall part moved under the bench Seed's plan fails heights (its bottom-side parts); a part moved into an access volume fails volumes;
    - `the box profile's results are unchanged`: equal to the golden, both boards;
  - and the refusals:
    - `layout data with both box and bench, or neither, is refused`;
    - `a bench heights record with throughPanel entries is refused`;
    - `a bench Seed record without side is refused`;
  - `face-check.test.ts`: `a fitted part on B.Cu fails the face check; an unfitted SMD codec part there passes` (Review Focus 5).

  Run them and expect FAIL.
- [ ] **Step 3:** Implement. Run the new tests and every existing `tests/pcb` test, and expect PASS with no existing test edited.
- [ ] **Step 4:** Full checks. Commit "PCB tooling: an enclosure-free mechanical profile and a face check; box results unchanged" and push.

### Task 7: The bench board populated, the Seed pair and the bench layout data

**Files:**
- Create in `drafted/h7-seed-bench/h7-seed-bench/`:
  - `h7-seed-bench.kicad_pro` with the fab standard and net classes (power nets in `Power`), as the prototype's project is held by `tools/pcb/fab-standard.ts`;
  - `h7-seed-bench.kicad_pcb`, populated by `make pcb-update` from the approved schematic;
  - `fp-lib-table` naming `h7_seed_bench`;
  - `pcb-board.json`: `basename`, `fabFloor`, `projectLibraries`, `model`, `modelBoard: "bench"`, `geometry`, `geometryBoard: "bench"`, `layoutData`, `pourSubject` (GND, 3V3_PROTO, U1);
  - `Makefile`;
  - `model-partition.json`.
- Create: `circuits/h7-seed-bench/layout/`:
  - `seed.ts`: the Seed's Rev7 geometry, transcribed with citations from `docs/h7-seed-prototype/seed-measurements.md` and its STEP figures, NOT imported;
  - `seat.ts`;
  - `heights.ts`: the entries for every footprint on the bench board, each copied with its source from the fork's `layout/heights.ts`, plus the junctions (a fitted TSW header's height, fetched), the test pads and the loops;
  - `volumes.ts`;
  - `layout-data.ts`;
  - `model-boards.ts`: as `circuits/h7-seed-prototype/layout/model-boards.ts:21-37`, partition `{ bench: every ref }`, board-only `MountingHole_3.2mm_M3`.
- Test: `tests/circuits/h7-seed-bench-seed.test.ts`, `tests/circuits/h7-seed-bench-board.test.ts`.

**Interfaces:**
- Produces:
  - `benchSocketPoses(j1: SocketPose): { J1: SocketPose; J2: SocketPose }`;
  - `checkBenchSocketPair(pair: SocketPair, where: string): void`. It refuses unless both sockets are on F.Cu, the rows are parallel and 15.24 apart, J1 pad 1 is across from J2 pad 20, and J2's row is counter-clockwise (CR-BENCH-SEED-HANDEDNESS). Each refusal names the pads' positions.
  - `BENCH_SEATED = { zPcbBottom: 8.52, zBottomParts: 6.55, source }`.
  - `benchSeedVolumes(j1: SocketPose): readonly MechanicalVolume[]`, three volumes, each permitting J1 and J2 only:
    - the Seed's body and its bottom-side parts;
    - the straight USB Type-C plug in front of the Seed's receptacle (the largest body per the USB Type-C specification, as the prototype's `straightUsbPlugVolume` cites);
    - the 2 × 5 1.27 mm cable connector over the debug header, to the cited body height.
  - `benchLayoutData(j1: SocketPose): BenchLayoutData`, with `bench: { thickness: 1.6, tolerance: 1.0, fittedFace: "top", source }` and the volumes from `benchSeedVolumes(j1)`. It is a function of the pose, so every size-dependent input comes from one place (Task 8 assembles `LAYOUT_DATA_SOURCE` from it).

- [ ] **Step 1:** Write the failing tests:
  - `h7-seed-bench-seed.test.ts`:
    - `contract pins 1 and 40 land where the Seed's own pins 1 and 40 do, plugged chip side up`;
    - `the prototype's underside handedness, moved to the top face, is refused` (Review Focus 3);
    - `rows 15.00 apart are refused`;
    - `BENCH_SEATED derives 8.52 and 6.55 from the socket's cited figures`;
    - `each volume cites a fetched source and permits only J1 and J2`;
  - `h7-seed-bench-board.test.ts`:
    - `the board agrees with the model` (`boardAgainstModel`: empty mismatch lists, every pad netted);
    - `DRC parity with the schematic is clean (unrouted)`;
    - `the fab standard holds on the .kicad_pro`;
    - `the layout data loads as the bench profile`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. `make -C drafted/h7-seed-bench/h7-seed-bench pcb-update`, then `pcb-model-check` and `pcb-model-partition`. Run the tests and expect PASS. Record CR-BENCH-FRAME and CR-BENCH-SEED-HANDEDNESS, with the handedness derivation written out step by step.
- [ ] **Step 3:** Full checks. Commit "h7 Seed bench board: board populated from its pages; the Seed pair and the bench layout data" and push.

### Task 8: Outline, mounting holes and the locked Seed pose

**Files:**
- Create: `circuits/h7-seed-bench/layout/board-geometry.ts`, `layout/outline-size.ts`.
- Test: `tests/circuits/h7-seed-bench-geometry.test.ts`.

**Interfaces:**
- Consumes: `benchSocketPoses`, `checkBenchSocketPair` (Task 7).
- Produces:
  - `OUTLINE_SIZE: { width: number; height: number; source: string }`. Until Task 10 sets it, `source` reads "provisional, for the criteria render" and the size is the search's lower bound from CR-BENCH-OUTLINE-SEARCH.
  - `benchGeometry(width: number, height: number): BoardGeometry`:
    - the rectangle outline with its origin at the top-left corner;
    - MH1-MH4 per CR-BENCH-MOUNTING, as `boardOnlyFootprints`;
    - anchors J1 and J2 at `seedPose(width, height)` (CR-BENCH-SEED-POSE), checked by `checkBenchSocketPair` before return;
    - no keep-outs other than the holes'; no cut-outs.
  - `candidateInputs(width: number, height: number): { geometry: BoardGeometry; layoutData: BenchLayoutData }`, the one source of every size-dependent input: `benchGeometry(width, height)` and `benchLayoutData(seedPose(width, height))`.
  - `BOARD_GEOMETRY_SOURCE` and `LAYOUT_DATA_SOURCE`, each `{ bench: ... }` of `candidateInputs(OUTLINE_SIZE.width, OUTLINE_SIZE.height)`.
  - `CANDIDATE_INPUTS_FOR_SIZE = { bench: candidateInputs }`, which Task 10's search reads.

- [ ] **Step 1:** Write the failing tests:
  - `the Seed's board end is flush with the right edge and its USB end faces it, at three sizes`;
  - `at each size, the Seed volumes' plan is the Seed at that size's pose`;
  - `the pair passes checkBenchSocketPair at every size`;
  - `the holes sit 5.0 from each edge`;
  - `the outline is a closed rectangle of OUTLINE_SIZE`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. `make -C drafted/h7-seed-bench/h7-seed-bench pcb-geometry`. Run the tests and expect PASS. Record CR-BENCH-SEED-POSE and CR-BENCH-MOUNTING.
- [ ] **Step 3:** Full checks. Commit "h7 Seed bench board: outline, mounting holes and the Seed pose locked" and push.

### Task 9: The bench's intent, rules and policy, reviewed and owner-approved

**Files:**
- Create in `drafted/h7-seed-bench/h7-seed-bench/`: `floorplan-intent.json`, `placement-rules.json`, `placement-policy.json`, `route-fab-floor.txt`, `APPROVAL.md`, `renders/intent.png`.

**Who:** one agent drafts, a fresh agent reviews, and the owner approves. Neither of the first two is the Task 10 agent.

**Requirements on the draft** (the reviewer checks each):
- **Placement:** G332's industry-standard practice. Parts sit near the circuit they serve; decoupling within the engine's distance of each IC; the 2 mm finger spacing (G315).
- **Junction groups** are in edge zones near the circuit each serves, with their silkscreen readable from the board's front edge. Input and expression junctions are by the input stages; outputs by the output stages; MIDI by the MIDI parts; `9V` by the power entry; controls and footswitches by their series parts.
- **J19** (USB-C) is in an edge zone with its mouth at the edge (spec ruling 4).
- **Every fitted part** is on the top face. The codec path's blocks declare their side with a reason, by room (spec ruling 6).
- **Test pads** sit beside the stage they serve; the four ground loops are spread one per quadrant.
- **The envelope** is 108 mm on the side parallel to the Eurorack panel and at most 406.4 mm deep (G335, G336), declared in the intent with its reason (CR-BENCH-OUTLINE-SEARCH reads it). The intent says which board edge faces the panel.
- **The policy** states its own pass/fail predicate, and the fab floor is PCBWay's standard as the prototype's.
- **Copied flags.** The prototype's `--no-fix-drc-settings` flags (G327) are copied only if the reviewer and owner take them for this board.
- **Reasons:** every zone, rule and severity carries a one-line reason.

- [ ] **Step 1:** Draft. Run `make -C drafted/h7-seed-bench/h7-seed-bench pcb-resolve` and `pcb-grade` on the anchored, unplaced board. Expected: the grader runs and reports.
- [ ] **Step 2:** Independent review, written to the workspace; the drafter fixes; the reviewer re-reviews to no open finding.
- [ ] **Step 3:** Render outline, holes, the locked Seed pair with its three volumes, and the intent zones as `renders/intent.png`. This is the owner's first sight of the Seed pose (spec ruling 7). Send it alone with only: *"These are the zones the placer will work to on the bench board, with the Seed where it will sit. What is your verdict?"* Record the owner's words verbatim in `APPROVAL.md` with each file's sha256 (`tools/pcb/approval-record.ts` reads it). If the owner moves the Seed, Task 8's `seedPose` changes and this step repeats.
- [ ] **Step 4:** Full checks. Commit "h7 Seed bench board: intent, rules and policy, reviewed and owner-approved" and push.

### Task 10: Size search, place and route, and the owner's verdict

**Files:**
- Create: `tools/pcb/candidate.ts`, `tools/pcb/size-search.ts`, `tools/pcb/size-search-cli.ts` (`<board-dir> --seeds 1,2,3,4`; writes `<board-dir>/size-search.json`).
- Create: `tools/pcb/layout-approval.ts`.
- Modify: `tools/pcb/run-layout.ts`. Its pre-engine half becomes `preflightLayout`, which `runLayout` calls first, so the test below runs the runner's own code and no copy of it.
- Modify: `.gitignore` (`size-search/` under a board directory).
- Modify: `circuits/h7-seed-bench/layout/outline-size.ts` (the found size and its source).
- Create in `drafted/h7-seed-bench/h7-seed-bench/`:
  - `size-search.json`;
  - `size-search-records/<W>x<H>/<seed>/run.json`;
  - `runs/<seed>/` for the shown candidates (renders and `run.json`);
  - `LAYOUT-APPROVAL.md`.
- Test: `tests/pcb/size-search.test.ts`, `tests/pcb/size-search-integration.test.ts`, `tests/pcb/layout-approval.test.ts`.

**A candidate is one coherent input bundle.** The committed runner does not apply a board's geometry. Its consumers otherwise resolve the board's own configuration:
- `verifyApproval` looks rows up by `path.relative(config.dir, file)` (`approval-record.ts:61`);
- `loadBoardGeometry` reads `BOARD_GEOMETRY_SOURCE` (`geometry-source.ts`);
- `prepareSeedInput` stages the existing board and checks its locks (`run-stage.ts`).

So every size-dependent input of a candidate comes from one (W, H) through `CANDIDATE_INPUTS_FOR_SIZE` (Task 8):
- the geometry actually written to the staged board: Edge.Cuts, the mounting holes, and the socket pair relocated and locked;
- the Seed body, USB and debug volumes, from that candidate's pose;
- all of it bound in that run's input set.

The criteria files are copied byte-identical and the approval record unchanged, beside the staged board under the same names, so `verifyApproval` matches each row by its approved name and sha256. The approval record is never edited.

**Interfaces:**
- Consumes: `runLayout(config, seeds)` (`tools/pcb/run-layout.ts`); `CANDIDATE_INPUTS_FOR_SIZE` (Task 8).
- Produces:
  - `stageCandidate(config: PcbBoardConfig, width: number, height: number, dir: string): Promise<PcbBoardConfig>`. It:
    - copies the project, rules, sheets, library tables, criteria files and `APPROVAL.md` into `dir`, byte-identical;
    - writes `candidate-inputs.json` and a `candidate-inputs.ts` exporting `BOARD_GEOMETRY_SOURCE` and `LAYOUT_DATA_SOURCE` from it;
    - writes the staged `pcb-board.json`, its criteria relative to `dir` and its `geometry` and `layoutData` naming `candidate-inputs.ts`;
    - writes the candidate's geometry onto the staged board with the `pcb-geometry` writer;
    - refuses by name a geometry module without `CANDIDATE_INPUTS_FOR_SIZE`.
  - `preflightLayout(config: PcbBoardConfig, seed: number): Promise<LayoutPreflight>`: approval verification, staging, `prepareSeedInput`, the lock check and the input set. It stops before the placement engine's call. `LayoutPreflight` carries the staged seed input path and the `InputSet`.
  - `candidateIdentity(set: InputSet): string`, the sha256 of the sorted role-to-sha256 map.
  - `outlineCandidates(lowerBound: number, panelSide: number, maxDepth: number, stepMm: number): readonly { width: number; height: number }[]`. `height` is `panelSide`; `width`, the depth, ascends in `stepMm` steps from `ceil(lowerBound / panelSide)` to the next multiple of `stepMm`, up to and including `maxDepth`; `lowerBound` is an area in mm². It refuses a `lowerBound` whose first depth already exceeds `maxDepth`, naming both figures.
  - `searchOutline(config: PcbBoardConfig, candidates, seeds: readonly number[]): Promise<readonly SizeRecord[]>`. Per candidate it stages under `<board-dir>/size-search/<W>x<H>/` with `stageCandidate`, runs `runLayout`, and stops at the first candidate with a passing run.
    - It resumes only a record whose `identity` equals the candidate's current `candidateIdentity`. A record that exists but does not match is discarded and the candidate re-run, and that is logged. A directory existing is never enough.
  - `interface SizeRecord { width; height; identity: string; seeds: readonly { seed: number; verdict: "pass" | "fail" | "refused"; failing: readonly string[] }[] }`.
  - `readLayoutApproval(file: string): LayoutApproval` and `verifyLayoutApproval(config: PcbBoardConfig, approval: LayoutApproval): readonly string[]`. The latter returns each role whose sha256 differs, `kicad-pcb`, `run.json` and the renders included.

**Why the engine is not in `bun test`.** A pinned-engine run on the prototype board ran for more than 80 minutes without finishing. So the integration test runs the real runner through every step up to the engine's own call: configuration, approval verification, staging, outline and anchor writing, locks, volumes, input-set binding and the pre-engine checks. It asserts that all of them describe the same candidate. Running the engine end to end at two sizes is a one-off nohup step (Step 2), with its records committed.

- [ ] **Step 1:** Write the failing tests:
  - `size-search-integration.test.ts`, on a scratch copy of the bench board directory at two distinct sizes, through `stageCandidate` and `preflightLayout`:
    - `the staged board's Edge.Cuts, mounting holes and locked J1/J2 are that size's`, the pair passing `checkBenchSocketPair`;
    - `the input set's anchors, keep-outs, volumes and bench-frame roles hash that size's candidate inputs, and the two sizes' identities differ`;
    - `verifyApproval passes on the staged configuration with the approval record byte-identical`;
    - `a staged criterion changed by one byte is refused by verifyApproval, naming its file`;
  - `size-search.test.ts`:
    - `candidates are 108 mm on the panel side and ascend in depth in 5 mm steps, none past 406.4 mm`;
    - `a lower bound needing more than 406.4 mm of depth is refused, naming both figures`;
    - `a geometry module without CANDIDATE_INPUTS_FOR_SIZE is refused`;
    - `the search stops at the first passing size and records every failing size's failing checks`, with the engine half of `runLayout` replaced by a stub taking a size-to-verdict table;
    - `a record whose identity does not match is re-run, not resumed`;
  - `layout-approval.test.ts`:
    - `a candidate edited after approval is refused, naming kicad-pcb`;
    - `a policy edit with the board bytes unchanged is refused, naming policy`.

  Run them and expect FAIL. Implement. Expect PASS. Commit "PCB tooling: coherent size-search candidates, layout preflight and layout approval records" and push.
- [ ] **Step 2:** Run the search: `nohup bun tools/pcb/size-search-cli.ts drafted/h7-seed-bench/h7-seed-bench --seeds 1,2,3,4 > size-search.log 2>&1 &`. It is resumable by identity. The engine must run end to end at at least two distinct sizes: if the first candidate passes, the next larger is run as well. Commit `size-search.json` and each size's `run.json` under `size-search-records/`. Set `OUTLINE_SIZE` from it with its source, and record CR-BENCH-OUTLINE-SEARCH with the figures.
- [ ] **Step 3:** At that size: `make -C drafted/h7-seed-bench/h7-seed-bench pcb-geometry`, then `pcb-run SEEDS="1 2 3 4 5 6 7 8"` (nohup). A candidate is shown only when every check passes:
  - DRC errors 0;
  - unconnected 0;
  - model mismatches 0;
  - anchors unmoved;
  - kept parts;
  - heights;
  - volumes;
  - faces;
  - the policy.

  A failing candidate is reported with its numbers. Copper is never edited.
- [ ] **Step 4:** Show the owner each passing candidate, one message each: the bench view first, then the other views, then only *"What is your verdict on this layout of the bench board?"* Every passing candidate is shown; none is ranked. Record the owner's words in `LAYOUT-APPROVAL.md` against the full input set, `run.json` and each render's sha256. Changes asked for go back through Task 9's inputs or a re-run. An owner hand-edit is recorded as theirs and re-checked; the checks report and do not refuse, and any waived requirement is named.
- [ ] **Step 5:** Full checks. Commit "h7 Seed bench board: routed candidates and the owner's verdict" and push.

### Task 11: Gerbers, gated on the recorded approval

**Files:**
- Create: `tools/pcb/fab-export.ts`, `tools/pcb/fab-export-cli.ts`.
- Modify: `make/pcb.mk`, adding the target `pcb-fab`.
- Create: `drafted/h7-seed-bench/h7-seed-bench/fab/h7-seed-bench-fab.zip` with its `MANIFEST.txt`.
- Test: `tests/pcb/fab-export.test.ts`, on pt2399-core's routed fixture staged with a fixture `LAYOUT-APPROVAL.md`.

**Interfaces:**
- Consumes: `verifyLayoutApproval` (Task 10); `layoutChecks` (Task 6).
- Produces: `exportFab(config: PcbBoardConfig): Promise<FabPackage>`. It:
  - verifies the approval **before** writing anything, and refuses with nothing written;
  - runs every check of the board's profile;
  - exports with `kicad-cli pcb export gerbers` (every copper, mask, silk and Edge.Cuts layer), `pcb export drill` (separate PTH and NPTH Excellon files) and the IPC-D-356 netlist;
  - zips to `<board-dir>/fab/<basename>-fab.zip`.

  `MANIFEST.txt` lists each file's sha256, the board's width and height in mm, and the line `100 x 100 mm price break: within` or `... exceeds by W x H`. No position file and no BOM: bare boards.

- [ ] **Step 1:** Write the failing tests:
  - `refuses a board whose sha256 differs from its approval, creating nothing`;
  - `refuses with no approval record`;
  - `refuses a .kicad_pro, policy or layout-data edit after approval with the board bytes unchanged, creating nothing`;
  - `refuses a DRC-clean policy violation`;
  - `the package lists every layer, both drill files and the netlist`;
  - `the manifest states the size against the 100 x 100 mm price break`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. Expect PASS. `make -C drafted/h7-seed-bench/h7-seed-bench pcb-fab`.
- [ ] **Step 3:** Full checks. Commit "h7 Seed bench board: fab package for the approved layout" and push.

### Task 12: Bench wiring and bring-up notes, and the execution record

**Files:**
- Create: `docs/h7-seed-bench/bring-up.md`, holding:
  - **the wiring tables**, one per junction group, generated from `OFF_BOARD` and `JUNCTIONS` (item, pad, net, the control's terminal), with both fits' tables for each control;
  - the R_PU population rule (button only);
  - the Seed's orientation in its sockets (chip side up, USB end at the right edge);
  - the USB data links' operating rule, carried from the parent spec;
  - the test pads by name;
  - the board size and the price-break line.
- Create: `tests/circuits/h7-seed-bench-bring-up.test.ts`: `the wiring tables equal OFF_BOARD`.
- Create: `docs/superpowers/plans/2026-12-07-h7-seed-bench-board-execution/README.md`, with the ledger, briefs, reports and reviews copied beside it. It says it is not findings, and that decisions.md binds.

- [ ] **Step 1:** Write the failing test. Expect FAIL. Write the notes. Expect PASS.
- [ ] **Step 2:** Full checks. Commit "h7 Seed bench board: bench wiring and bring-up notes, and the plan's execution record" and push.
