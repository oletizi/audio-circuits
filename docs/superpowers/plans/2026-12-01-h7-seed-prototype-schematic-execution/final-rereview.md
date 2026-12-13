Scoped re-review of the final fix round: h7 Seed prototype schematic plan (plan 1 of 2)
=====================================================================================

Range: 3353254a..412e1e19 (5 commits). This reviewer evaluated no drawing. Nothing under drafted/ changed.

Verdict: ALL SIX ADDRESSED. New findings: Critical 0, Important 0, Minor 4.

Checks run by this reviewer
---------------------------

- `bun run typecheck`: exit 0.
- `bun test`: 3916 pass, 1 fail, 3917 tests across 345 files. The only failure is the allowed one,
  `tests/stripboard/temp-scratch.test.ts` ("every mkdtemp site ...").
- Level results, old tree against new tree. A detached `git worktree` of 3353254a was made in the scratchpad and
  removed afterwards. One script (`levels-compare.ts`) printed every `levelReach` and `pinSafety` CheckResult for
  seed-rev5, seed-rev7 and board, channels L and R, input and output paths, at `trimSweep(101)`.
  The statuses are identical in both trees: 18 results, 16 pass and 2 open (Rev7 input `pinSafety`, L and R).
  Only the detail text changed. The new detail quotes "-1.060 to 2.860 V (bias 0.900 V)" in both channels.
- `pin21Budget` was re-run by script (`pin21-derive.ts`), and every row was re-derived by hand from the values on the
  model's components:
  - six pots at 10 kOhm: 6 x 3.513 / 8000 = 2.6347 mA;
  - io_d_refblk (BAT43, anode on VREF_A): (3.513 + 5) / (3300 x 0.99) + 100 uA = 2.7058 mA;
  - io_u_exp (MCP6002, v+ on VREF_A): 2 x 170 uA = 0.340 mA;
  - io_r_hwrev_top: 2490 ohms, and io_r_hwrev_bottom 20000 ohms on HW_REV, 3.513 / (22490 x 0.99) = 0.1578 mA;
  - io_c_exp: 100 nF.

  These give continuous 5.8383 mA (x 1.5 = 8.757 mA), and peak 5.8383 + 3.513 / 990 = 9.3868 mA. Capacitance is 0.1 uF.
  The code, the test, decisions.md CR-SEED-PIN21-LOAD and bring-up 7.2 all agree. The sum of the contract's declared loads,
  2.64 + 3.5 + 0.18 + 0.17 = 6.49 mA, matches the "6.49 mA" quoted in decisions.md.
- Contract limits read from `circuits/h7-platform/module-interface.json:311-334`, VREF_A `limits`: maxContinuousMa 10,
  maxTransientMa 15, maxTransientMs 1, maxExternalCapacitanceUf 4. These equal `VREF_A_LIMITS` (pin21.ts:120-127).
  The 1.5 margin is not in the JSON; it is cited to architecture.md:221.
- A static sweep of the added .ts lines:
  - no `any`, no `@ts-ignore`, and no `as Type` cast (`as const` only, in pin21.ts:127);
  - every relative import ends in `.ts`;
  - the largest changed file is tests/circuits/h7-seed-prototype-audio-in.test.ts, at 322 lines;
  - every new `??` sits inside an error message, except `found[1] ?? ""` in a test, which throws on its next line if
    the key is missing. So there is no fallback.
- `git log --format=%B 3353254a..412e1e19`: no Co-Authored-By, Claude-Session, "Generated with" or Anthropic line.
- `git diff --stat 3353254a 412e1e19 -- drafted circuits/h7-platform docs/h7-platform`: empty.

The six findings
----------------

### I1: addressed

- `circuits/h7-seed-prototype/levels.ts:188-212`. `CornerFailure` carries `{message, excess}`, and `combine`
  reduces to the largest excess. Both the open branch and the all-fail branch quote the worst. "passes at k of n
  corners" is kept.
- `levels.ts:236-239`. The `levelReach` excess is `|best| - 0.5 dB`. That is positive exactly when the corner fails,
  so it is correct.
- `levels.ts:262-265`. The `pinSafety` excess is `max(top - high, low - bottom)`. That is positive when either rail is
  breached, and it is in volts. Comparing corners within one check is consistent.
- Tests at `tests/circuits/h7-seed-prototype-audio-in.test.ts:139-148`:
  - per channel, the detail quotes "-1.060 to 2.860 V" and not "-0.657";
  - an order-independence fixture at :224-229, whose second corner is worse than its first.
- `docs/h7-seed-prototype/decisions.md:783` and `:903-906` give -1.06 V (to 2.86 V) and the corner, and say why each was
  corrected.
- `docs/h7-seed-prototype/bring-up.md:380-382` drops the hedge.
- No -0.66 V or -0.657 V remains in docs/h7-seed-prototype, circuits/h7-seed-prototype or drafted (non-svg) apart
  from the correction notes themselves.
- One test string changed, in the fail branch: "(and N more corners)" became "(the worst of N failing corners)". No
  test or document matched the old text.

### M1: addressed

`docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic-execution/README.md`:
- the Task 12 row is at :59;
- the final review and final fix round rows are at :60-61;
- 12 has been added to the re-review list at :74;
- `final-review.md` and `final-fix-report.md` are listed at :75-76;
- "Plan amendments outside the task ranges" names 2a978af9 and 60840b49, at :87-94;
- "What was added afterwards" is at :96-101.

The 10b note is accurate: git's `60840b49..069a90b6` excludes 60840b49.

### M2: addressed

`tests/circuits/h7-seed-prototype-power.test.ts:75-78` destructures the link and throws, naming the branch. There is
no cast.

### M3: addressed

There are minor follow-ups, N1 to N3 below.
- `circuits/h7-seed-prototype/pin21.ts` (186 lines):
  - it reads the net from the contract (:101-110);
  - it sums every component on VREF_A except the Seed socket (:250-256);
  - it refuses any role it does not know (:243-246);
  - it refuses a divider with no single bottom resistor (:185-192), an unknown clamp part (:205), and a capacitor not to GND (:234).
- `tests/circuits/h7-seed-prototype-pin21.test.ts` checks:
  - the roles;
  - the figures;
  - the limits;
  - the limits against the JSON;
  - three negative controls, all of which can fail.
- decisions.md CR-SEED-PIN21-LOAD is at :1298-1334, and it carries the controller-ruling label.
- bring-up.md 7.2 is at :280-299, with index row 17 at :535.

### M4: addressed

- `lib/kicad/footprint-pads.ts:73-89`: plated pads are counted as `tht`, unplated holes as `npth`, smd pads as `smd`, and
  anything else throws, naming the fpid, the file, the pad and the type.
- `isThroughHole` (:92-99) is `smd === 0 && tht > 0`.
- Tests at `tests/kicad/footprint-pads.test.ts:38-51`:
  - the mounting hole (npth only) is not through-hole;
  - the mixed fixture is not through-hole;
  - the `connect` fixture throws, and it is the exact case the review named.
- The PJ-057AH now reads 3 plated and 1 unplated (:70).

Every caller of `footprintPadKinds` and `isThroughHole` was checked (`git grep`). There are none outside
circuits/h7-seed-prototype and tests:
- `population.ts:342` and the five block tests (`isThroughHole`): now stricter. A footprint of only unplated holes no
  longer passes. All pass, so no fitted footprint was relying on the old meaning.
- `tests/circuits/h7-seed-prototype-parts.test.ts:32-35` (`isSmdOnly`: `tht === 0 && smd > 0`) and
  `tests/circuits/h7-seed-prototype-codec-path.test.ts:160-161` (`tht: 0`): now looser in one respect. An SMD
  footprint that also has unplated locating holes passes. Under the old code it would have failed.
  That is the correct meaning (an unplated hole carries no lead). Because the old tests passed, no codec-path footprint
  had an npth hole, so nothing flipped.
- `footprint-library.ts` (two copies) imports only the `ProjectFootprintLibraries` type.

### M5: addressed

`circuits/h7-seed-prototype/supplies.ts:50` cites `railVaBudget()` and no longer restates a figure.

New findings
------------

### N1 (Minor). `opampSupply` takes the MAX charging current, where the peak needs the SUM

- **Where:** `circuits/h7-seed-prototype/pin21.ts:217-222`.
- **The code:** `charge = Math.max(charge, v / R)` runs over every resistor on every unit's output. So when two
  outputs (or two resistors on one output) charge capacitors at power-up, the peak counts only the largest.
- **Today the result is the same:** unit B of io_u_exp is an idle grounded follower (out = in- = io_EXP_SPARE, no
  resistor), so 9.39 mA is right.
- **Why it matters later:** a later use of unit B would be undercounted with no error. That cuts against the file's
  own rule that "a load added to pin 21 without a stated current must not be left out of the sum".
- **Fix:** sum over units and resistors, or refuse more than one charging path, with a negative control.

### N2 (Minor). bring-up 7.2 step 1 is out of sequence, and its two readings use different supply routes

- **Where:** `docs/h7-seed-prototype/bring-up.md:290-293`.
- **The order problem:** step 1 says "Before the Seed goes into the board". But it sits in section 7, after
  section 7's text and 7.1 have the Seed seated and running (:240, :275). A builder working in order has already
  seated it, so the builder must unseat it again, or skips the step.
- **The supply problem:** step 1 powers the Seed from its USB port, and step 2 powers it from VIN through the board.
  So the "difference" mixes a change of supply route with the board's load.
- **Fix:** move step 1 to before first seating (beside 5.2, or into section 6). Either power both readings by
  the same route, or say that the difference includes the route.

### N3 (Minor). bring-up 7.2's "well below ... stop and ask" gives the builder no threshold and names no one to ask

- **Where:** `docs/h7-seed-prototype/bring-up.md:295-298`.
- **Why it is only half actionable:** the builder cannot tell whether "well below" is 10 mV or 300 mV, and
  "ask" does not say whom (presumably the owner). The fix report says this is deliberate, because no published
  figure gives a threshold. That is honest, but it leaves a judgement the builder cannot make.
- **Fix, either of:**
  - make the step record-only ("record both and continue; the owner reviews the difference before section 9");
  - give a criterion the bench can see without a published Seed figure, for example a reading that moves while a
    pot is turned, or a reading under the voltage the Seed's ADC needs.

### N4 (Minor). The limits check could read the contract structurally, and the transient duration is never compared

- **Where:**
  - the regex: `tests/circuits/h7-seed-prototype-pin21.test.ts:51-60`;
  - the copied limits: `circuits/h7-seed-prototype/pin21.ts:120-127`;
  - the unused duration: `VREF_A_LIMITS.maxTransientS`.
- **The regex test does fail for the right reason.** A changed value in module-interface.json fails the
  `toBe`. A missing key throws by name. VREF_A is the last `limits` block in the file (lines 125, 233, 311), so
  the lazy match cannot drift onto another rail's block today.
- **Its brittleness is loud, not silent.** If the keys were reordered ("pin" before "net", or "value" not first
  inside a limit, or maxExternalCapacitanceUf no longer last of the four), the test would throw. It would not
  pass wrongly.
- **The cleaner form already exists in the repo.** `circuits/h7-platform/module-buck-startup.ts:91-100` narrows
  `rails[].limits` structurally without a cast. pin21.ts could read its limits that way from the contract. That
  would remove the copy in pin21.ts and the regex in the test.
- **The 1 ms duration is never checked.** `maxTransientS` is defined and checked against the JSON, but nothing
  compares a duration with it. The U_EXP filter's time constant (1.00 kOhm x 100 nF = 0.1 ms) is the figure that
  would. The "9.39 mA, under 15 mA" claim therefore rests on an unstated duration.
- **Fix:** state the 0.1 ms in CR-SEED-PIN21-LOAD, or compute it in `opampSupply` and test it against
  `maxTransientS`.

Nothing else new was found. The levels.ts change is correct for both checks and flips no status. The footprint-pads
change alters no caller's result on this board. The pin 21 figures match the model and the cited data-sheet figures as
written in the code. The constraints hold.
