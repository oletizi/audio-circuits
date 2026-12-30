Task 1 report: needs rules for every model kind, and the footprints PCB boards use

Status: DONE_WITH_CONCERNS
Commit: 3fdd7567 (pushed to feature/digital-pedal-platform)

WHAT WAS BUILT

- deriveNeeds accepts every ComponentKind. UNSUPPORTED_KINDS is deleted. The kind walk in
  needs.ts is an exhaustive switch over the kind union, so a kind added to the model without
  a rule is a compile error.
- needs.ts was split by responsibility:
  - tools/bom/needs.ts (194 lines): the walk, grouping, deriveNeeds, nothingToBuy.
  - tools/bom/line-input.ts (243 lines, new): the per-kind rules, each with its rating rule
    stated in the module comment.
  - tools/bom/switch-contacts.ts (68 lines, new): poles and throws.
- Rules per kind:
  - diode: part.mpn required. Its body does not tell a signal diode from a Schottky or a
    zener. Gets an axial-diode physical. minVolts is the board's highest rail, unrounded,
    compared with specs.volts (controller ruling).
  - opamp: part.mpn required; matched on specs.type (the existing TYPE_BINDING rule).
  - inductor: henries in the key and on BomLine.henries, compared with specs.henries. No
    current rating is derived, and the comment says why. A ferrite bead (part.beadImpedance
    set) refuses: it is rated by impedance, and no rule compares an impedance.
  - switch: the model has no poles/throws field; it has positions and contacts. The rule
    derives both from those:
    - poles = the most disjoint contact groups closed in any one position. A bridging
      position counts as 1 pole.
    - throws = the number of positions that close anything. ON-OFF-ON is 1P2T.
    - It refuses a position missing from contacts, and a switch that closes nothing in
      any position.
    - Poles and throws go in the key and on the line, and are compared with
      specs.poles/specs.throws.
  - photoresistor: by part type alone (part.mpn required; key value is the mpn).
    parameters.ohms is an operating point, so it is not put on the line. Added to
    TYPE_BINDING_KINDS.
  - TO-92: the pin order comes from PIN_NUMBERS for the part's OWN kind (controller
    ruling). When the circuit declares none for that kind, it refuses and names
    PIN_NUMBERS["<kind>"].
- Footprints (tools/bom/footprints.ts, 250 lines) are matched by NAME in any library; the
  library half is dropped. This applies to the existing patterns too, per the Global
  Constraint that nothing in tools/ names a footprint library. New Physical arms and
  patterns:
  - axial-diode: D_DO-35_SOD27_P<p>mm_Horizontal and D_DO-41_SOD81_P<p>mm_Horizontal.
  - radial-capacitor: C_Radial_D<d>mm_H<h>mm_P<p>mm. H is discarded because Specs has no
    height field.
  - socket-strip: PinSocket_<r>x<n>_P2.54mm_Vertical.
  - pin-header: gains rows; now <r>x<n>.
  - to220 {pins}: TO-220-<n>_{Vertical,Horizontal_TabDown,Horizontal_TabUp}.
  - test-loop: TestPoint_Loop_D<d>mm_Drill<d>mm, with part.mpn required.
  - module {footprintName}: Relay_*, Converter_DCDC_*, SW_*, Jack_*, R_LDR_*, L_Axial_*,
    with part.mpn required. The brief named only relay and DC-DC. SW_, Jack_, R_LDR_ and
    L_Axial_ were added so the switch, photoresistor and inductor rules have a footprint
    to derive from. Each is tested with a real KiCad name.
  - C_Disc now takes any suffix (e.g. _LaidDown).
- NO_PART_FOOTPRINTS, with one rule: TestPoint_THTPad_* is a "bare test pad".
  - noPartRuleFor() is exported.
  - physicalFor refuses a no-part footprint rather than classifying it.
  - deriveNeeds skips the component.
  - nothingToBuy(circuit) returns its designators grouped by footprint.
  - renderBomMarkdown takes a REQUIRED nothingToBuy list and writes a "## Nothing to buy"
    table before Totals, only when the list is non-empty. run.ts passes it in. render.ts
    and run.ts were not in the brief's file list; they were needed for "listed in BOM.md".
- fit.ts:
  - axial-diode checks its body against specs.package (lead spacing is not checked).
  - radial-capacitor checks as radial-electrolytic does.
  - to220 checks package "TO-220" and pins.
  - pin-header and socket-strip check package, rows, pins and pitch. The package tells a
    header from a socket; the rows tell a 2x02 from a 1x04.
  - module and test-loop bind specs.type whatever the line's kind (checked once).
  - henries, poles and throws are compared with equality.
- catalog.ts: Specs gains henries, rows, poles and throws, each with its evidence key
  through SPEC_KEY_LIST.
- needs-text.ts and ordering.ts gained cases for the new arms. lib/kicad/value-notation.ts
  now exports inductanceText.
- parts/pin-header-{2,3}position-2.54mm.json gained package "pin-header" and rows 1. Each
  new evidence entry restates the Samtec page title the entry already quotes ("... Header,
  N Pin, 1 Row"); no new fetch was made. Without this, the new rows and package checks
  would misfit them.
  - Verified: checkBoardBom for pt2399-core and transistor-preamp-staged returns ok:true.
  - The committed BOM.md is unchanged, because the single-row header wording was kept.

TDD EVIDENCE

RED: `bun test ./tests/bom/needs.test.ts ./tests/bom/footprints.test.ts`
  SyntaxError: Export named 'nothingToBuy' not found in module '.../tools/bom/needs.ts'.
  SyntaxError: Export named 'noPartRuleFor' not found in module '.../tools/bom/footprints.ts'.
  0 pass, 2 fail, 2 errors
RED (other test files):
  `bun test ./tests/bom/needs.test.ts ./tests/bom/footprints.test.ts ./tests/bom/fit.test.ts
  ./tests/bom/needs-text.test.ts ./tests/bom/render.test.ts`
  44 pass, 13 fail. The failures were the new fit cases (header rows/package, socket strip,
  axial diode, radial capacitor, TO-220, module/test loop, switch/inductor/photoresistor),
  the new needs-text cases, and the "Nothing to buy" render case.
GREEN: `bun test ./tests/bom/needs.test.ts ./tests/bom/footprints.test.ts`: 46 pass, 0 fail.
  `bun test ./tests/bom/ ./tests/kicad/footprint-names.test.ts`: 252 pass, 0 fail.
  `bun run typecheck`: clean (tsc --noEmit, no output).

One mid-run catch. The footprint sweep (tests/kicad/footprint-names.test.ts) reads any
`footprint: "..."` literal as a KiCad declaration, and my test literals held bare names in
a field called `footprint`. The field on the module physical and on NothingToBuy was
renamed to `footprintName`, rather than registering test literals as sweep exceptions.

UNIT TIER

`bun run test`: 4569 pass, 6 skip, 3 fail across 4578 tests. The 3 failures are the known
three: the print-pdf converter, bench-isolation, and the h7-seed-stack-controls
round-trip. The baseline was 4531 pass; the difference is the new tests. No new failure.

GUARDS

freeze-check.sh exited 0. The `git diff --cached --quiet 2cb8598c...` guard exited 0.

FILES CHANGED

tools/bom/needs.ts, tools/bom/line-input.ts (new), tools/bom/switch-contacts.ts (new),
tools/bom/footprints.ts, tools/bom/types.ts, tools/bom/fit.ts, tools/bom/catalog.ts,
tools/bom/needs-text.ts, tools/bom/ordering.ts, tools/bom/render.ts, tools/bom/run.ts,
lib/kicad/value-notation.ts, parts/pin-header-2position-2.54mm.json,
parts/pin-header-3position-2.54mm.json, tests/bom/needs.test.ts,
tests/bom/footprints.test.ts, tests/bom/fit.test.ts, tests/bom/needs-text.test.ts,
tests/bom/ordering.test.ts, tests/bom/render.test.ts. All are under 500 lines; the largest
is catalog.ts at 416.

PROBE OF THE SIX STACK BOARDS (scratch script, not committed; zero dissipation, 12 V rail)

- power, seed, audio-in and audio-out derive fully. Every footprint parses, and the bare
  pads land in nothing-to-buy.
- io and bypass REFUSE at their TO-92 ics (io_q_midi LP0701N3-G, bypass_q_byp TN0702N3-G).
  The circuit declares no PIN_NUMBERS["ic"].
- With a PIN_NUMBERS["ic"] injected for the probe, io and bypass also derive fully. That
  covers the relays, the DIP ics, the 2x02 and 1x07 headers and the diodes.

CONCERNS

1. io and bypass cannot reach a parts list as the stack stands. Following the ruling, a
   TO-92 ic needs PIN_NUMBERS["ic"]. The stack's circuit modules are under the plan 2
   freeze, and they declare none. Task 6 needs a way to supply it (perhaps beside the
   board, as Task 2 does for bomConditions), or a controller decision. Even when declared,
   these FETs' pins are named "1"/"2"/"3", so the pin order would be ["1","2","3"]. That
   says nothing about source, gate and drain, which is what a TO-92 datasheet pinout
   states.
2. The zener diodes (1N5242B, bypass D4/D6) get the same reverse-voltage rule as every
   diode: specs.volts >= the rail. For a zener, which conducts in reverse by design, this
   rule does not mean what it means for a rectifier. A 12 V zener on a 12 V rail passes or
   fails by coincidence, depending on what a researcher writes in specs.volts. I applied
   the brief's rule as stated and did not invent a zener rule. Someone should decide one.
3. A test loop's key carries its part.value, which is a net label ("connector GND 5001
   TestPoint_Loop_..."). Two identical loops with different labels would make two lines.
   The four stack loops are all "GND", so it does not bite today. This is the existing
   connector value behaviour and I did not special-case it. Task 4 sums by catalog id,
   which absorbs it at set level.
4. The switch rule compares derived poles and throws with specs.poles/specs.throws. For a
   switching jack (SW_/Jack_ module), its normal contact gives 1P1T. A researcher would
   have to state that in a jack's catalog entry, which is awkward for a jack datasheet. A
   jack whose switch is modelled with no contacts refuses outright. Neither case is on the
   six stack boards (the controls board has jacks), but both will surface when that board
   is bought.
5. Relay coil voltage (named in the design's point 2) is not derived. The model carries no
   coil parameters, and a relay is an `ic`, so its type (G6K-2P-Y-DC3, a 3 V coil) is the
   whole match.

FIX ROUND 1 (controller rulings on concerns 1-3; concerns 4 and 5 are parked in the ledger)

Commit: 077f2fea, on top of 3fdd7567, pushed.

What changed:
1. TO-92 parts of any kind other than bjt.
   - They are now a new Physical arm, `to92-by-type`. The order code (part.mpn, required,
     refused by name when absent) fixes the pinout.
   - fit.ts checks package "TO-92" and specs.type (added to TYPE_BINDING_PHYSICALS). No
     pinout is compared.
   - The bjt rule is unchanged: PIN_NUMBERS["bjt"] order is compared, and the part is
     refused when that is absent. Its refusal wording is restored to the original.
   - needs-text renders the new arm as "TO-92".
2. Zeners.
   - A diode whose part.symbol name (library dropped) matches /^D_Zener(?:_|$)/ gets no
     minVolts.
   - Every other diode keeps minVolts = rail. That includes a diode with no symbol.
   - The rule is in diodeInput's comment in tools/bom/line-input.ts.
3. Test loops.
   - packagedPartInput uses the part number as the key's value for a test-loop physical,
     never the net label.
   - The stack's power board key is now "connector 5001 TestPoint_Loop_D2.50mm_Drill1.0mm".
     It was "connector GND 5001 ...".

Tests (tests/bom/needs.test.ts, tests/bom/footprints.test.ts):
- New:
  - a TO-92 ic with no PIN_NUMBERS derives a to92-by-type line matched on type (fit is
    checked against a right and a wrong type);
  - a bjt with no PIN_NUMBERS["bjt"] still refuses;
  - a zener (Device:D_Zener and SomeLib:D_Zener_Small) has no minVolts;
  - a non-zener diode, with or without a symbol, keeps minVolts 12;
  - two loops labelled GND and VA, same footprint and part, give one line of quantity 2;
  - footprints.test: a TO-92 ic with {} PIN_NUMBERS gives to92-by-type;
  - footprints.test: a TO-92 ic with no mpn refuses naming part.mpn.
- Replaced: the two earlier TO-92-ic-by-PIN_NUMBERS tests. The every-kind test no longer
  injects PIN_NUMBERS["ic"].

RED: `bun test ./tests/bom/needs.test.ts ./tests/bom/footprints.test.ts` gave 45 pass,
6 fail:
- the every-kind test;
- TO-92 ic matched on type;
- the zener test;
- the two-loops test;
- the two footprints TO-92 ic tests.

GREEN: `bun test ./tests/bom/ ./tests/kicad/footprint-names.test.ts` gave 257 pass, 0 fail.
`bun run typecheck` was clean.

Stack probe: all six boards now derive every part, with no PIN_NUMBERS injected.
- io: 29 lines.
- bypass: 8 lines. The 1N5242B line carries no minVolts.
- power, seed, audio-in, audio-out: 14, 3, 19 and 17 lines.
- checkBoardBom still returns ok:true for pt2399-core and transistor-preamp-staged.

Unit tier (`bun run test`): 4575 pass, 6 skip, 2 fail. The failures are bench-isolation and
the h7-seed-stack-controls round-trip, both from the known three. The third known failure,
print-pdf, is a timeout and passed on this run. No new failure.

Guards: freeze-check.sh exited 0; the `git diff --cached --quiet 2cb8598c...` guard exited 0.

FIX ROUND 2 (review findings I1 and I2, task-1-review.md)

Commit: fc6b434b, on top of 077f2fea, pushed.

I1, capacitor polarity:
- Specs gains `polarised: boolean`. It is parsed by optionalBoolean, and a non-boolean is
  refused. Its evidence key is in SPEC_KEY_LIST, so evidence is required like every spec.
- fit.ts compares it on every capacitor body: CP_Radial lines need true; C_Radial and
  C_Disc lines need false. Unstated is a misfit. So the check refuses a polarised part on
  a non-polarised line, and the reverse.
- The six capacitor catalog entries gained the field, with evidence read from each
  manufacturer's datasheet (fetched 2026-12-25 and read page by page):
  - Panasonic M-A, ABA0000C1218, four ECA-1VM entries: "Aluminum Electrolytic Capacitors
    / Radial Lead Type / M-A series", with + and - leads drawn, so true.
  - Nichicon UPJ, CAT.8100M, UPJ1V220MDD: "ALUMINUM ELECTROLYTIC CAPACITORS", with + and
    - leads drawn, so true.
  - Vishay K series, 45171, K104K15X7RF53L2: "Radial Leaded Multilayer Ceramic
    Capacitors", whose Design section reads "general purpose MLCC", so false.
  - The files were edited by a script that first proved each JSON file round-trips
    byte-identical, so only the additions appear in the diff (6 files, +42/-6).
- checkBoardBom returns ok:true for pt2399-core and transistor-preamp-staged. That check
  fails on any chosen part that no longer meets its line, so every existing electrolytic
  and ceramic entry still fits, and both committed BOM.md files are unchanged.

I2, ic part type:
- packagedPartInput requires part.mpn for kind ic. The check runs before physicalFor, so
  one place covers DIP, TO-220, TO-92 and module packages.
- The line-input.ts module comment states the rule, including that an ic carrying only a
  part.value (a fuse rating) is refused too.
- All six stack boards still derive with the same line counts (power 14, seed 3, io 29,
  audio-in 19, audio-out 17, bypass 8).

Tests:
- fit.test, "polarity...": a polarised part on C_Radial and on C_Disc misfits; a bipolar
  part on CP_Radial misfits; the matching cases fit; an unstated polarity on CP_Radial
  misfits.
- fit.test: the existing C_Radial fixture now states polarised false.
- needs.test: a TO-220 ic and a DIP ic with no mpn each refuse, naming part.mpn.
- catalog.test: polarised parses as a boolean and requires evidence; a string value
  refuses; every capacitor entry in parts/ states its polarity.

RED: `bun test ./tests/bom/fit.test.ts ./tests/bom/needs.test.ts ./tests/bom/catalog.test.ts`
gave 77 pass, 4 fail. The four failures were the polarity fit test, the ic refusal test,
the polarised parse test and the every-capacitor-states-polarity test.

GREEN: `bun test ./tests/bom/ ./tests/kicad/footprint-names.test.ts` gave 261 pass, 0 fail.
`bun run typecheck` was clean.

Unit tier (`bun run test`): 4578 pass, 6 skip, 3 fail. The failures are exactly the known
three (print-pdf, bench-isolation, controls round-trip).

Guards: freeze-check.sh exited 0; the `git diff --cached --quiet 2cb8598c...` guard exited 0.
