### Task 1: Multi-unit packages lower without loss (spec C6)

**Files:**
- Modify:
  - `lib/kicad/symbol-library.ts`: the multi-unit refusal at `supportedUnitSymbols` (:242-272);
  - `lib/kicad/from-network.ts` (`pinNumberFor`, `everyPin`, `pinNumbersFromTable`, `toImportedNetlist`);
  - `tools/draught/intent-from-network.ts` (:109-111);
  - `lib/kicad/sheet-agreement.ts` (`resolvePins`, :263-306);
  - `tests/circuits/sheet-pin-numbers.ts` (:149-151).
- Create: `tests/fixtures/dual-opamp-board/`, a minimal board: one dual op-amp with both sections, each wired as a buffer, plus its supplies.
- Test: `tests/kicad/multi-unit.test.ts`

**Interfaces:**
- Produces: `PartSpec.symbolPins` (`lib/model/types.ts:69-70`, keyed by unit name) is read by every lowering path. A unit's canonical pin resolves through `symbolPins[unit][pin]`, and a package pin through `symbolPins["package"]` (or the key the code already uses; read the type). A multi-unit component without `symbolPins` refuses, naming the component and its units.
- Produces: `symbolPins(libId)` returns each unit's pins for a multi-unit symbol, as `{ unit: number; pins: … }[]`, instead of refusing. `symbolStrokeSegments` stays refusing, because nothing on the drawing path needs it; say so in its refusal.
- The citations in the spec drifted. This task's commit records the measured lines in `TOOLING.md` under C6.

- [ ] **Step 1: Write the failing tests:**
  - `"both sections of a dual lower to distinct pins under one reference"`: A's `in+` → 3, `in-` → 2, `out` → 1; B's `in+` → 5, `in-` → 6, `out` → 7; `v+` → 8, `v-` → 4. Take these numbers from the stock symbol's units, read on disk, not from this line;
  - `"a fresh kicad-cli export of the drafted fixture agrees with the model"`, via `registerDraftedProjectTests` or the single-sheet round trip the carrier uses;
  - **control:** swapping A's and B's mapping fails;
  - **control:** duplicating A's mapping onto B fails;
  - `"a multi-unit component with no symbolPins refuses"`;
  - `"symbolPins reads a 3-unit stock symbol unit by unit"`, on the stand-in Task 2 will check. Use `Amplifier_Operational:OPA2197xD` for the mechanism only. Its fitness as the OPA1688's symbol is Task 2's question.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement.** Make the lookup unit-aware through `symbolPins`. Single-unit parts keep the per-kind `PIN_NUMBERS` path unchanged.
- [ ] **Step 4: Verify.**
  - The whole suite and typecheck pass.
  - The carrier and every module page reach their sha256 under replay.
  - Draft the fixture with `make draw` and repair it. Commit it under `tests/fixtures/dual-opamp-board/`, with its replay.
  - Record C6 in `TOOLING.md`.
  - Commit and push.

