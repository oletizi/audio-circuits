### Task 2: Panel-mount substitutions

**Files:**
- Create: `circuits/h7-seed-stack/panel-parts.ts`, footprints under `circuits/h7-seed-stack/footprints.pretty/` only
  where no KiCad library footprint matches the chosen part
- Modify: `circuits/h7-seed-stack/stack.ts` (apply the table), `docs/h7-seed-stack/decisions.md`
- Test: `tests/circuits/h7-seed-stack-panel-parts.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface PanelSubstitution {
    readonly benchMpn: string          // the part it replaces, as circuits/h7-seed-bench/parts.ts names it
    readonly mpn: string
    readonly footprint: string         // "Library:Name", resolvable on disk
    readonly symbol: string
    readonly source: string            // data sheet, revision and page for the mounting and pinout
    readonly differsFromPedal: string  // plain words; "" is refused
  }
  export const PANEL_SUBSTITUTIONS: readonly PanelSubstitution[]
  export function applySubstitutions(network: Network, table: readonly PanelSubstitution[]): Network
  ```

The parts to cover are every panel part of the bench rig: the audio and expression jacks (NMJ6HCD2), the DC jack
(PJ-057AH), the MIDI jacks (SJ1-3523N), the USB-C socket (USB4085-GF-A), the control pots (PTV09A-6 B10K), the control
and footswitch buttons, and the LEDs. The criterion for each: it mounts through an aluminium panel with a nut (or, for
an LED, a bezel or leg length stated) onto a board parallel to the panel; same pin functions as the bench part. The
choice is evidence-backed: the data sheet is read, cited by page, and the footprint read from disk.

- [ ] **Step 1: Write the failing tests:**
  - `"every panel part of the bench rig is covered or named as already panel-mount"`: the set of MPNs of every bench
    off-board item's fitted parts (`OFF_BOARD`, both fits of each control position), plus every `panel`-block part a
    person reaches through the panel (the LEDs), equals `PANEL_SUBSTITUTIONS.map(s => s.benchMpn)` plus an exported
    `ALREADY_PANEL_MOUNT` list, each entry of which carries its own source. (This task does not use Task 3's
    ownership.)
  - `"a substitution changes form, not the circuit, for every fit"`: `canonicalNetwork(h7SeedStack(fits))` equals the
    canonical bench rig less junctions for all 64 (Task 1's test, still passing with the table applied).
  - `"every substitution's footprint resolves on disk and has a pad for every pin the part uses"`.
  - `"a substitution with an empty differsFromPedal or source refuses"`; `"a substitution naming an MPN not in the
    network refuses"` (negative controls on `applySubstitutions`).
- [ ] **Step 2: Run** the test. Expected: FAIL.
- [ ] **Step 3: Research and record the parts, then implement `applySubstitutions`.** One decisions.md entry per
  substitution: what was chosen, the page that shows it panel-mounts and its pinout, and how it differs from the final
  pedal's part.
- [ ] **Step 4: Run** the tests and `bun run typecheck`. Expected: PASS, clean.
- [ ] **Step 5: Commit.**

