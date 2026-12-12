CAT22 P1 transcription plan review
===================================

Reviewed the [P1 transcription implementation plan](2026-12-09-cat22-p1-transcription.md) at 7518fc10 against the [operator decisions](../../cat22/decision.md), [unresolved questions](../../cat22/unresolved.md), and current model and simulation code. Revise the high-priority items before execution.

1. **High — R502 can block both filter simulation and card assembly.** Task 2 permits R502 to be absent, but the sheet schema offers only a printed value or an AOT marker. Task 5 includes the input stage and specifies no way to supply a missing non-AOT value. U6 records that the LoC sheet has no printed value. Add an explicit unread or unprinted state, and give the plan a resolution branch using corroborated evidence, derivation, or an explicitly supplied Estimated value. Define which tests can proceed if it remains unresolved. See plan lines 159–165, 204–205, and 288–325.

2. **High — The lift test does not isolate band 3.** Task 6 drives all four resistor inputs with ideal 1 V sources. With equal in-phase drives and only those resistors connected, the common node remains at 1 V with or without R109 and R209. To test the 5.22 dB contribution, drive band 3 at 1 V and hold the other source voltages at 0 V while retaining their stock loading. Remove R109 and R209 only in the modified case. Define the same per-band excitation for the fuller summing-node report, including the output impedance assumed for inactive paths. See plan lines 375–388.

3. **High — The R583 check assumes the calibration target is an AC gain.** Task 6 treats 1.85 V over 300 mV as a small-signal transfer ratio. The decision record establishes the factory target but does not establish that the pin-2 reading is the incremental AC amplitude at 1 kHz. First transcribe the stimulus, loading, and measurement convention and identify which stages contribute to the reading. Use an operating-point, AC, or transient check as required by that convention. If the test needs transient support, keep the derived value provisional and carry verification into that plan. See plan lines 283–285 and 379–381 and decision 1.

4. **Medium — The completeness tests can pass with a part omitted from transcription.** Comparing the built network to the sheet data confirms the builder carried through the recorded parts. A designator omitted from both sheet data and the exclusion list passes every count check. Record an independently checked designator inventory by sheet region and require each designator to be represented exactly once as carried or excluded. Explicitly track unread designators or pin continuations. See plan lines 90–98 and 361–374.

5. **Medium — The AC checks can miss a phase or polarity error in the subtraction path.** Task 5 takes a complex sum but checks only its normalized magnitude. Even a 180-degree inversion of the entire sum would pass that assertion. Use an explicit sign convention and check the relative phase or complex residual of the intended subtraction over the characterized range. Identify these isolated-filter checks as transcription checks and carry the approved direct-to-correction phase acceptance criterion into full-path validation. See plan lines 305–322.

Author response
---------------

All five findings are accepted; none is pushed back on. Findings 2 and 3 were outright errors in the plan. The plan is revised in place.

1. **R502: accepted.**
   - `SheetValue` gains `{ unprinted: true }`.
   - Task 3 Step 4 adds a resolution order. (a) Corroboration, from 361 manual pp. 75 and 91 and the 360 manual's copy of the drawing, which makes the value Documented. (b) Derivation from a documented level, which makes it Derived. (c) Otherwise it stays unprinted, and Task 3 records which checks it affects.
   - `AotValues` becomes `SuppliedValues`, keyed by every `aot` or `unprinted` designator.
   - Task 6 defines how checks proceed if R502 stays unresolved. A check R502 cannot change runs without a value. A check it can change runs with a test-only value, commented as Estimated, and its result is recorded as conditional on that value. No check is skipped.
2. **Lift test: accepted.** With equal in-phase drives the node stays at 1 V, so the test as written could not fail.
   - The check is now per band: band 3 (then band 4) is driven at 1 V, and the other emitter nets are held at 0 V by ideal sources so they keep their stock loading.
   - R109 and R209 are removed only in the modified case.
   - The Simulated full-node figure uses the same excitation and states the zero source impedance assumed for the inactive paths.
3. **R583: accepted.**
   - Task 5 now transcribes the measurement convention into a typed `R583_CHECK`: stimulus, what is measured and how, DC or AC, the stages involved, and the analysis needed.
   - The derivation follows that convention.
   - Task 7 checks it with whichever analysis the convention names. If it needs `.tran`, the value is marked provisional and the check is carried to the large-signal plan.
4. **Completeness: accepted.**
   - A new Task 2, run by a separate agent from the reading tasks, records a designator-only inventory of the whole sheet by region, with its edge-pin and continuation labels.
   - The sheet test requires every inventory designator in a read region to appear exactly once as carried, `NOT_CARRIED` or `UNREAD`, and every edge pin in a read region to be a net.
   - Tasks are renumbered: the reading tasks are now 3-5 and the model tasks 6-7.
5. **Phase: accepted, with one limit stated.**
   - The band-split check is now a complex residual: |H(f) − H(1 kHz)| / |H(1 kHz)| ≤ 0.06. A band with the wrong sign or phase fails it.
   - One thing an isolated filter check cannot settle is an inversion of the whole sum. That needs a reference, the direct path, so arg(k) is recorded but not asserted. Polarity is carried to full-path validation under the design §4 phase criterion, and the plan says so.
   - The filter checks are labelled transcription checks, not §4 or §9.7 acceptance criteria.
