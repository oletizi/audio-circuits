# CAT22 reference-curve fixtures

The reference curves C1-C6 of the refitted CAT22 card, in the fixture format of
`circuits/cat22/reference/format.ts` (validated by `validateFixture`). Every figure is
Simulated, from models that include Estimated devices (each fixture lists them under
`provenance.modelInputs`). The validation class of C1-C6 is **Reconstruction
agreement**: agreement with the reconstructed circuit, not fidelity to hardware.

The gain-stage fixtures (`gain-stage.json`, `gain-stage-range.json`) are not reference curves:
they are **fitting data (not an acceptance curve)**, with no tolerance, for the acfx encoder
fit. Their report is `docs/cat22/gain-stage-sweep.md`.

The generation record is `docs/cat22/reference-curves.md`; the curve set and the tolerances
were approved in `docs/cat22/reference-curve-proposal.md`.

## Fixtures

Each fixture records its own `measurementCommit` (the code that measured it) and
`writerCommit` (the code that wrote the file). For C1, C2 and C5 they are the same commit.
For C3, C4 and C6, `measurementCommit` is the launch commit of the large-signal run.

| Fixture | Curve | Analysis | Series | Tolerance | Status | measurementCommit | writerCommit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `C1.json` | Pin 4 / pin 10 magnitude and phase | small-signal AC | 7 (every variant) | ±0.5 dB magnitude, all grid points 20 Hz to the 20 kHz grid point inclusive; stock, studio trick and the direct path. No tolerance on pin 4's own phase | approved | 9b8b2865 | 9b8b2865 |
| `C2.json` | Relative phase | small-signal AC | 2 (stock, studio trick) | ±3 deg stock, all grid points 20 Hz to the 20 kHz grid point inclusive; ±2 deg studio trick, grid points from 251.785 Hz (labelled 252 Hz) to the 20 kHz grid point inclusive | approved | 9b8b2865 | 9b8b2865 |
| `C3.json` | Static gain and boost against level | transient, settled | 24 (3 variants × 8 frequencies) | ±0.5 dB, every level and frequency; stock, studio trick and the direct path | approved | 98fa6eba | 9b8b2865 |
| `C4.json` | Frequency response at level | transient, settled | 15 (3 variants × 5 levels) | ±0.5 dB, all grid points 20 Hz to the 20 kHz grid point inclusive; stock and studio trick | approved | 98fa6eba | 9b8b2865 |
| `C5.json` | Maximum enhancement (boost against frequency), with its C3 check | derived from C1 | 2 (stock, studio trick) | ±0.5 dB; stock and studio trick | approved | 9b8b2865 | 9b8b2865 |
| `C6.json` | Detector timing after a level step (afterDrive basis) | transient, level step | 4 (2 variants × 2 frequencies) | ±10% model agreement, valid afterDrive t10/t90 times (non-null cells); stock and studio trick | approved | 98fa6eba | 9b8b2865 |
| `gain-stage.json` | Gain-stage sweep: gain from each band's stimulus node to its compressor output net against forced control voltage and level | transient, settled | 7 (band and frequency: 1 at 100 and 1000 Hz, 2 at 1000 Hz, 3 at 1000 and 5000 Hz, 4 at 1000 and 15000 Hz) | fitting data; no tolerance | fitting data | 61ef8ee1 | e5d33dda |
| `gain-stage-range.json` | Gain-stage control-voltage range: small-signal gain at 1 kHz and FET Vgs against forced control voltage | small-signal AC | 4 (one per band) | fitting data; no tolerance | fitting data | 61ef8ee1 | e5d33dda |
| `control-voltage.json` | Control-line voltage in the running card (closed loop) at 1 kHz, zero signal and -45, -40 and -30 dBV at pin 10, with the compressor and pin-4 gains | transient, settled | 4 (one per band) | diagnostic; no tolerance | diagnostic | d16cd3d2 | 643b294a |
| `detector-stages.json` | Each band's detector stages in the running card (closed loop) at 1 kHz, the control-voltage runs again: the mix, amplifier collector and currents, both phase-splitter outputs and running gains, rectifier, pre-integrator and follower, with every control-voltage column | transient, settled | 4 (one per band) | diagnostic; no tolerance | diagnostic | 00ac417d | e563f9dc |
| `detector-stages-traces.json` | Replay traces for `detector-stages.json` (not a curve fixture): per band and run, the last 20 cycles before the chosen stop at 64 points per cycle, for nine nodes | transient, settled | 16 entries (4 bands × 4 runs) | diagnostic; no tolerance | diagnostic | 00ac417d | e563f9dc |

The full commits: 9b8b286566ce41052b718b1725ff3f7fbf88e7e9 (writer for every fixture, and the
measurement commit of C1, C2 and C5) and 98fa6eba2085f4224e50449ffa2fef5b3e5276f0 (launch commit
of the large-signal run). The data rows are the same as at the earlier writer commits e68f27db
and f66d7d53; only commit fields and C6's descriptive fields changed.

The gain-stage fixtures: 61ef8ee1819a8a384836a1e56e82a6062b0f84d9 (launch commit of the
gain-stage run, and the commit of every range file) and e5d33ddaf3f8ce540356a0dd0f65937464b88081
(writer). The data rows are the same as at the first writer commit c8ecb26d; only writerCommit,
levelReference, method.stimulus and the notes changed. The range series are in their own file because a range series and its band's 1 kHz
sweep series carry the same variant and coordinates, which one fixture may not hold twice.

The control-voltage fixture: d16cd3d2d64d2488fa3bcd2860ccd51ac9e3a014 (launch commit of the
control-voltage run, carried by all four logs) and 643b294aa64079a26a36c1ef2adb7bb96cd8f776
(writer). It is **diagnostic (not fitting data, not an acceptance curve)**, with no tolerance.
Its published C3 gains are pinned to C3.json's blob at the launch commit (in its notes). Its
report is `docs/cat22/control-voltage.md`.

The detector-stages fixture and its traces: 00ac417dd82513263828cc92c5b0cfe1d54ef9ea (launch
commit of the detector-stages run, carried by all four logs) and
e563f9dc1cce73f6ceb17900cc759cfa319ee36a (writer). The data rows are the same as at the first
writer commit 00ac417d; only writerCommit and the collector-balance note changed. It is
**diagnostic (not fitting data, not an acceptance curve)**, with no tolerance. Its notes pin
control-voltage.json's blob at the launch commit. `detector-stages-traces.json` is not a curve
fixture: it has its own format (`cat22-detector-stages-traces`, validated by
`validateDetectorStagesTraces` in `tools/cat22-reference/detector-stages-traces.ts`) and the
fixture's provenance. The report is `docs/cat22/detector-stages.md`.

Notes on reading them:

- The direct path and the single-band variants are non-reference combinations, for internal
  correctness only (`internalCorrectnessOnly: true`).
- C3: a boost is a reference only where `boostValid` is true.
- C6: by operator decision (2026-12-11), `afterDrive` is the timing basis: the detector's own
  response after the drive change. raw is kept as a reference measurement: it times the drive
  step, which the direct path carries to pin 4 within the first cycle. The column order is
  unchanged (raw columns first); read the afterDrive columns as the measurement.
- C6: a time column holds seconds only where the time is valid; otherwise it is null, and the
  status and flag columns say why. `resolutionLimited` applies the 3-cycle rule, including
  where one crossing is not resolved and the other lies under 3 cycles after the step. Every
  raw time cell is null.
- C6's ±10% is approved by the operator (2026-12-11) as a model-agreement figure, like C1-C5's
  ±0.5 dB: a C6 pass means the timing matches the nominal model, not a real CAT22. C6 timing
  depends strongly on FET values that are Estimated; the sensitivity figures A (875%) and
  B (6572%) were not approved and are kept as evidence of that hardware uncertainty
  (`docs/cat22/reference-curves.md`, "Timing sensitivity and the C6 tolerance").
- acfx vendors these fixtures and this README; its `VENDORED.md` records the source commit.

## Unsettled points

None. Every point settled under the 0.2% two-window rule:

| Fixture | Points | Unsettled |
| --- | --- | --- |
| C3 | 1704 | 0 |
| C4 | 465 | 0 |
| C6 | 32 steps, before and after the step | 0 |

C1, C2 and C5 are small-signal AC or derived from it, and have no settling.

control-voltage: all four runs settled under its own rule (C3's rule on pin 4 and a 1 mV
control-mean agreement over 100-cycle windows, decision 3 of its plan); 0 unsettled.

## Regenerating

The writers refuse a dirty tree under `circuits/`, `lib/` and `tools/cat22-reference/` (this
directory excepted), so commit code first. The transient writer refuses any log whose
measurement manifest differs from the current files.

1. The large-signal run (C3, C4, C6 and the refined G4 sweep), detached:

   ```
   mkdir -p build/cat22-reference
   nohup bash tools/cat22-reference/run-all.sh > build/cat22-reference/run.log 2>&1 &
   ```

2. C3, C4 and C6, from the finished logs:

   ```
   bun tools/cat22-reference/write-transient.ts
   ```

3. C1, C2 and C5, with C5's check against the written C3:

   ```
   bun tools/cat22-reference/write-ac.ts --c5-check circuits/cat22/reference/fixtures/C3.json
   ```

4. The gain-stage fixtures, from the finished gain-stage run in `build/cat22-reference/gain-stage/`
   (plan `docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md`); the writer refuses a
   run with two launch commits or another measurement manifest:

   ```
   bun tools/cat22-reference/write-gain-stage.ts
   bun tools/cat22-reference/report-gain-stage.ts
   ```

5. The control-voltage fixture, from the finished run in `build/cat22-reference/control-voltage/`
   (plan `docs/superpowers/plans/2026-12-12-cat22-control-voltage.md`), and its deck-identity
   check against C3's measurement commit:

   ```
   bun tools/cat22-reference/write-control-voltage.ts
   bash tools/cat22-reference/historical-deck.sh
   ```

The sensitivity record and the refined G4 sweep are not fixtures. They are in `docs/cat22/data/`
(`bun tools/cat22-reference/write-sensitivity.ts`;
`bun tools/cat22-reference/write-g4-refined.ts --merged build/g4-merged.json`).

`bun test tests/circuits/cat22-reference-fixtures.test.ts` validates every fixture here.
