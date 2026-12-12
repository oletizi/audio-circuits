Final fix round report: h7 Seed prototype schematic plan (plan 1 of 2)
=====================================================================

Status: DONE. All six findings of final-review.md fixed. No ruling's conclusion and no pass/fail result changed.
No agent evaluated a drawing; no .kicad_sch or anything under drafted/ changed.

Commits (on feature/digital-pedal-platform, base 3353254a)
-----------------------------------------------------------
- fdbdbdd3 I1: pinSafety and levelReach quote the worst corner
- cec2b3af M2, M5: test cast removed; VA_PROTO load comment cites railVaBudget
- a0c17842 M4: footprintPadKinds refuses an unknown pad type; unplated holes counted apart
- 7b2f89ff M3: Seed pin 21 (VREF_A) load budgeted and carried to bring-up
- (last) M1: execution README; final-review.md, progress.md and this report copied in

I1. Worst corner
----------------
- `combine` in circuits/h7-seed-prototype/levels.ts: each failing corner carries its excess (volts past the absolute
  maximum for pinSafety, dB outside the tolerance for levelReach); the detail quotes the largest, keeping "passes at k
  of n corners". The all-fail branch quotes the worst too.
- Derived from the model: Rev7, both channels, the worst corner swings the pin **-1.060 to 2.860 V** (bias 0.900 V,
  header gain 1.1220, trim's highest gain 0.4580). It agrees with the review's -1.060 V. Result unchanged: open, 2 of 4.
- Tests (tests/circuits/h7-seed-prototype-audio-in.test.ts): the Rev7 detail quotes -1.060 to 2.860 V and not -0.657,
  per channel; a fixture whose second corner is worse than its first fails with the worse corner quoted (under the old
  code it would quote the first, 0.600 to 4.600 V).
- decisions.md (CR-SEED-AUDIO-IN check-results table; CR-SEED-REV7-PROVISIONAL "Result") now give -1.06 V, the corner
  (bias 0.90 V, header gain +1 dB), and say it was corrected in the final review because pinSafety had reported the
  first failing corner. bring-up.md 9.3 drops "or lower" and states -1.06 V at the worst corner.
- The ruling's conclusion stands: Rev7 trims start at minimum and are set from a measured level.
- Other occurrences of -0.66 V / -0.657 are left as written, because they are historical records of what was said at
  the time: task-7-report.md:163, task-12-review.md:41/95/100, task-12-report.md:100, task-12-rereview-1.md:11/31
  (task-6-review.md's "-0.66" is a dB figure, unrelated). Matches in drafted/*.svg are coordinates, not the figure.

M2
--
tests/circuits/h7-seed-prototype-power.test.ts: `const [only] = link`, throw naming the branch if undefined; no cast.

M3. Seed pin 21
---------------
- New circuits/h7-seed-prototype/pin21.ts (`pin21Budget`, `PIN21_NET` from the contract, `VREF_A_LIMITS`), placed
  beside pin38.ts rather than in supplies.ts. It sums every component on VREF_A in the composed board (all six pots, the
  worst case) and refuses any load it cannot classify.
- At 3.513 V (the contract's computing voltage, rail-budget.ts RAIL_MAX_V; not a Seed figure, S-10):
  pots 2.635 mA; ring reference 2.706 mA (-5 V on the ring through R_REF -1 %, plus BAT43 leakage max 100 uA,
  Vishay 85660 Rev. 2.2 p. 2, read from the fetched PDF); U_EXP 0.340 mA (2 x 170 uA, DS20001733L p. 3 "Quiescent Current
  per Amplifier", read from the fetched PDF); HW_REV 0.158 mA. **Continuous 5.838 mA, x 1.5 = 8.76 mA under 10 mA;
  peak 9.39 mA under 15 mA; capacitance 0.1 uF (C_EXP alone) under 4 uF.** The 4 uF is verified in
  module-interface.json (`maxExternalCapacitanceUf`, 4). No contract limit exceeded.
- Tests: tests/circuits/h7-seed-prototype-pin21.test.ts (figures, limits, limits read against module-interface.json,
  three negative controls).
- decisions.md: CR-SEED-PIN21-LOAD (Controller ruling (the owner may override)), citing S-2 and S-10.
- bring-up.md: section 7.2 (Seed pin 21 alone, then seated with every pot fitted, at J2 pad 1; expect about 3.3 V;
  record both and the difference; stop and ask if the loaded reading is well below) and index row 17.

M4
--
lib/kicad/footprint-pads.ts: PadKinds is now { tht (plated), npth, smd }; any other pad type throws naming the fpid,
file, pad and type; isThroughHole needs a plated pad and no smd pad. Tests added: MountingHole:MountingHole_2.1mm
(npth only, not through-hole), a mixed THT+SMD fixture (not through-hole), a `connect`-pad fixture (throws). Fixtures in
tests/fixtures/pad-kinds.pretty. The PJ-057AH now reads 3 plated + 1 unplated. Full suite: no installed footprint in use
throws.

M5
--
supplies.ts comment cites `railVaBudget()` instead of "~25 mA".

M1
--
Execution README: Task 12 row, re-review list includes 12, plan amendments 2a978af9 and 60840b49 named, rows for the
final review and this round, "What was added afterwards". Copied: final-review.md, progress.md, this report. Each was
grepped for an email address or secret first; none found.

Checks
------
- `bun run typecheck`: clean.
- `bun test`: 3916 pass, 1 fail, 3917 tests / 345 files; the one failure is tests/stripboard/temp-scratch.test.ts
  (offender schgen-trial/comparator-controls.test.ts), the allowed pre-existing one.
- `bun test tests/circuits/drafted-kicad-round-trip.test.ts`: 20 pass, 0 fail.
- verify.sh: 17 PASS.
- `git diff --stat 3353254a -- drafted`: empty; no .kicad_sch changed.

Concerns
--------
- PadKinds' meaning of `tht` narrowed from "plated or unplated" to "plated"; the two other consumers
  (h7-seed-prototype-parts and -codec-path tests) still pass, but any future reader of `tht` should know.
- The VREF_A_LIMITS test reads module-interface.json by regex over its JSON text; it depends on the VREF_A entry's key
  order ("net" then "pin").
- Bring-up 7.2 gives no numeric threshold for the drop, because no published Seed figure gives one; it says to record
  and ask.
- The pin 21 budget is at 3.513 V, the full design's module maximum; the Seed's own pin 21 tolerance is unpublished.
