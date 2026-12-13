Task 1 report: Multi-unit packages lower without loss (spec C6)

Status: DONE_WITH_CONCERNS (concerns at the end: one deviation from the brief's interface wording)

Commits (pushed to origin/feature/digital-pedal-platform):
- 183dd17 Multi-unit packages lower without loss (spec C6)
- 4dd49d1 TOOLING.md: record design change C6 and the measured code lines

What was built
--------------
- lib/kicad/unit-pins.ts (new): `PACKAGE_PINS = "package"`, `isMultiUnit`, `pinKey`, `symbolPinTable`.
  A component with more than one unit is numbered from `part.symbolPins[unit][pin]`, and its
  package pins from `part.symbolPins.package[pin]`. `symbolPinTable` checks the whole table once
  (it is cached per component) and refuses: no symbolPins (the message names the component and its
  units), a unit or package pin with no number, a number for a pin the model lacks, a key that is
  neither a unit nor "package", a unit named "package", and one number given to two pins.
- Key scheme: wherever a component's pins are listed by one string (`everyPin`,
  `pinNumbersFromTable`, the map `compareSheetToModel` takes), a unit pin of a multi-unit part is
  keyed `<unit>/<pin>` (e.g. "A/in+"). Package pins and every pin of a single-unit part keep their
  own names, so every existing map and table is byte-for-byte unchanged.
- lib/kicad/from-network.ts: `pinNumberFor` branches to `symbolPinTable` for multi-unit parts
  (single-unit parts keep the per-kind PIN_NUMBERS path unchanged, including opamp-buffer's
  single-unit TL072, which declares symbolPins and is still numbered by kind). `everyPin` returns
  keys. `toImportedNetlist` walks pins through `pinKey`, and so does its off-board pad-order lookup.
- tools/draught/intent-from-network.ts: the pin walk goes through `pinKey`.
- lib/kicad/sheet-agreement.ts `resolvePins`: unit pins are looked up by `pinKey`.
- tests/circuits/sheet-pin-numbers.ts `pinNumbersFor`: a multi-unit part is routed to
  `symbolPinTable` (the same table every lowering path reads). A single-unit part declaring
  symbolPins is still refused there, as before. The `soleUnitPinNames` refusal text is updated.
- lib/kicad/symbol-library.ts: `supportedUnitSymbols` is replaced by `unitSubSymbols` (every
  default-style unit, with its number) and `singleUnitSubSymbols(block, why)`. The new
  `symbolUnitPins(block)` returns `{ unit, pins }[]` in unit order. Unit 0 is an entry only when it
  carries pins. A pin number repeated within a unit or across units refuses. The flat `symbolPins`
  still refuses a multi-unit symbol and points at `symbolUnitPins`. `symbolStrokeSegments` still
  refuses, saying nothing on the drawing path needs it. The pin parsing moved into
  `readPin`/`pinsOf` with no change in behaviour. The file is 498 lines.
- tests/kicad/symbol-library-disk.ts: `installedFlattenedSymbol` and `installedSymbolUnitPins`.
- Fixture tests/fixtures/dual-opamp-board/: `dual-opamp-board.ts` contains one
  `Amplifier_Operational:TL072` (`dual_amp`, U1, mpn TL072) with both sections as unity buffers,
  v+ on VCC and v- on VEE, and a `Connector_Generic:Conn_01x06` header J1 carrying all six nets.
  copperhead refuses a one-endpoint net, so every net needs two endpoints. It exports
  `drawingIntent()`. `drafted/` holds the sheet, `RECORD.md` (test data, no verdict), and
  `repair/{replay.sh, REPLAY.md, intent.json}`.

Pin numbers, read from disk
---------------------------
Source: /Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols/Amplifier_Operational.kicad_sym.
`TL072` (line 57038) is `(extends "LM2904")`. LM2904 units: `LM2904_1_1` holds 1 output (unnamed),
2 "-", 3 "+". `LM2904_2_1` holds 5 "+", 6 "-", 7 output. `LM2904_3_1` holds 4 "V-" power_in and
8 "V+" power_in. The test reads these numbers from the installed symbol through `symbolUnitPins`,
by pin name and type, and requires the fixture's `symbolPins` to equal them. They match the
brief's expected pinout.
`OPA2197xD` (line 43697) is `(extends "NCS2325D")`, with the same three-unit layout: unit 1 is
1/2/3, unit 2 is 5/6/7, unit 3 is 4 V- and 8 V+. It was used for the mechanism only.

Fixture drafting
----------------
`make draw` cannot be pointed at a fixture directory without committing a perfboard.json there,
and the repo-wide declaration walk would then treat the fixture as a board. So I followed the
two-block fixture's precedent: replay.sh writes a perfboard.json (kind pcb, no netlist) into a
scratch `<work>/dual-opamp-board/` and runs `bun tools/cli/draw.ts`, the program `make draw` runs,
from there. It prints NO INDEPENDENT NETLIST, as C2 says it should. copperhead placed all three
TL072 units under U1 (units 1, 2 and 3). The raw draft already agrees with the model, so no akcli
repair was applied and the committed sheet is the draft. The replay checks the intent against
`repair/intent.json` and checks the sheet's sha256. I ran it into a fresh directory and it passed:
"after make draw: b345f056f147bd2552dbd2f5acecd2177ae0d9f997e72ba36e48b0b049bdfdb4", and the sheet
is byte-identical to the committed copy.
ERC on the sheet (kicad-cli sch erc, no project file) gave 0 errors and 9 warnings: 6 are
lib_symbol_issues for copperhead_power, and 3 are lib_symbol_mismatch on TL072 (flattened copy
versus the library's extends form). These are recorded in RECORD.md. The page is test data and was
not judged or sent.

Tests (tests/kicad/multi-unit.test.ts, 8 tests)
-----------------------------------------------
1. "both sections of a dual lower to distinct pins under one reference". This test:
   - checks the stock units against the fixture's table and against the brief's numbers;
   - checks that `pinNumbersFromTable` gives 8 distinct numbers keyed "A/in+" and so on;
   - checks the intent's nets (IN_A {J1.1,U1.3}, OUT_A {J1.2,U1.1,U1.2}, IN_B {J1.3,U1.5},
     OUT_B {J1.4,U1.6,U1.7}, VCC {J1.5,U1.8}, VEE {J1.6,U1.4}), with one U1 part;
   - checks that `toImportedNetlist` gives one U1 component with value TL072 and the same pins.
2. "a fresh kicad-cli export of the drafted fixture agrees with the model": componentIdentity,
   netMembership, pinIdentity and values are all empty.
3. Control, swapping A's and B's mappings: netMembership is non-empty.
4. Control, duplicating A's mapping onto B: the comparison throws (pin number "3" is given to both
   sections).
5. "a multi-unit component with no symbolPins refuses": checked through pinNumbersFromTable,
   intentFromNetwork, pinNumberFor and the Pultec pinNumbersFor. Each message names "dual_amp",
   "units A, B" and symbolPins.
6. A table missing a unit pin, numbering a pin the unit lacks, or missing the package pins refuses.
7. everyPin and the sheet-pin builder key unit pins by unit, and the two agree.
8. "symbolPins reads a 3-unit stock symbol unit by unit" (OPA2197xD), with the flat symbolPins and
   symbolStrokeSegments still refusing, each with its reason.

TDD evidence
------------
RED. I first ran `bun test tests/kicad/multi-unit.test.ts` before anything existed: the file
failed to load ("Export named 'installedSymbolUnitPins' not found"). I then added the test-side
helpers and a throwing `symbolUnitPins` stub, so that each test reports separately. The saved RED
output is .superpowers/sdd/2026-11-12-h7-pedal-pages/task-1/red.txt, 0 pass and 8 fail:
- tests 1 and 8: "symbolUnitPins is not implemented yet";
- tests 2, 3 and 4: the drafted fixture does not exist;
- tests 5 and 6: the received message was the old per-kind refusal ("pin \"v+\" has no entry in
  PIN_NUMBERS[\"opamp\"] ..."), not the multi-unit one;
- test 7: everyPin returned unkeyed names.
GREEN. After implementing, tests 1 and 5 to 8 pass. After drafting the fixture,
`bun test tests/kicad/multi-unit.test.ts` gives 8 pass, 0 fail (re-run after the commit: 8 pass).

Full verification
-----------------
- `bun run typecheck`: clean.
- `bun test`: 3165 pass, 1 fail, out of 3166 tests across 290 files. The only failure is the
  pre-existing tests/stripboard/temp-scratch.test.ts check flagging
  tests/schgen-trial/comparator-controls.test.ts. My test removes its own mkdtemp directory.
- Carrier replay (drafted/h7-platform/h7-carrier/repair/replay.sh, fresh dir): exit 0. "after 01, 02
  and 03: c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8". The sheet is
  byte-identical to the committed page, and the sym-lib-table matches.
- Module replay (drafted/h7-platform/h7-module/repair/replay.sh, fresh dir): 0 FAILED lines. Every
  block sheet is byte-identical to its committed sheet:
  power 906f4549..., interface 0cfb3dac..., clock 83f751b2..., reset_boot 00407478...,
  swd 48692365..., usb_dfu 80947ede..., id_strap 7649af43..., qspi a9578cf6...,
  vdda 7f066a9a..., sdram 0812ab02..., decoupling 8d20ff51..., mcu c3d780a2...,
  root h7-module.kicad_sch 3590b959..., and h7-module.kicad_pro 62905f75....
  The log ends "every block sheet is unchanged by the root's assembly".
- drafted/h7-platform/h7-module/repair/tools/verify-root.sh: exit 0, "every check passed".
- verify.sh (PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform): exit 0, 17 PASS.
- The fixture replay passed, as above.

Measured C6 code lines (also in TOOLING.md, "Packages with more than one unit (design change C6)")
---------------------------------------------------------------------------------------------------
The spec cited intent-from-network.ts:100-102, from-network.ts:69-72 and sheet-agreement.ts:267.

| what | at base 04ce50e | after this change |
| --- | --- | --- |
| intent pin walk | tools/draught/intent-from-network.ts:109-111 | :112-114 |
| pinNumberFor | lib/kicad/from-network.ts:69-70 | :75; multi-unit branch :76 |
| everyPin | from-network.ts:85 | :104 |
| pinNumbersFromTable | from-network.ts:97 | :116 |
| toImportedNetlist pin walk | from-network.ts:205 | :224-228 |
| resolvePins (decl, unit lookup) | lib/kicad/sheet-agreement.ts:263, :299 | :268, :304 |
| multi-unit refusal | symbol-library.ts:242, :257 | unitSubSymbols :232, singleUnitSubSymbols :259, symbolUnitPins :339 |
| Pultec builder symbolPins refusal | tests/circuits/sheet-pin-numbers.ts:149 | multi-unit routed at :151 |

Files changed
-------------
TOOLING.md; lib/kicad/unit-pins.ts (new); lib/kicad/from-network.ts; lib/kicad/sheet-agreement.ts;
lib/kicad/symbol-library.ts; tools/draught/intent-from-network.ts;
tests/circuits/sheet-pin-numbers.ts; tests/kicad/symbol-library-disk.ts;
tests/kicad/multi-unit.test.ts (new); tests/fixtures/dual-opamp-board/dual-opamp-board.ts (new);
and, all new: tests/fixtures/dual-opamp-board/drafted/{dual-opamp-board.kicad_sch, RECORD.md,
repair/replay.sh, repair/REPLAY.md, repair/intent.json}.

Concerns
--------
1. Deviation from the brief's interface wording. The brief says `symbolPins(libId)` returns
   `{ unit, pins }[]` for a multi-unit symbol "instead of refusing". The real `symbolPins` takes a
   block, not a libId, and returns a flat `SymbolPin[]`. About ten single-unit callers depend on
   that shape, and tests/circuits/h7-module-parts.test.ts depends on its /multi-unit/ refusal to
   exclude multi-unit Memory_RAM and supervisor candidates. Changing its return type would change
   all of them. Instead I added `symbolUnitPins(block)` with exactly the `{ unit: number; pins }[]`
   shape, plus a test-side `installedSymbolUnitPins(libId)`, and kept `symbolPins` refusing a
   multi-unit symbol with a message that points to `symbolUnitPins`. Task 2 should read per-unit
   pins through `installedSymbolUnitPins` / `symbolUnitPins`.
2. The `<unit>/<pin>` key is a string encoding. A package pin literally named like "A/in+" would
   collide with a unit pin's key; this refuses loudly in `symbolPinTable` rather than misnumbering.
   No part does this today.
3. Not covered: a multi-unit part that is OFF-BOARD on a perfboard. tools/guide/off-board.ts
   numbers pins by canonical name and would refuse one, loudly. This is recorded in TOOLING.md C6.
4. The fixture sheet's ERC warnings (9, no errors) are library-configuration warnings, recorded and
   not acted on, because the page is test data.
5. Pre-existing failures, not mine: temp-scratch.test.ts (as above). I did not run `make check` at
   boards/pt2399-core.
