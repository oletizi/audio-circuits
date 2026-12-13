### Task 10b: KiCad symbols for every part, so the pages can be drawn

Inserted by controller ruling during execution. Task 10 found that `drawingPages()` refuses: 190 of the board's 299 parts carry no KiCad symbol, the TLC2272 and MCP6002 duals need `symbolPins`, the MIDI jacks' T/R/S pins have no pin numbers, and the SN74HC125N is modelled as one 14-pin unit while the stock 74HC125 symbol is multi-unit. No task assigned symbols. Task 11 cannot draw until this is done.

**Files:**
- Modify: `circuits/h7-seed-prototype/parts.ts` (and any parts module it re-exports), giving each `PartSpec` its symbol, and `symbolPins` where the symbol's pin numbers differ from the model's pin names.
- Modify: the blocks only where a part's model shape must change to match its symbol (for example the HC125's units). Any such change keeps connectivity identical; the existing tests prove it.
- Modify: `tests/circuits/h7-seed-prototype.test.ts`, turning the `test.failing` for `drawingPages()` into a passing test.
- Record in `docs/h7-seed-prototype/decisions.md`: one ruling per non-obvious symbol choice (a multi-unit split, a generic symbol standing for a specific part, a connector symbol whose pin numbers are mapped).

**Requirements:**
- Follow how the h7-pedal parts carry symbols (`circuits/h7-platform/pedal-parts.ts`, `pedal-rulings.ts`) and how `tools/draught/drawing-pages.ts` reads them. Reuse an existing symbol constant where the h7-pedal already has one for the same kind.
- Every symbol name is verified on disk under `/Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols`, never written from memory; the repository's symbol-name sweep test must pass.
- Every pin number mapping is read from the part's data sheet and the symbol file, and cited.
- A multi-unit symbol (dual op-amp, quad buffer) is mapped unit by unit, with the power pins where the symbol puts them.
- Unused units of a multi-unit part are drawn and tied as the model ties them.
- No change to connectivity: the board's netlist (as sets of REF.PIN sets) is identical before and after, asserted by a test that compares them.
- `drawingPages()` returns one page per block and lowers without refusal.

- [ ] Step 1: write the failing test (drawingPages lowers every page; netlist unchanged); run it; expect FAIL.
- [ ] Step 2: assign symbols and pin maps; run; expect PASS.
- [ ] Step 3: full checks: typecheck, `bun test`, verify.sh 17 PASS, `tests/circuits/drafted-kicad-round-trip.test.ts` passes.
- [ ] Step 4: commit "h7 Seed prototype: KiCad symbols for every part".
