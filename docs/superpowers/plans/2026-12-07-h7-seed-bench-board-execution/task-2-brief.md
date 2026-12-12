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

