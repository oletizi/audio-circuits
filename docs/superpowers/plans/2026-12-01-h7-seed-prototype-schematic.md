# Through-hole Daisy Seed prototype: model to approved schematic, Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Model the through-hole Daisy Seed prototype as a `Network` that holds the whole physical board, prove both of its configurations with a checked population manifest, and draw its schematic pages to the owner's verdict.

**Architecture:** A new circuit, `circuits/h7-seed-prototype/`, composed with `include()` from blocks of its own. It reuses the h7-pedal's codec, codec-supply and SAI-isolation blocks unchanged, for the unfitted board-codec path, and gives their parts footprints through a map applied after the build. A population manifest names the board's two configurations, Seed default and board codec. A check derives each configuration's fitted network and asserts what the spec requires, with negative controls. The pages are drawn with the repository's existing loop (`drawingPages()`, `make draw`, `drafted/`).

**Tech Stack:** TypeScript on Bun (`bun test`, `bun run typecheck`), the `lib/model` circuit builder, KiCad 10 libraries and `kicad-cli`, copperhead and akcli through `make draw`.

**Spec:** `docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md` (approved by the owner 2026-12-01, again after review issue 36).

**Scope: this is plan 1 of 2.** The spec covers two subsystems that produce different deliverables: the circuit with its schematic, and the board layout with its fabrication files. This plan covers the first. Plan 2 brings the through-hole place-and-route tooling from `feature/pt2399-core` onto this branch and extends it with:
- panel anchors and the fixed outline;
- surface-mount pads and not-fitted parts;
- the Seed's measured connector clearances;
- gerbers.

Plan 2 also places and routes the board. It is written when this plan's part choices and footprints settle, because every layout input depends on them. Controller ruling (the owner may override).

## Global Constraints

- Read `CLAUDE.md`, `EVALUATING-DRAWINGS.md`, `TOOLING.md` and `.claude/skills/drawing-a-schematic/SKILL.md` before any task that renders.
- **Forbidden words about any drawing:** better, best, good, clean, readable, legible. No agent evaluates a drawing. Only an electrical fault may withhold one: connectivity that disagrees with the model, or an ERC error. A message carrying a drawing carries a question and nothing else, and the render goes first.
- **No circuit question to the owner without a drawing.** The owner is not an electrical engineer: explain in plain words. Open choices are settled by controller rulings, labelled "Controller ruling (the owner may override)". They are recorded in `docs/h7-seed-prototype/decisions.md`, a new file. They are **not** recorded in `docs/h7-platform/decisions.md`, whose lines are cited by number in tests.
- **Transcription:** every component, value and connection cites one of:
  - a line of the spec;
  - a `docs/h7-platform/` line;
  - a data sheet page, by document number, revision, page and table, with the URL;
  - a controller ruling.

  Nothing comes from memory. A data sheet that cannot be fetched is never stood in for: what depends on it stays open, and the record says so.
- **Every part the Seed default fits is through-hole** (spec goal 3, anti-goal 3). The board codec's path is surface-mount footprints, not fitted.
- **KiCad symbol and footprint names** are verified on disk, never written from memory:
  - symbols under `/Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols`;
  - footprints under `/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints`.
- **No change to the h7-pedal, h7-module or bring-up carrier models, pages or contract** (spec Non-goals). Shared tooling may gain a capability, with its own test. Every committed h7 page keeps its sha256.
- **Pins 16-19 connect on this board only**, as the spec's named departure. `circuits/h7-platform/module-interface.json` is not edited.
- No `any`, no `as` casts, no `@ts-ignore`. Relative imports with `.ts`. Files under 500 lines.
- No placeholder data or fallbacks outside tests. Every refusal names what is missing, where to fix it, and why it is not defaulted.
- Never type control-character escapes into a tool parameter; build them in code.
- **Shell and file rules:**
  - No `#` inside Bash heredocs or multi-line quoted arguments.
  - Write files with the Write tool, and commit with `git commit -F <file>`.
  - Never use `sed` for writes.
  - Prefer a script over a complex one-liner.
  - Use `nohup` for runs over 10 minutes.
- Commit and push after each coherent step. No AI attribution in commits. No git hooks. No PR or merge, and never ask the owner about either.
- No memory files. Pass every constraint above to every sub-agent, and tell sub-agents to write their reports to disk with the Write tool.
- **Checks stay green after every task:**
  - `bun run typecheck` is clean;
  - `bun test` shows no new failure;
  - `PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh` prints 17 `PASS`.

## Review Focus

1. **A DC step when a shunt moves.** The two outer pins of a selector at different DC levels. Expected: equal by construction. Test in Task 7 and Task 8: `selector outer pins sit at one DC level`.
2. **A level adjustment that can over-drive a codec pin.** Any trimmer setting, at either end of its travel, with full-scale input at the jack. Expected: no codec pin past its absolute maximum, for Seed Rev5, Seed Rev7 and the board codec. Test in Task 7: `no trimmer setting drives a codec input past its absolute maximum`.
3. **A surface-mount part on the Seed path.** For example an SMD resistor slipped into a level stage. Expected: the population check fails. Negative control in Task 2, and the board-level assertion in Task 10.
4. **The USB data links fitted by default.** Expected: the Seed default leaves them off (spec, "What the prototype does instead"). Test in Task 10: `Seed default leaves the USB data links off`.
5. **A load on the Seed's 3V3 pin.** The relay coils, LEDs or MIDI OUT loop fed from pin 38, which has no published rating (contract S-2). Expected: none is. Test in Task 9: `no relay, LED or MIDI OUT current is drawn from Seed pin 38`.

---

### Task 1: Footprint pad kinds, and footprints for reused blocks

**Files:**
- Create: `lib/kicad/footprint-pads.ts`
- Create: `circuits/h7-seed-prototype/footprints.ts`
- Test: `tests/kicad/footprint-pads.test.ts`, `tests/circuits/h7-seed-prototype-footprints.test.ts`

**Interfaces:**
- Produces:
  - `footprintPadKinds(fpid: string, footprintDir: string): { tht: number; smd: number }`. It reads the `.kicad_mod` named by `Library:Name` under `footprintDir`, parsing with `lib/kicad/sexpr.ts`. A pad is `thru_hole` or `np_thru_hole`, which count as tht, or `smd`. It throws naming the library or footprint when either is missing.
  - `isThroughHole(fpid: string, footprintDir: string): boolean`, true when `smd === 0` and `tht > 0`.
  - `withFootprints(network: Network, map: Readonly<Record<string, string>>): Network`. It returns a copy with `part.footprint` set for each mapped component id. It throws for an id the network does not hold, and for a component the map leaves without a footprint.

- [ ] **Step 1: Write the failing tests.** Run them against the installed library (`defaultFootprintDir(defaultKicadCli())`):
  - `Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P7.62mm_Horizontal` gives `smd 0` and `tht 2`.
  - `Package_SO:TSSOP-28_4.4x9.7mm_P0.65mm` gives `tht 0` and `smd 28`. Verify both names on disk first and use the names found.
  - An unknown library and an unknown footprint each throw a message that names it.
  - `withFootprints` throws on an unknown id, and on a component left unmapped.
- [ ] **Step 2:** Run `bun test tests/kicad/footprint-pads.test.ts tests/circuits/h7-seed-prototype-footprints.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement both files.
- [ ] **Step 4:** Run the same tests. Expected: PASS. Then run `bun run typecheck`.
- [ ] **Step 5:** Commit: "h7 Seed prototype: footprint pad kinds and a footprint map for reused blocks".

### Task 2: The population manifest and its check

**Files:**
- Create: `circuits/h7-seed-prototype/population.ts`
- Test: `tests/circuits/h7-seed-prototype-population.test.ts`

**Interfaces:**
- Consumes: Task 1 `isThroughHole`.
- Produces:
  - `type Configuration = "seed-default" | "board-codec"`.
  - `interface SelectorSetting { header: string; side: "seed" | "codec" }`.
  - `interface PopulationManifest { notFitted: Readonly<Record<Configuration, readonly string[]>>; selectors: Readonly<Record<Configuration, readonly SelectorSetting[]>>; usbLinks: Readonly<Record<Configuration, "fitted" | "off">> }`.
  - `fittedNetwork(network: Network, manifest: PopulationManifest, config: Configuration): Network`. It removes the not-fitted components, and joins each selector's centre pin to the pin of the side its setting names. It throws on a manifest id the network lacks.
  - `populationFindings(network: Network, manifest: PopulationManifest, footprintDir: string, paths: AudioPaths): string[]`. An empty result is a pass.
  - `interface AudioPaths { seed: readonly PathSpec[]; codec: readonly PathSpec[] }` and `interface PathSpec { from: string; to: string }`, given as net names. Connectivity is traced through fitted two-terminal parts and op-amp units, using the model's own graph.

What `populationFindings` asserts (spec, "The model is the whole physical board"):
- In seed-default, every fitted part is through-hole.
- In seed-default, every `seed` path is connected.
- In board-codec, every `codec` path is connected.
- In both configurations, no net carries two codec outputs.
- A not-fitted part is still in the network, so it is on the board.

- [ ] **Step 1: Write the failing tests** on a small fixture network built in the test: two sources, one selector header, one SMD and one THT resistor.
  - The positive case passes.
  - Negative control: an SMD resistor fitted on the seed path, reported naming its id.
  - Negative control: a manifest naming a not-fitted id that is not on the board throws.
  - Negative control: a codec-path footprint wired to the wrong net breaks the codec path, reported naming the path.
  - Negative control: both selector sides joined at once, reported as two codec outputs on one net.
- [ ] **Step 2:** Run `bun test tests/circuits/h7-seed-prototype-population.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the same test. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: population manifest and check, with negative controls".

### Task 3: The interface check learns the prototype

**Files:**
- Modify: `circuits/h7-platform/interface-check.ts`, adding `"prototype"` to `BoardKind` and handling it in `checkPin`
- Modify: `circuits/h7-platform/socket-pads.ts`, accepting `"prototype"`
- Test: `tests/circuits/h7-interface-check.test.ts`, adding cases

**Rule** (spec, "The contract"): on `"prototype"`, every non-reserved pin is checked as on `"pedal"`. Reserved pins 16, 17, 18 and 19 must sit on the nets `SEED_AUDIO_IN_L`, `SEED_AUDIO_IN_R`, `SEED_AUDIO_OUT_L` and `SEED_AUDIO_OUT_R`. Export them as `PROTOTYPE_RESERVED_NETS: Readonly<Record<number, string>>` from `interface-check.ts`. `"pedal"` and `"module"` are unchanged: a reserved pin connected there is still reported.

- [ ] **Step 1: Write the failing tests.**
  - A prototype fixture with pins 16-19 on those nets passes.
  - Pin 16 on another net is reported, naming the expected net.
  - The existing "reserved pin connected on the pedal is reported" test still passes unchanged.
- [ ] **Step 2:** Run `bun test tests/circuits/h7-interface-check.test.ts`. Expected: the new cases FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the same test, then `bun test tests/circuits/h7-`, then `verify.sh`. Expected: PASS, and 17 `PASS`.
- [ ] **Step 5:** Commit: "h7 interface check: a prototype board kind, with pins 16-19 on named Seed-audio nets".

### Task 4: Part choices: through-hole parts and the codec path's footprints

**Files:**
- Create: `circuits/h7-seed-prototype/parts.ts`
- Create: `docs/h7-seed-prototype/decisions.md`
- Test: `tests/circuits/h7-seed-prototype-parts.test.ts`

Use the `part-researcher` agent for orderable parts.

**Through-hole parts to choose.** Each is named against the full-design part it replaces, as the spec's "What is left to the builder" asks.

| Function | Full-design part | Requirement |
| --- | --- | --- |
| Op-amps, the common and Seed-side stages | OPA1688 (SMD) | through-hole dual, rail-to-rail where the stage needs it |
| Relays | G6K-2F-Y (`pedal-parts.ts:132`) | through-hole DPDT; coil voltage matched to the coil supply ruling |
| Relay driver | AO3400A | through-hole N-MOSFET or BJT, with a flyback diode |
| Footswitch | Schurter LSH (SMD) | 6 × 6 through-hole tact switch (spec Decisions) |
| LED switch | AO3401A / 2N7002 | through-hole |
| MIDI IN opto, MIDI OUT driver | full design (`midi-i2c.ts`) | through-hole |
| MIDI jacks | none named | 3.5 mm TRS, through-hole (owner: Type A) |
| USB-C | `USB_C_RECEPTACLE` | through-hole, USB 2.0 |
| DC jack | `DC_JACK` | through-hole |
| Seed sockets | `MODULE_SOCKET` | 2 × (1 × 20) female, 2.54 mm, through-hole |
| Selector headers | none | 1 × 3, 2.54 mm, with shunts |
| USB data links | none | 2 × 2, 2.54 mm, with shunts |
| Spare header | none | 1 × 7, 2.54 mm: SPARE1-5 and I²C |
| Supply regulators | TPS62933F buck (SMD) | through-hole linear or module (Task 5) |
| Reverse-polarity diode | none | through-hole |
| Expression-network parts | LM66100 and others | through-hole substitutes |

Kept parts: RV16AF-41, TC-6610 if it is through-hole (check its footprint), WP7113ID, NMJ6HCD2.

**Codec-path footprints, not fitted.** Give every part of `codecBlock`, `codecSupBlock` and `saiIsoBlock`, and of the codec path's supply, ADC driver and difference amplifier (Task 6), a KiCad footprint. Each must match its data sheet's package, and each name is verified on disk.

**The oscillator.** Look for a through-hole 12.288 MHz 3.3 V oscillator that can stand in for the SG-210STF. If one exists and matches its data sheet's output and supply, its footprint goes beside the leadless one, as a second unfitted part on the same nets. The spec makes this the builder's to find. Record what was found either way.

**What `parts.ts` exports:**
- one `PartSpec` per through-hole part, with `footprint` and `mpn`;
- `CODEC_PATH_FOOTPRINTS: Readonly<Record<string, string>>`, keyed by component id within its block.

- [ ] **Step 1: Write the failing test.**
  - Every `PartSpec` in `parts.ts` has a footprint, and `isThroughHole` holds for each.
  - Every value in `CODEC_PATH_FOOTPRINTS` resolves with `footprintPadKinds`.
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Research and rule. For each choice, record one entry in `docs/h7-seed-prototype/decisions.md`, labelled "Controller ruling (the owner may override)". The entry names:
  - the replaced part;
  - the data sheet: number, revision, page and URL;
  - the footprint name as found on disk;
  - one orderable source.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: through-hole part choices and codec-path footprints".

### Task 5: Power entry and supplies

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/power.ts`
- Test: `tests/circuits/h7-seed-prototype-power.test.ts`

**Interfaces:**
- Produces: `powerBlock(): Network`, with ports `VIN_9V`, `VIN_MOD`, `V_COIL`, `V_LED`, `V_MIDI`, `VA_PROTO`, `VMID_PROTO`, `GND`.
- `VA_PROTO` and `VMID_PROTO` are the through-hole analog stages' supply and mid-rail.

**Requirements:**
- J_DC, with a series reverse-polarity diode, feeds `VIN_MOD`, the Seed's VIN, at 9 V (contract S-1).
- `V_COIL`, `V_LED` and `V_MIDI` come from a through-hole regulator on `VIN_9V`, never from Seed pin 38 (spec, "Left to the builder"; S-2).
- `VA_PROTO` and `VMID_PROTO` supply the common audio stages.
- The rail values come from Task 4's part choices and are each recorded as a ruling, with the current budget computed in the test from the parts' data-sheet figures.

- [ ] **Step 1: Write the failing test.**
  - Every port is present.
  - The diode sits in series between J_DC and `VIN_MOD`.
  - The budget is under each regulator's rated current, with the 1.5× rule (`architecture.md`, allocation rule).
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Implement, with provenance on each part.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: power entry and supplies".

### Task 6: The board codec's path, unfitted

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/codec-path.ts`
- Test: `tests/circuits/h7-seed-prototype-codec-path.test.ts`

**Interfaces:**
- Consumes:
  - `codecBlock`, `codecSupBlock` and `saiIsoBlock` (`circuits/h7-platform/pedal/`), unchanged;
  - Task 1 `withFootprints`;
  - Task 4 `CODEC_PATH_FOOTPRINTS`.
- Produces: `codecPathBlock(): Network`. Ports:
  - `CODEC_IN_L`, `CODEC_IN_R`: the ADC driver's inputs, the codec side of the input selectors;
  - `CODEC_OUT_L`, `CODEC_OUT_R`: the difference amplifiers' outputs, the codec side of the output selectors;
  - the four contract SAI nets;
  - `3V3_D`, `VIN_9V`, `GND`.

**Requirements:**
- The codec's supply chain is included: the 5V_A source the codec block needs, from `VIN_9V`.
- `PF_TRIP`, which the prototype has no supervisor for, is tied to its inactive level. That is a ruling, citing `codec-sup.ts`'s use of it.
- The ADC driver is transcribed from `analog.md` §6.
- Each difference amplifier is transcribed from `analog.md` §7.1, with these values verbatim and cited: R1 = R2 = 20.0 kΩ, R_F = R_G = 19.1 kΩ, C_F = C_G = 47 pF, and the inverting leg from VOUT+.
- Its output is the codec side of the output selector. §7.3-7.4's DC block and output network belong to the common stage (Task 8), not here.

- [ ] **Step 1: Write the failing test.**
  - VOUTL+ reaches the inverting input of the left difference amplifier, and VOUTL− its non-inverting input.
  - Every component has a footprint.
  - None is through-hole-only: these parts are SMD by package.
  - The reused blocks' part ids appear unchanged under their include prefix.
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: the board codec's path, footprinted and unfitted".

### Task 7: Audio input: common stage, selectors, Seed level stages

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/audio-in.ts`
- Create: `circuits/h7-seed-prototype/levels.ts`
- Test: `tests/circuits/h7-seed-prototype-audio-in.test.ts`

**Interfaces:**
- Produces:
  - `audioInBlock(): Network`. Ports: `FX_IN_L`, `FX_IN_R`, `CODEC_IN_L`, `CODEC_IN_R`, `SEED_AUDIO_IN_L`, `SEED_AUDIO_IN_R`, `VA_PROTO`, `VMID_PROTO`, `GND`.
  - Selector header ids `sel_in_l` and `sel_in_r`. Pin 1 is the Seed side, pin 2 the centre (the common stage's output), pin 3 the codec side.
- `levels.ts` exports:
  - `CODEC_FULL_SCALE: Readonly<Record<"seed-rev5" | "seed-rev7" | "board", { inVpp: number; outVpp: number; source: string }>>`;
  - `stageGain(network: Network, from: string, to: string, trim: number): number`, a nodal solution at 1 kHz, with `trim` from 0 to 1 over the trimmer's travel.

**Requirements** (spec, "What each selector pin carries" and "Levels and polarity"):
- The common stage takes the jack's full scale of 7.63 Vp-p (`analog.md` §6.5).
- The codec side reaches the board codec's full scale (`analog.md` §6.1: 0.6 VCC).
- The Seed side, through a trimmer, reaches each Seed revision's full scale.
- Data sources:
  - WM8731 full scale from its data sheet (Cirrus Logic);
  - PCM3060 from SLAS533B;
  - the Seed's own input network from `SCH-R5` sheet 4.

  Rev7's onboard network is unpublished (contract S-11, "U"). Its entry says so, and the trimmer range covers Rev5's network with a ruled margin. It is marked for measurement at bring-up.
- Both outer pins of a selector sit at the same DC level.

- [ ] **Step 1: Write the failing tests:**
  - `selector outer pins sit at one DC level`;
  - `full scale at the jack reaches each codec's full scale within the trimmer's range` (for each of seed-rev5, seed-rev7 and board, some trim in [0, 1] gives full scale within 0.5 dB);
  - `no trimmer setting drives a codec input past its absolute maximum` (trim 0 and trim 1, 7.63 Vp-p at the jack, each codec's absolute maximum from its data sheet);
  - polarity: the inversions counted from the jack to each codec side.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement, recording each value's derivation as a ruling or citation.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: audio input stages and selectors".

### Task 8: Audio output: Seed level stages, selectors, common stage, relays

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/audio-out.ts`
- Create: `circuits/h7-seed-prototype/blocks/bypass.ts`
- Test: `tests/circuits/h7-seed-prototype-audio-out.test.ts`

**Interfaces:**
- Produces:
  - `audioOutBlock(): Network`. Ports: `SEED_AUDIO_OUT_L`, `SEED_AUDIO_OUT_R`, `CODEC_OUT_L`, `CODEC_OUT_R`, `FX_OUT_L`, `FX_OUT_R`, `VA_PROTO`, `VMID_PROTO`, `GND`. Selector ids `sel_out_l` and `sel_out_r`, with the same pin order as Task 7.
  - `bypassBlock(): Network`. Ports: jacks J_IN_L, J_IN_R, J_OUT_L and J_OUT_R inside; `FX_IN_L`, `FX_IN_R`, `FX_OUT_L`, `FX_OUT_R`, `RELAY_EN` (contract), `V_COIL`, `GND`.

**Requirements:**
- The common stage carries `analog.md` §7.3-7.4: C_DC 22 µF, R_B 100 kΩ, R_S 100 Ω and C_O 220 pF, cited, with through-hole parts per Task 4.
- The Seed side has a trimmer stage. Its gain makes each Seed revision's full scale give the full design's output level (`analog.md` §7.2, 7.59 Vp-p into 10 kΩ) within the trimmer's range.
- The bypass wiring follows `analog.md` §8: coils off means each input jack is wired to its output jack.
- Polarity per path is counted. Where the Seed path inverts once, `docs/h7-seed-prototype/firmware-notes.md` says the Seed path's samples are negated.

- [ ] **Step 1: Write the failing tests:**
  - `selector outer pins sit at one DC level`;
  - the level reach for seed-rev5, seed-rev7 and board;
  - bypass continuity with the coils off;
  - polarity matches the firmware note.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: audio output stages, selectors and bypass relays".

### Task 9: Controls, footswitches, LEDs, expression, HW_REV, MIDI, USB, spares, Seed sockets

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/panel.ts` (controls, footswitches, LEDs)
- Create: `circuits/h7-seed-prototype/blocks/io.ts` (expression, HW_REV, MIDI, USB, spares)
- Create: `circuits/h7-seed-prototype/blocks/seed.ts` (sockets, from `socketPads("prototype")`)
- Test: `tests/circuits/h7-seed-prototype-panel-io.test.ts`

**Requirements** (spec, "Per function" table):
- Each function sits on the contract pin the table names, using `contractNet()` for contract signals.
- Control positions carry both the pot and the button footprint, as EC-CONTROL-POSITIONS. Reuse `controlPositionNets(n)` and `CONTROL_POSITION` (`pedal-rulings.ts`).
- Footswitch series resistance is as in S-5. Each footswitch sits on its own small hung board (spec, "Outline"). It reaches the main board through the connection `FOOTSWITCH_CONNECTION` rules (`pedal-rulings.ts:214`), in through-hole parts. Both hung boards are in the model, as parts of the `panel` block.
- MIDI uses the full design's circuits with Task 4's through-hole substitutes, on two TRS Type A jacks.
- USB-C goes to pins 36/37 through a 2 × 2 data-link header `usb_links`. Pin 11 USB_EN_N drives nothing, and that is noted on the page.
- HW_REV has a divider value the full design does not use (a ruling, citing `HW_REV_STRAP`).
- The spare header carries SPARE1-5 and the two I²C pins.
- GND pins 20 and 40 are joined (S-4).

- [ ] **Step 1: Write the failing tests:**
  - every contract signal the table names reaches its function;
  - `no relay, LED or MIDI OUT current is drawn from Seed pin 38`: trace each LED anode, relay coil and MIDI OUT loop to its supply net, and assert it is not the pin-38 net;
  - `usb_links` lies in series on both data lines.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: panel, I/O and Seed sockets".

### Task 10: The board

**Files:**
- Create: `circuits/h7-seed-prototype/board.ts`
- Create: `circuits/h7-seed-prototype/manifest.ts`
- Create: `boards/h7-seed-prototype/perfboard.json`
- Create: `boards/h7-seed-prototype/Makefile`, following `boards/h7-pedal/`
- Test: `tests/circuits/h7-seed-prototype-board.test.ts`

**Interfaces:**
- Produces:
  - `h7SeedPrototype(): Network`, composing every block with `include()`, each port bound to the root net of its own name;
  - `DESIGNATORS`, `PIN_NUMBERS` and `PAGE_GROUPS`, one page per block;
  - `drawingPages()`, which is `drawingPagesFromNetwork(...)`;
  - `MANIFEST: PopulationManifest`:
    - seed-default: the whole codec path not fitted, every selector on `seed`, `usbLinks` `"off"`;
    - board-codec: nothing in the codec path left off, every selector on `codec`, `usbLinks` `"off"`;
  - `AUDIO_PATHS`, each jack to each side.

- [ ] **Step 1: Write the failing tests:**
  - `populationFindings(h7SeedPrototype(), MANIFEST, dir, AUDIO_PATHS)` is empty;
  - `checkInterface(h7SeedPrototype(), "prototype", sockets).mismatches` is empty;
  - `Seed default leaves the USB data links off`;
  - every component has a footprint;
  - `drawingPages()` returns one page per block.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests, then `bun test`, `bun run typecheck` and `verify.sh`. Expected: PASS, and 17 `PASS`.
- [ ] **Step 5:** Commit: "h7 Seed prototype: the board, its manifest, and its drawing pages".

### Task 11: Draw the pages, one owner verdict per page

**Files:**
- Create: `drafted/h7-seed-prototype/h7-seed-prototype/`, holding the pages, `RECORD.md` and `repair/`

Follow `.claude/skills/drawing-a-schematic/SKILL.md`:
- `make draught-doctor`, then `make -C boards/h7-seed-prototype draw`;
- repair with akcli;
- commit the repair (step 5.5).

Each page goes to the owner as its own message: the render first, then only a question. The owner's words are recorded verbatim in `RECORD.md` and in `docs/schematic/verdicts.md`. A page whose connectivity disagrees with the model, or that fails ERC, is fixed before it is sent. Nothing else withholds a page.

- [ ] **Step 1:** Draft and repair each page, reporting the verification set before and after.
- [ ] **Step 2:** Run `bun test tests/circuits/drafted-kicad-round-trip.test.ts` with the new board registered. Expected: PASS.
- [ ] **Step 3:** Send each page to the owner; record each verdict verbatim.
- [ ] **Step 4:** Commit each page with its `RECORD.md`, its sha256 and the owner's verdict.

### Task 12: Assembly and bring-up notes, and the execution record

**Files:**
- Create: `docs/h7-seed-prototype/bring-up.md`
- Create: `docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic-execution/README.md`

**`bring-up.md` carries:**
- the shunt positions for each configuration;
- the USB operating rule, verbatim from the spec: USB data links off, or the cable unplugged, before reset or bootloader entry and while the ROM or Daisy bootloader runs; joined only once the owner's application runs;
- ST-Link as the expected load path;
- the Seed's USB reached from the underside;
- the trimmer settings for each Seed revision;
- the Rev7 level measurement to make at first power.

- [ ] **Step 1:** Write both files. The execution record says it is not findings, and that the rulings in `docs/h7-seed-prototype/decisions.md` bind.
- [ ] **Step 2:** Run `bun test`, `bun run typecheck` and `verify.sh`. Expected: green, and 17 `PASS`.
- [ ] **Step 3:** Commit: "h7 Seed prototype: bring-up notes and the plan's execution record".
