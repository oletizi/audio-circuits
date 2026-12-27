Task 1 review: needs rules for every model kind and PCB footprints
Range 10d1fad8..077f2fea (3fdd7567 + fix round 077f2fea)

SPEC COMPLIANCE: ✅ (with two rule holes below that the brief did not name but that are
correctness defects in the rules it asked for)

Brief items, each checked against the diff:
- deriveNeeds accepts every ComponentKind; UNSUPPORTED_KINDS deleted. The walk in
  tools/bom/needs.ts:2323-2374 ends in a switch with no default and a non-undefined return
  type, so a new kind left unhandled is TS2366 ("lacks ending return statement") - the
  "compile error" claim holds.
- New Physical arms (types.ts:2770-2801): axial-diode, radial-capacitor, socket-strip,
  pin-header.rows, to220, test-loop, module - all present. to92 "for any packaged kind" is
  delivered as to92-by-type per the controller ruling.
- C_Disc any suffix, any library (footprints.ts:1465). Matches the brief literally.
- NO_PART_FOOTPRINTS + nothingToBuy + BOM.md "Nothing to buy" section: present and tested
  (render.test, needs.test).
- Every footprint in the brief's inventory has a parse test in tests/bom/footprints.test.ts,
  each with a near-miss that refuses.
- Inductor henries in key, no current rating, stated in the rule comment (line-input.ts
  module comment). Switch poles/throws from the model (switch-contacts.ts).
- Diode reverse voltage = rail, unrounded (line-input.ts diodeInput; test at needs.test
  "13.5", not 25).

Controller rulings:
- Diode volts unrounded: ✅.
- D_Zener family by symbol NAME, no rail rule; no symbol keeps the rail rule: ✅
  (line-input.ts ZENER_SYMBOL /^D_Zener(?:_|$)/, library stripped; tests cover Device:D_Zener,
  SomeLib:D_Zener_Small, Diode:1N4148 and undefined).
- TO-92 non-bjt matched on type, no pinout; bjt rule and its refusal wording unchanged: ✅
  (footprints.ts physicalFor TO92 branch; fit.ts to92-by-type checks package + type only;
  needs.test "a bjt with no PIN_NUMBERS["bjt"] still refuses").
- Test-loop key excludes net label: ✅ (packagedPartInput; two-loops-one-line test).
- Parked items (switching jacks under the switch rule, relay coil voltage): not built. ✅

The three named scope extensions:
1. Module patterns SW_, Jack_, R_LDR_, L_Axial_. SW_, R_LDR_ and L_Axial_ are justified: the
   brief demands that switch, photoresistor and inductor each derive a line, which needs a
   footprint for each. Jack_ is not needed by any brief item and edges into the parked
   switching-jack question (Minor 1).
2. render.ts / run.ts: justified - "listed in BOM.md under nothing to buy" cannot be met
   otherwise. Making nothingToBuy a REQUIRED render input is the right call (an omitted list
   would silently drop parts).
3. parts/pin-header-{2,3}position JSON gaining package + rows: justified - forced by the new
   package/rows checks, which would otherwise misfit the two committed boards. Evidence is a
   restatement of the already-quoted page title, marked "no new fetch"; acceptable. I checked
   that these are the only catalog entries carrying pin/pitch specs for a header line (grep of
   parts/*.json for "pins"/"pitchMm": the other hits are a DIP ic, a stripboard and two
   sockets used as extras), and only two boards have a bom.json; the report verified both.
   Also implicit: dropping the library half from the pre-existing patterns, required by the
   Global Constraint. Justified.

FINDINGS

Critical: none.

Important

I1. tools/bom/fit.ts:1305-1317 (+ footprints.ts RADIAL_CAPACITOR, types.ts radial-capacitor)
    - a POLARISED electrolytic fits a NON-polarised radial line. The radial-capacitor arm is
    checked exactly as radial-electrolytic is: farads, minVolts, diameterMm <= D,
    leadSpacingMm == P. A plain CP electrolytic catalog entry states exactly those four specs,
    so it passes misfits() for a C_Radial line with no misfit. The capacitor's part number
    (e.g. UES1H100MPM, a bipolar) is not type-binding for a passive, so nothing else catches
    it. The whole reason the footprint is C_Radial rather than CP_Radial is that the position
    needs a non-polarised part (AC coupling / reverse bias), so this is the "rule lets a part
    fit that should not" case, and it is electrical, not cosmetic. needs-text saying
    "non-polarised radial" helps a human but fit.ts is the gate. The brief permits a Specs
    field "where a rule compares one" - e.g. a polarity spec (or a package value such as
    "radial-bipolar") with an evidence key, compared for this arm, a missing one being a
    misfit ("not stated"). The disc arm has the same latent hole (pre-existing); the radial
    arm is where a CP part is a drop-in by every stated dimension. If the controller prefers
    to park this, it needs a comment beside the arm saying polarity is unchecked.

I2. tools/bom/footprints.ts:1646-1647 and line-input.ts packagedPartInput - a TO-220 ic with
    no part.mpn fits ANY 3-pin TO-220 part. to220 does not call requireNamedPart, and
    packagedPartInput requires an mpn only for opamp. valueFor falls back to the symbol name
    (lib/kicad/value-notation.ts:334-337, checked), so an ic on Package_TO_SOT_THT:TO-220-3_*
    with a symbol and no mpn derives a line with partType undefined; fit.ts checkEqual skips
    "type" when needed is undefined, leaving only package "TO-220" and pins 3 - a regulator
    line would accept a MOSFET. This contradicts the principle the change itself states for
    module/test-loop/to92-by-type ("a footprint that fixes no part by itself: the circuit must
    name one"). The same hole exists for a DIP ic (pre-existing), and the op-amp got
    requiredPartType for exactly this reason. Fix: requiredPartType for kind "ic" in
    packagedPartInput (covers DIP, TO-220, TO-92, module in one place), with a refusal test
    on a TO-220 ic. Not biting on the stack (its TO-220 names LM2940CT-12/NOPB), which is why
    it should be closed now rather than found at the next board.

Minor

M1. footprints.ts:1482 - Jack_ module pattern is beyond the brief and not needed by any
    brief test. A jack modelled as kind "switch" will hit the parked switching-jack question
    (report concern 4) the moment a board uses one; as kind "connector" it is fine. Either
    keep it with a comment pointing at the parked item, or drop it until that ruling.

M2. footprints.ts:8 - the module comment names a project footprint library and board
    (`h7_seed_stack:C_Disc_..._LaidDown`) inside tools/. It is an example in a comment, not a
    rule, but the Global Constraint is worded "nothing in tools/ may name ... a footprint
    library"; a SYNTHETIC: or generic "<project_lib>:" example satisfies it literally.

M3. footprints.ts:1547 - `const kind = "bjt"` in to92PinOrder is a leftover from the
    superseded per-kind version; with the ruling restored it is indirection for a constant.
    Inline it back to "bjt".

M4. needs.ts addToGroup / line-input.ts diodeInput - minVolts is taken from the FIRST input
    for a key, and the key does not encode whether minVolts is present. Two diodes with the
    same mpn and footprint, one drawn on D_Zener and one on D, group into one line whose
    minVolts depends on designator order. Unlikely in practice, but cheap to refuse (throw
    when a grouped input's minVolts differs from the accumulator's).

M5. types.ts module comment says "a footprint drawn for one manufacturer's own body", but
    SW_PUSH_6mm, L_Axial_* and R_LDR_* are generic multi-vendor footprints. The matching rule
    (type alone, mpn required) is still right; the wording overstates why.

M6. ZENER_SYMBOL matches only the D_Zener family, per the ruling. KiCad's Diode library also
    has zener symbols named by part (1N47xxA, BZX84Cxx and similar); those keep the rail rule,
    which is the conservative direction (they may misfit, never silently fit). Worth a line in
    the diodeInput comment so the next reader does not take it as an oversight.

Tests: none found that pass vacuously. The `if (line === undefined) return` guards in
needs.test follow an expect(line).toBeDefined()/toMatchObject that fails first. Near-miss
footprints are real KiCad names or labelled SYNTHETIC:. No test pins I1 or I2 (expected,
since they are holes).

Quality: the needs.ts split (walk/grouping in needs.ts, per-kind rules in line-input.ts,
contact derivation in switch-contacts.ts) gives each file one responsibility; all files under
500 lines. Refusals name what is missing and where to add it (requireNamedPart,
requiredPartType, switch position/no-contact refusals, bead refusal, unknown footprint with
the known list). No `any`, no `as` beyond `as const` in tests, relative .ts imports. Switch
union-find is correct for the cases tested (DPDT 2P2T, centre-off 1P2T, bridging 1P1T).

⚠️ Cannot verify from diff
- The report's stack probe (all six boards derive, line counts, bypass 1N5242B without
  minVolts) was a scratch script, not committed; taken on the report's word.
- That the bypass board's 1N5242B is actually drawn on a D_Zener-family symbol (the report's
  probe result implies it).
- The unit-tier result (4575 pass, 2 known failures) - report evidence only, not re-run.

VERDICT: Changes requested (I1, I2). Spec compliance ✅.
