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

