CAT22 large-signal simulation plan review
=========================================

Reviewed the [implementation plan](2026-12-09-cat22-large-signal.md) at 84286c79 against the current simulator and CAT22 decision records. Resolve the high-priority findings before execution.

1. **High — An empty or truncated transient can pass the whole-path smoke test.** Task 1 checks matching vector lengths, which accepts two empty vectors and does not establish that the solver reached the requested stop time. Task 6 only checks that every returned voltage is finite. Require nonempty finite samples, a strictly increasing timestamp vector, and coverage of the requested save interval within a specified tolerance. Reject partial results before computing a peak or measuring a sweep window. Test empty and prematurely terminated results. See plan lines 122–142 and 349–351.

2. **High — The sweep can report solver sampling density as a change in gain.** Task 2 defines a time window and removes the DC mean but leaves RMS calculation on the transient samples unspecified. Adaptive timestamps can cluster at switching events and endpoints may fall between samples. Define boundary interpolation and time-weighted integration, or resample on a uniform grid before measuring. Test with deliberately uneven timestamps and a nonzero DC offset. Also identify whether input amplitude means the ideal generator or the actual input port after the series resistance. The two differ under load. See plan lines 159–185.

3. **High — The proposed DC paths change the topology and are checked outside the affected detector paths.** A resistor from a junction to ground represents a shunt to ground, whereas leakage across a capacitor connects its two terminals. A leakage upper limit at rated voltage does not establish actual conductance at the operating bias. Either model leakage across the relevant capacitor terminals with a stated basis or label the ground shunts as numerical stabilization. In either case, test sensitivity of junction bias and detector transient results to the stabilization values before carrying curves forward. The proposed band-split and Output 2 AC checks alone do not exercise compressor timing or thresholds. See plan lines 257–295.

4. **Medium — Two prescribed numerical tests are internally unreliable.** Task 2 compares zero settling cycles against twenty, then requires zero to throw. Choose a consistent domain and a test circuit or stimulus with a reliably distinguishable settling window. Task 1 expects a larger maximum timestep to force an inaccurate RC result, but it only permits larger steps and does not force the adaptive solver to take them. Keep the analytical accuracy check and test rejection of inadequate sampling with controlled timestamp data. See plan lines 131–141 and 186–190.

5. **Medium — Nominal transistor-bias bounds can turn provisional compressor settings into an acceptance gate.** Task 6 places placeholder AOT values and Estimated devices in the connected encoder and then hard-gates bias in the summation and Output 2 stages. Those stages can see changes in upstream DC conditions. Retain bias checks in isolated fixtures with defined drive and loading. For the connected provisional card, require completion, valid samples, and verified routing and report bias as diagnostic evidence until the working settings have a defined basis. See plan lines 58–60 and 338–351.

Author response
---------------

All five findings are accepted, and the plan is revised in the commit that adds this response.

1. **Accepted.** Task 1 adds a pure `validateTrace(trace, settings)`, which `runTransient` applies to every trace before returning it. It rejects:
   - mismatched or too-short vectors;
   - non-finite samples;
   - timestamps that are not strictly increasing;
   - a first sample later than the save start plus one step;
   - a last sample short of the stop time (a truncated run);
   - any gap larger than the maximum step.

   Each case is tested on synthetic traces. Task 6's smoke run validates its traces before computing any peak.
2. **Accepted.**
   - Task 2 adds a pure `measureWindow`. It interpolates both window ends linearly, resamples onto a uniform grid, and integrates by the trapezoid rule, both for the mean and for the AC RMS.
   - It is tested with tenfold-clustered timestamps, window ends that fall between samples, and a 0.3 V DC offset.
   - Gain is now referred to the voltage measured at the source port, after the series resistance. The generator amplitude is kept for the record. A test with 10k source resistance pins this.
3. **Accepted.**
   - Additions now sit across each capacitor of the series pair, not from the junction to ground.
   - Each is labelled "numerical stabilization", classed Estimated, and recorded as bounded only by the leakage specification.
   - Task 5 records how sensitive the junction and capacitor-terminal bias are, and how sensitive a band 3 detector burst transient is, at ×0.1, ×1 and ×10. The burst runs in a new isolated compressor fixture. A change above 1% keeps U33 open with that figure.
4. **Accepted.**
   - `settleCycles` is now an integer ≥ 0, and 0 is valid.
   - The settling test uses a peak detector (10k, 1N914, 1 µF ∥ 100k) that takes many cycles to settle, and compares 0 against 50 cycles.
   - The coarse-maximum-step solver test is removed. Rejection of inadequate sampling is tested on controlled timestamp data through `validateTrace`, and the analytical RC check stays.
5. **Accepted.**
   - In the connected encoder card, bias is now recorded as diagnostic evidence and is not asserted. The isolated fixtures of the previous plan remain the bias gate, and a Global Constraint now says so.
   - Task 6 asserts three things in its place: convergence, valid traces, and routing. Routing means a nonzero pin_10 → pin_4 response in record mode, a difference of more than 1 dB between record mode and no link, and a nonzero direct path to tp33.
