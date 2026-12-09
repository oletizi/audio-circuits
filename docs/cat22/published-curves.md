# Published curves

Task 4 of the CAT22 source search. One row per published response curve of the Dolby
A-type (A301 or Cat. No. 22) found in the held sources. No curve is marked as held out of
fitting: that choice is the operator's, at the decision record.

Status as of 2026-12-09, compiled by the Task 4 agent from the private copies listed in
`sources.md`. Page numbers are PDF page indexes of the held files; a magazine's printed page
number is given as well. Curves are cited, not reproduced.

The `row id` column is added so that `same curve as` can name rows. "Same curve" means the
same figure reprinted (same panels and curve shapes; the panel captions may differ, as "Record" against "Compression"), judged by eye at screen
resolution, not by overlaying the scans. Rows marked the same should be treated as one
curve: if one is used for fitting, the others are not independent evidence.

## Curves

| row id | source id | figure/page | quantity (static gain \| frequency response \| phase \| timing) | conditions | revision | digitizable (y/n) | same curve as (row ids, or n/a) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| pc-01 | src-360-manual | Fig. 4.3 (a) "Record", PDF p. 13 (printed 4.3) | static gain | encoder input/output transfer characteristic; sketch with input and output axes marked only at -40 dB; no frequency stated | ed-360-manual (section 4, general principles; no Cat. 22 issue stated) | n (one scale mark per axis) | pc-04, pc-07 |
| pc-02 | src-360-manual | Fig. 4.3 (b) "Playback", PDF p. 13 | static gain | decoder transfer characteristic; same axes as pc-01 | as pc-01 | n | pc-05, pc-08 |
| pc-03 | src-360-manual | Fig. 4.3 (c) "Differential Component", PDF p. 13 | static gain | output of the side chain against input; same axes as pc-01 | as pc-01 | n | pc-06, pc-09 |
| pc-04 | src-361-manual | Fig. 4.3 (a), PDF p. 82 (printed 4.3) | static gain | as pc-01 | ed-361-manual (section 4; no Cat. 22 issue stated) | n | pc-01, pc-07 |
| pc-05 | src-361-manual | Fig. 4.3 (b), PDF p. 82 | static gain | as pc-02 | ed-361-manual (section 4; no Cat. 22 issue stated) | n | pc-02, pc-08 |
| pc-06 | src-361-manual | Fig. 4.3 (c), PDF p. 82 | static gain | as pc-03 | ed-361-manual (section 4; no Cat. 22 issue stated) | n | pc-03, pc-09 |
| pc-07 | src-audio-1968-dolby | June 1968 issue, Fig. 3 (a) "Compression", PDF p. 23 (magazine p. 21) | static gain | compressor transfer characteristic; axes marked only at -40 dB | host-a301 (the article describes the A301) | n | pc-01, pc-04 |
| pc-08 | src-audio-1968-dolby | June 1968 issue, Fig. 3 (b) "Expansion", PDF p. 23 | static gain | expander transfer characteristic | host-a301 | n | pc-02, pc-05 |
| pc-09 | src-audio-1968-dolby | June 1968 issue, Fig. 3 (c) "Differential Component", PDF p. 23 | static gain | side-chain output against input | host-a301 | n | pc-03, pc-06 |
| pc-10 | src-ew-1969-eargle | Fig. 3 "Dolby complementary compression-expansion action", PDF p. 32 (magazine p. 34) | static gain | three curves: A compression (record), B expansion (playback), C net (unity); input axis -40 to 0 dB and output axis -10 to -40 dB, ticks every 10 dB; 10 dB offsets marked; no frequency stated | host-a301 (the article describes the A301) | y (scale ticks every 10 dB on both axes) | n/a |

Count on 2026-12-09, from this table: 10 rows, which are 4 distinct curves (the Fig. 4.3 /
Fig. 3 triple, three curves reprinted three times; and the Electronics World figure). None
is a Cat. 22 measurement and none gives a frequency response, phase or timing curve.

## Found but not rows

- **Frequency response, described in words only.** For the A301, Dolby gives the record
  boost at low level as a uniform 10 dB up to about 5 kHz, rising smoothly to 15 dB at
  15 kHz and then level (`src-audio-1968-dolby`, June 1968, PDF p. 22, magazine p. 20). The
  same article gives how far each band reaches when its neighbour is blocked (about 120 Hz
  for band 1, down to about 1.8 kHz for band 3, down to about 5 kHz for band 4; PDF p. 23).
  These are statements, not curves. Documented, for the A301 (`host-a301`).
- **Static gain, tabulated test values, not curves.** The NRM Test Set Cat. No. 35 checks
  give AC levels at each compressor output for three conditions, Gain 16-18 mV, Law 1
  55-65 mV, Law 2 67-77 mV (`src-360-manual` p. 61; `src-361-manual` p. 67). Revision:
  `ed-360-manual` and `ed-361-manual` (manual text, not tied to a drawing issue).
- **The Cat. 35 compressor test conditions (read at 300 dpi; settles U4).** The image of
  `src-360-manual` p. 57 is legible at 300 dpi; only its text layer is garbled. Paraphrased,
  [ed-360-manual]:
  - Stimulus: the module's own tone oscillator output (pin A), attenuated in the test set
    (switch S2) and fed into the selected compressor's input pin, F, J, M or S for bands 1-4
    (p. 57, section 12.4 item 9). On the LoC sheet pins F, M and S are the bases of the
    band filters' output buffers (Q182, Q381, Q481, each behind 2.2K) and pin J is the band 2
    subtraction node at Q283's base (`transcription.md`), so the stimulus enters after the
    band filters.
  - Levels into the pin: 2 mV for Gain, 10 mV for Law 1, 50 mV for Law 2 (p. 57).
  - Measured at the compressor output pins B, H, L, R: Gain 16-18 mV, Law 1 55-65 mV, Law 2
    67-77 mV AC, 6-8 V DC (p. 58, section 12.5, items A-C; the same AC levels in the p. 61
    table at the Qn05 emitters).
  - Frequency: the oscillator is an 850 Hz multivibrator with an active filter giving a sine
    of about 2% distortion (p. 42, section 10.8); its Dolby Tone frequency modulation is
    disabled when it is used with the test set (p. 43, section 10.9).
  - DC on the control line (tp75/48/29/11) in the three conditions: 3.1, 3.5, 3.7 V
    (p. 61, high-impedance voltmeter).
  - **A second copy disagrees.** The Cat. 35 operating instructions bound into the same
    manual (p. 68, section 13, page footer "L78/6") give Law 2 as 40 mV in (not 50 mV) and
    Law 1 as 55-63 mV out (not 55-65 mV); Gain and Law 2 out agree. Both readings were made
    at full resolution; which is right, or whether they belong to different test-set
    versions (section 13 mentions a later LED-display model), is not established.
  - Not stated anywhere read: whether the mV figures are RMS, and the test set's source
    impedance at the pin (so whether 2/10/50 mV is open-circuit or loaded by the pin's
    source network).
- **Generic, not A-type.** `src-ew-1969-eargle` Fig. 2 (input-output curves of a fixed-gain
  amplifier, a compressor and an expander, PDF p. 31) and `src-360-manual` Fig. 4.1
  (conventional compandor, PDF p. 12) are illustrations of compandors in general.
- **Other systems.** `src-422-manual` reprints a B-type paper (PDF pp. 35-40) and the SR
  paper (PDF pp. 41-51). Their curves are B-type and SR curves.
- **No curves.** `src-re-1969-salm` (a feedback block diagram, Fig. 1, PDF pp. 50-51);
  `src-audio-1968-dolby` July 1968 (A301 construction and alignment; photographs and a
  changeover diagram); the Cat. 22 drawings.
- **Not held.** `src-jaes-1967-dolby` (R. M. Dolby, JAES 1967) is paywalled and not read;
  any curves it holds are not in this table.
