### Spec Compliance

- ✅ Spec compliant against the brief as amended by the two-part-header ruling. `boardNetwork(fits, board)` and `busExtender()` have the required signatures. Each board carries `bus_<board>_1` and `bus_<board>_2` (boards.ts:53-63, 90), and the extender carries `bus_a_1`, `bus_a_2`, `bus_b_1`, `bus_b_2` (boards.ts:107). The mapping from bus pin to (part, pin) is defined once, in `busPinPlacement` (bus.ts:159-167). Reserved pins are NC on boards (boards.ts:58). The extender passes reserved positions through, which matches the controller's ruling on concern 3. All five brief tests exist, and the tests that depend on the fit loop over all 64 fits (test lines 212, 246).
- ⚠️ Cannot verify from the diff: the boards.ts header comment (line 30) says "CR-STACK-BUS records the substitution" of the KiCad PinSocket footprint for the Samtec ESQ part, and the Global Constraints require panel and part substitutions to be recorded in docs/h7-seed-stack/decisions.md. The diff touches neither file. The controller should confirm CR-STACK-BUS (or decisions.md) really says this. Otherwise the comment points at nothing. Concern 2's dangling-net finding is also not recorded in decisions.md, as the implementer noted.

Named-risk check (concern 2): can declaring single-pin nets as board ports hide a real missing connection?
- What I checked: `danglingNets` (boards.ts:73-77) counts pins per net over the whole stack network (`h7SeedStack(fits)`), not per board. It admits only nets whose total pin count is 1. A net with pins on two boards counts as 2 and is never exempted, and a net-name typo splitting one net across boards gives two nets that each count 1 (see Minor 1). A board gets the exemption only if one of its own components has the net (boards.ts:88). So the exemption does not mask a missing cross-board connection that the stack model would otherwise have caught. Within the stack model itself the nets are single-pin already, as the controller's check showed (CODEC_* and USB_EN_N are single-pin in benchRig).
- Residual gap: it is a blanket rule, not an allowlist (Minor 1).

### Strengths

- The mapping from bus pin to (part, pin) is defined once, and the extender, the boards and the tests all read it. The tests do not restate the geometry. The mapping test (test 233-243) shows every (part, pin) cell is hit exactly once, which guards against off-by-one errors in the split between part 1 and part 2.
- `busPinPlacement` refuses an out-of-range pin and names where to fix it (bus.ts:166), as the project requires of refusals.
- boardNetwork refuses an unknown board and names STACK_BOARDS and the file to look in (boards.ts:81-83).
- The union-equals-stack test uses the real `canonicalNetwork` on all 64 fits. The "reach the bus only through the header" test compares against the independent `crossingNets` tool from Task 4, so it is a real cross-check and not a self-check.
- The footprint test checks that the library files exist on disk, as the project's rule on footprints requires.
- Files are small (95 lines), with one responsibility each. The deviation from `circuit()` is explained and caused by an existing guard test, which was left untouched.

### Issues

#### Critical (Must Fix)
None.

#### Important (Should Fix)
1. tests/circuits/h7-seed-stack-boards.test.ts:223 (`({} as Record<string, string>)`) and :272 (`"nonesuch" as never`). The Global Constraints forbid `as` casts (only `as const` is allowed). Replace the first with a typed local (`const empty: Record<string, string> = {}`, or build the maps with `Array.from(..., () => ({}))` into a typed variable). For the second, call the function through a parameter typed `string`, or have boardNetwork accept `string` at its refusal boundary. Typecheck passes, but the constraint is explicit.

#### Minor (Nice to Have)
1. boards.ts:88. The dangling-net exemption applies to every single-pin net in the stack, whatever it is. A net-name typo in the stack model would be absorbed silently, as two single-pin ports. The "joined by net name equals the stack" test and the bench-equivalence test catch such a typo upstream today. Pinning the expected dangling set in a test (USB_EN_N, CODEC_DOUT/DIN/LRCK/BCK, and the panel_POS<n>_BTN nets for the fits that take the pot) would make any change to that set loud. Recording the finding in decisions.md is the controller's call, per the report.
2. test:200. `isHeader` is matched by id pattern, `/^bus_[a-z_]+_[12]$/`, so a non-header component whose id happened to look like `bus_x_1` would be silently dropped from the union test. The test is stronger if it identifies headers by `part.pinField?.name === "bus"`.
3. test:220. Test 2 checks the header pin for pin for the first fit only. This is acceptable because the header is built from `BUS_PINS` and does not depend on the fit, but the test name says "every board" and does not mention that only one fit is checked.
4. boards.ts:90 relies on `BUS_PINS[pin - 1]` having `pin === index + 1`. This holds by construction in bus.ts, but `.find` or an assertion would not rely on that.

### Assessment

**Task quality:** Approved

**Reasoning:** The implementation matches the amended brief. The single mapping is shared by every consumer, and the tests check real behaviour against independent references (`canonicalNetwork`, `crossingNets`) over all 64 fits. The dangling-net exemption is scoped to nets that are single-pin across the whole stack, so it hides no cross-board connection. The one explicit-constraint violation (the two `as` casts in the test) is cheap to fix.
