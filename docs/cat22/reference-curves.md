# CAT22 reference curves: generation record

This records how the approved reference curves (C1-C6, `reference-curve-proposal.md`) were generated from the refitted card. The plan is `docs/superpowers/plans/2026-12-10-cat22-reference-curves.md`. Every figure here is Simulated, from models that include Estimated devices; every curve is Reconstruction agreement.

## Small-signal curves

C1, C2 and C5 are written directly by `tools/cat22-reference/write-ac.ts`. They are in `circuits/cat22/reference/fixtures/` (commit 42883433). C5 carries the note "C3 check pending" until C3 exists.

## Run

The large-signal measurements run detached:

```
mkdir -p build/cat22-reference
nohup bash tools/cat22-reference/run-all.sh > build/cat22-reference/run.log 2>&1 &
```

- Launch commit: 98fa6eba2085f4224e50449ffa2fef5b3e5276f0. Every job log records it with the measurement manifest: hashes of every measurement file, `package.json`, `bun.lock`, and the engine and Bun versions. Each job re-checks its measurement files against the launch commit before every write.
- Jobs: 147 in total.
  - C3: 24 (3 variants × 8 frequencies, 71 levels each).
  - C4: 93 (3 variants × 31 frequencies, 5 levels each).
  - C6: 28 (2 variants × 2 frequencies × 7 perturbations, 8 steps each).
  - Refined G4 sweep: 2 (stock and direct path, 1 kHz, 21 levels).
- No measurement file may change while the run is live. If a fix forces one, the affected logs are moved aside, the run is relaunched, and this section says so.

### C6 record contents (rulings during implementation)

- The approved timing is the raw pin 4 envelope, 10% and 90% of the whole change. Each crossing is labelled resolved, instantaneous, multiple or none.
- In the smoke step (1 kHz, up 20 dB, stock), the raw times were both instantaneous. In the first cycle pin 4 overshoots its final level by 133% of the change (`peakProgress` 2.33), and the detector then pulls it down. An `afterDrive` diagnostic, timed from the first cycle after the step, resolved: t10 0.74 ms, t90 16.4 ms.
- Each C6 record therefore stores its per-cycle envelope (the 40 cycles before the step and every cycle after it) and `peakProgress`. A later change to the timing definition is then a re-analysis of the logs, not a new run.
- Settling before and after the step uses the approved rule: the AC RMS of two whole 20-cycle windows of the trace.
- These rulings supersede the plan's Task 6 text for `stepTimes` and the record shape.
