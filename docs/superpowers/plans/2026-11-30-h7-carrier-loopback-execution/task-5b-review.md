Task 5b review (Steps 5-6, ruling 11, ruling 12, carried minors) - base 57b6fb78, head 8bc0590f

Reviewer ran: git diffs over code/tests/docs; a scratch probe (scratchpad, not the repo) calling
checkDefaultPopulation and checkInterface on h7Carrier()/cutOneBlock(); `bash draughting/pages/verify-root.sh
drafted/h7-platform/h7-carrier` once; git diff --stat over the failing stripboard boards' inputs and over
pedal/module. Did not run replay.sh, the test suite or make check. Nothing in the working tree was changed
(git status clean afterwards). No drawing is judged here.

### Spec Compliance

- ✅ Root assembled with assemble-root.ts plus .kicad_pro; fits US Letter (verify-root: "fits: yes", 6 of 6
  sheet symbols on the paper).
- ✅ One PWR_FLAG per flagged net (verify-root: 3 PWR_FLAGs, one each on 3V3_D, GND, VIN_IN, at declared
  homes; 3 `#` references, none repeated).
- ✅ Cross-page drivers: "every one of 8 cross-page driver entries is on its net with its real driver".
- ✅ Root ERC: 0 errors on `/` and each of the six sheets, 0 excluded, 0 allowances; 2 lib_symbol_mismatch
  warnings on `/`. No new allowance.
- ✅ Root export vs h7Carrier(): componentIdentity/netMembership/pinIdentity/values/footprints all 0;
  88 components, 87 nets, 312 members. verify-root.sh exit 0, "every check passed".
- ✅ perfboard.json `sch` is the root (boards/h7-carrier/perfboard.json:3); `netlist` unchanged path,
  fixture regenerated.
- ✅ Three Task 5 todos restored as real tests; `grep test.todo` over tests/ finds none naming Task 5 or the
  carrier. registerDraftedProjectTests asserts sha256 per sheet against RECORD.md, every component once on
  its block's sheet, export provenance and exact disagreement lists - all can fail.
- ✅ replay.sh step 1 runs as committed: the NO INDEPENDENT NETLIST strip is gone and replay.sh now fails if
  that block appears (drafted/h7-platform/h7-carrier/repair/replay.sh:113). Root step added with blank,
  op-lists, flags, refs, justify, .kicad_pro, and a block-sheets-unchanged check. ⚠️ Not re-run by this
  reviewer (report claims exit 0 into an empty directory).
- ✅ Ruling 11: flat sheet/svg/kicad_pro deleted; `git show 7b4d26ca:...generated-do-not-edit.kicad_sch |
  shasum -a 256` = c9355a88d72d..., matching RECORD.md:51-54/:800-802 and docs/schematic/verdicts.md:550.
  verdicts.md amended within line 550 (945 -> 945 lines, numstat 1/1). decisions.md and open-items.md are
  untouched.
- ✅ Ruling 12 in the model: CUT_ONE_PORTS = 7 nets, and cutOneBlock() refuses a port that is not its own
  net (circuits/h7-platform/carrier/cut-one.ts:177-193). Ports test asserts exactly the seven, each bound
  by another block or a root PWR_FLAG home, and every net another block shares with cut one is a port
  (tests/circuits/h7-carrier.test.ts:153-166). Carrier page re-repaired: 04-hierarchical-labels.json and
  ports.json reduced and committed; root ERC 0.
- ✅ checkInterface moved to cutOneBlock() in both test files. Probe: on cutOneBlock() it returns [] clean and
  reports `contract pin 16 ... must be net "RESERVED_16", found "GND"` when pad 16 is moved - it is live, not
  vacuous.
- ✅ rail-budget: RAIL_NETS maps VREF_A to carrier_VREF_A; railDraw refuses a rail net with no component
  (circuits/h7-platform/rail-budget.ts:166-169), so the VREF_A limit test cannot pass at 0; the "halved"
  test would also fail at 0.
- ❌ "every reader of those names moves ... without losing what it tests": the default-population check's
  I2C-link rule now reads a net that does not exist on the carrier. See Important 1.
- ✅ Carried minors: flat/REPLAY.md and flat/replay.sh carry the historical/not-runnable header; "stops at its
  first step" removed from RECORD.md and REPLAY.md; codec/sai_iso now "after codec_sup's"/"after codec's"
  (commit f605914e).
- ✅ No pedal/module file changed: `git diff --stat 2edf28c8 HEAD -- drafted/h7-platform/h7-pedal
  drafted/h7-platform/h7-module circuits/h7-platform/pedal circuits/h7-platform/pedal-board.ts
  circuits/h7-platform/module-board.ts draughting` is empty.
- ✅ The three top-level `make check` failures are not caused by this work: `git diff --stat 2edf28c8 HEAD`
  over boards/pt2399-core, boards/transistor-preamp-lab, boards/transistor-preamp-loop, circuits/pt2399-core,
  circuits/transistor-preamp, tools, lib, Makefile and their three fixtures is empty; tools/bom/needs.ts last
  changed in 2b3682b4. (make check on those boards was not run.)
- ✅ TypeScript constraints: relative .ts imports, no `as`/any in changed code, touched files 184-379 lines.
  No AI attribution in any commit message.

### Strengths

- The railDraw refusal turns a silent 0 A sum into a loud error, exactly the vacuity ruling 12 risked.
- cutOneBlock() refuses a CUT_ONE_PORTS entry that is not a net of the block, with a message naming why.
- The ports test asserts the ruling in both directions (every port is needed; every shared net is a port),
  and a new test asserts five sample contract nets are private and prefixed.
- Ruling 11 is bound reproducibly: the named commit really holds c9355a88.
- replay.sh now fails on a NO INDEPENDENT NETLIST block instead of trusting it is absent.

### Issues

Critical: none.

Important

1. tests/circuits/h7-carrier-loopback.test.ts:206-208 with circuits/h7-platform/pedal/population.ts:41 - the
   carrier's CODEC-10 I2C-link population rule became vacuous under ruling 12, and the kept control hides it.
   population.ts matches the literal nets "EXP_I2C_SCL"/"EXP_I2C_SDA". Since ruling 12 the carrier has no net
   of either name: the real nets are carrier_EXP_I2C_SCL/SDA. Probe on h7Carrier():
   - `has EXP_I2C_SCL: false, carrier_EXP_I2C_SCL: true`
   - 0 ohm link codec_CODEC_FMT -> EXP_I2C_SCL: one finding (what the control tests)
   - 0 ohm link codec_CODEC_FMT -> carrier_EXP_I2C_SCL: `[]` - the real fault is not detected.
   Before this task the carrier had EXP_I2C_SCL as a root net (ruling 5 ported it), so "the default
   population holds on the carrier" read a live I2C net; now that half of it reads nothing. The control
   still passes only because it joins a fresh, otherwise empty net with the old literal name. The test
   comment's justification ("a codec-block part could reach it only through a port of that name") is
   wrong: include() (lib/model/include.ts:45-90) places no restriction on the parent net a port binds to,
   so a codec port bound to "carrier_EXP_I2C_SCL", or any top-level part, joins the real net. This is the
   requirement "every reader moves ... without losing what it tests" not met, and the implementer's
   Concern 2 understated it.
   Fix: make the control join the carrier's real net (carrier_EXP_I2C_SCL), which will fail today, then let
   the population check find the I2C nets on the network it is given (for example, take the I2C net names
   as a parameter, with the carrier passing its prefixed names, or resolve them through the blocks' port
   maps) and refuse when neither name is on the network, as railDraw now does. pedal/population.ts is a
   pedal file; if it must not change, the carrier test needs its own I2C-link assertion on the real nets.
   The same literal-name pattern applies to FORBIDDEN_PULLUP_RAIL "VREF_A" (population.ts:43), now
   carrier_VREF_A; that rule is probably vacuous on the carrier anyway (no pot/button positions), but the
   reasoning should be stated.

Minor

1. tests/circuits/h7-carrier-loopback.test.ts:240 - `checkInterface(cutOneBlock(), ...)` inside the swap
   control no longer involves `swapped`; it repeats the clean-interface test and no longer demonstrates the
   blind spot the comment describes. Either drop it or say plainly it restates that pads are untouched by
   construction. Likewise interfaceMismatches(network) ignores its argument for the pad half (:230).
2. circuits/h7-platform/rail-budget.ts:166-169 - the new "nothing on the rail" refusal has no control test
   (e.g. a network with the VREF_A dummy chain removed throws). It is the guard that keeps the VREF_A limit
   test from passing at 0, so it deserves its own failing case.
3. No carrier-specific negative control for checkInterface on cutOneBlock() (the reviewer's probe confirmed
   it fires; h7-interface-check.test.ts covers the function on fixtures). Cheap to add beside
   tests/circuits/h7-carrier.test.ts:180-184.
4. Implementer Concern 1 (33 local labels with contract names on the carrier page) is a fair owner
   question; it is recorded, and root ERC and netcompare are clean with it. No action from review.

### Assessment

**Task quality:** Needs fixes
**Reasoning:** Steps 5-6, ruling 11 and the carried minors are met and independently verified (verify-root
exit 0, 0 errors, 3 flags, 8 drivers, 0 disagreements; ruling 11's sha reproducible; pedal/module untouched;
make check failures pre-existing). But ruling 12 left the carrier's I2C-link population rule reading a net
that no longer exists, and the retained control passes against the stale literal name, so that check now
asserts nothing on the carrier.
