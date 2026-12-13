### Spec Compliance

Reviewed against task-2-brief.md, the controller rulings and the diff a8815822..da0b4ce2. I did not re-run the suite. The implementer's report says the tests pass, and I have not checked that.

**Interfaces.** `Configuration`, `SelectorSetting`, `Alternative`, `PopulationManifest`, `Waypoint`, `SignalPath`, `fittedNetwork` and `populationFindings` match the brief (population.ts:71-111, 186, 365). `AudioPaths` also has `drivers`, which was a post-implementation ruling.

**Assertions the brief lists:**
- **Seed-default fitted parts are through-hole.** `throughHoleFindings` (population.ts:354) walks `ctx.fitted` and only runs for seed-default (population.ts:376-377). The fixture leaves the SMD parts `r_codec_in`, `r_sai` and the TSSOP `u_codec` unfitted in seed-default, and fits them in board-codec. So the positive case passing shows the check covers only fitted parts, and only in seed-default. If it covered every part, or ran in board-codec, the positive case would fail.
- **Seed paths in seed-default; codec and digital paths in board-codec.** population.ts:378 and :380 do this.
- **Two outputs on one net.** `driverFindings` reads the fitted network, after both selector joins and alternative removals (population.ts:374-375, 382). Two controls cover it:
  - Selector: with both sides set, the merge makes SEED_SIDE and CODEC_SIDE one net. Both `u_seed_amp` and `u_codec` are fitted in board-codec, so the check reports them (test:588-598).
  - Alternatives: in the raw model both oscillators share MCLK. Only removing the alternative leaves both fitted, so the check must work on the network after alternatives are applied. With alternatives it passes; without them it fails (test:600-604).
- **Exactly one chosen option per alternative.** Throws on a missing choice (population.ts:144), on an unknown option (:151) and on a choice for an undeclared alternative (:135). It also reports a fitted part from an unchosen option (:343-349) and a chosen option that is not fitted whole (:339-342).
- **A not-fitted part is still on the board.** `requireOnBoard` covers notFitted ids, option ids and selector headers.

**Negative controls.** All nine from the brief are present. I checked each one against the fixture:
- **Series resistor removed** (test:606-612). The fixture keeps `c_shunt` (BUF_IN to GND), `r_bleed` (IN_JACK to GND), the `r_fb`/`r_gain` feedback and `r_bypass` (IN_JACK to OUT_JACK). A naive search from `j_in.tip` to `j_out.tip` would pass through `r_bypass` alone, or through GND and `c_shunt` into BUF_IN. So the control does exercise the failure mode. It runs twice: once with the part removed from the board, once with it marked not fitted, and the second asserts "not fitted in seed-default". Both report the missing waypoint by name.
- **Only the bypass left** (test:614-617). This does what the brief asks, but the assertion is weak (Minor 3).
- **Codec footprint on the wrong net** (test:582-586). It names "codec in" and board-codec, and asserts the seed path is unaffected.
- **Digital path cut, SMD on the seed path, ghost not-fitted id, both options fitted, no choice.** All present and named as the brief asks.

**Can the positive case fail?** Yes. The seed path steps `u_seed_amp.A.out` (SEED_SIDE) to `r_out.a` (CENTRE), and that step holds only if the selector join is correct. The SMD parts make the positive case depend on the fitted-only and seed-default-only scope. The `mclk` digital path depends on `x_osc_b` being fitted in board-codec. Each of these is a real dependency.

**Controller rulings: all three are sound.**
- **`drivers`.** It is needed, because nothing in the network marks an `ic` pin as an output. The weakness is that nothing checks how complete the list is (Minor 1).
- **No stepping through a connector.** This is right. Without it, a path could cross `sel_out` pin 1 to pin 3 whatever the shunt does, or run through the Seed socket. Paths can still reach the far side through the joined net, so the rule takes nothing away. It has its own test (test:635-642).
- **usbLinks "fitted" throws.** This follows the "loud or not at all" rule for fallbacks. Plan Task 10 sets both configurations to "off" (per the report). ⚠️ If the board ever fits the links, this throw blocks the whole check until the manifest names the header and its pin pairs. That is intended.

**Missing:** none.

**Extra:** `CONFIGURATIONS` export; the throw for a selector that is set but not fitted; the "chosen option not fitted whole" finding. All are small and justified.

**Misunderstood:** none.

⚠️ The diff cannot show that the footprint names exist on disk. The report says they were checked under the KiCad install. If one were missing, `isThroughHole` (Task 1) would decide whether the positive case passes or throws.

### Strengths

- The header comment states the waypoint rule, the connector exclusion and its reason, and what the check cannot tell apart (a codec `ic` from any other `ic`). It says that plainly rather than implying it is covered.
- `fittedNetwork` is pure. The test at test:554-559 checks that the input network is not mutated. The union-find tie-break keeps the side net's name rather than the centre's.
- Throws name what is missing, where to fix it, and why it is not defaulted (population.ts:116-123, 145-148, 187-192).
- The fixture was built to match the review finding: shunt, bleed, feedback and bypass are all present. Each control breaks one thing.
- Files are 369 and 251 lines. There is no `any`, `as` or `@ts-ignore`. Imports are relative with the extension, per project CLAUDE.md, which takes precedence over the global `@/` rule here.

### Issues

**Critical:** none.

**Important:** none.

**Minor**

1. **population.ts:311-332: an empty `drivers` list passes silently.** The two-outputs check covers only the drivers someone listed, and nothing ties `drivers` to `manifest.selectors` or `manifest.alternatives`. A Task 10 list that misses one selector's outputs would pass in silence.
   - **Fix:** for each selector header, require at least one driver on the net of its seed pin and one on the net of its codec pin, measured in the unjoined network. Report a finding where either is missing. At minimum, add a finding when `drivers` is empty and selectors exist.
2. **population.ts:294-300: rule (b) accepts the same pin twice.** It accepts any two pins of one unit, including a waypoint repeated, or a part whose two pins are shorted to one net. Both are path-author errors rather than board faults.
   - **Fix:** report when `hw.pin === nw.pin`.
3. **test:614-617: the bypass control's assertion is weak.** It checks only that the path name appears. Because it removes `r_series` and `r_out`, it fails on the same missing-component waypoints as the series-removed control. It does not show a specific diagnosis.
   - **Fix:** assert that the finding names `r_series` or `r_out`. That ties it to a waypoint, not to any finding on the path.
4. **population.ts:198-202: confusing dead code.** `requireOnBoard(...)` always throws in this branch, so the `continue` after it never runs.
   - **Fix:** throw directly here instead of rebuilding a Set to call a helper.
5. **population.ts:325: a driver on an unconnected pin is skipped without a finding.** A listed driver that is fitted but on no net is probably a model error.
   - **Fix:** report it.

### Assessment

**Task quality: Approved.**

The implementation matches the brief and all three controller rulings, and all three rulings are sound. The waypoint chain makes a missing series part impossible to pass, and the series-removed control shows it in a fixture where a naive graph search would have passed. Two-outputs detection runs on the fitted network after selector joins and alternatives, and each has a control that needs that ordering. The through-hole check is limited to fitted parts in seed-default, and the positive case would fail if it were not. The Minor items are about how complete the author-supplied `drivers` list is and about how sharp the assertions are. None of them makes the task untrustworthy. Item 1 should be settled before Task 10 supplies the board's `drivers`.
