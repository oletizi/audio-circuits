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

