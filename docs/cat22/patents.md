# Patent circuit disclosures

Task 3 of the CAT22 source search. It reads the patent rows of `sources.md` and records, per
patent, which figures disclose which Cat. 22 block, with the passage that ties each figure
to its block.

Status as of 2026-12-09, compiled by the Task 3 agent from the patent PDFs served by Google
Patents (`patentimages.storage.googleapis.com`, linked from each `url` in `sources.md`).
Column and line numbers are read from the printed patent pages: the column number at the
head of each column and the 5-line numbering in the gutter. Quotes are from the printed
page, not from Google Patents' OCR text.

## How to read this document

- **What a patent passage is evidence of.** A quoted passage or a figure is **Documented**
  (section 5.3) for *the patent's embodiment*. None of these patents names the Cat. 22. The
  `CAT22 block(s)` column records which block of the Cat. 22 the figure has the *function*
  of. It is this document's reading of the patent. It is not evidence that the Cat. 22
  uses that circuit or those values. Whether it does is for Task 4, against the Cat. 22
  drawings.
- **How the block vocabulary is read here.** The vocabulary is fixed by the plan; its
  meanings are not defined there. This document reads it as follows, and the controller
  should correct the reading if it is wrong:
  - `band1-filter` … `band4-filter`: the filter selecting band 1 … band 4. Band *n* is the
    patent's own "Path *n*" or "Filter *n*". That this numbering matches the Cat. 22's band
    numbering was not established here; Task 4 settled it against the Cat. 22 drawing: it
    matches for US 3,903,485 and US 5,907,623, and for US 3,846,719 in order only
    (`manuals.md`, "Does the patents' "Path n" match the Cat. 22's band n").
  - `band2-derivation`: how the band 2 signal is obtained (its own filter, or a
    subtraction of other bands).
  - `gain-element`: the variable-resistance element the control voltage acts on (the
    patents' "linear limiter" attenuator).
  - `detector`: the control-signal pick-off and the control amplifier ahead of the
    rectifier.
  - `rectifier`: the rectifier and the smoothing network that turns its output into the
    control voltage.
  - `limiter`: the non-linear (clipping) limiter that follows the linear limiter.
  - `summation`: the adders that combine band outputs and the straight-through path.
  - `io-stages`, `calibration`: input and output stages; the reference-level and
    calibration circuitry.
- **Topology complete for block.** `full`: the block is drawn at component level with
  every connection; `partial`: some of the block is drawn at component level and some as
  boxes; `block-diagram`: boxes only.
- **Figures.** Every figure marked as extracted is in `patents/` as
  `<patent>-fig<n>.png`, cropped from the patent's drawing sheet. Figure numbers are the
  patent's own.

## Patents read

| id | patent | A-type relevant | figure table |
| --- | --- | --- | --- |
| src-us3846719 | US 3,846,719 | yes | [below](#us-3846719) |
| src-us3903485 | US 3,903,485 | yes | [below](#us-3903485) |
| src-us3972010 | US 3,972,010 | yes, same drawings as US 3,903,485 | [below](#us-3972010) |
| src-us3818244 | US 3,818,244 | gain-element only | [below](#us-3818244) |
| src-us5907623 | US 5,907,623 | yes, as prior art in a third-party patent | [below](#us-5907623) |
| src-us3631365 | US 3,631,365 | no | [one line](#not-a-type-or-not-read) |
| src-usre28426 | US Re. 28,426 | no | [one line](#not-a-type-or-not-read) |
| src-us3665345 | US 3,665,345 | no | [one line](#not-a-type-or-not-read) |
| src-us3729693 | US 3,729,693 | no | [one line](#not-a-type-or-not-read) |
| src-us3828280 | US 3,828,280 | no | [one line](#not-a-type-or-not-read) |
| src-gb1279634 | GB 1,279,634 | not obtained | [one line](#not-a-type-or-not-read) |
| src-gb1438711 | GB 1,438,711 | not obtained | [one line](#not-a-type-or-not-read) |

The two Dolby patents in the first rows share one specification lineage. US 3,903,485
states its parent chain back to Ser. No. 569,615 (filed 1966-08-02), and says the
continuation of that 1966 application issued as "Pat. No. 3,846,719" (US 3,903,485,
col. 1, ll. 3-14). US 3,828,280 says British Pat. Nos. 1120541 and 1253031 correspond to
U.S. Ser. Nos. 397,159 and 395,562 (US 3,828,280, col. 1, ll. 51-56), the application
numbers of US 3,846,719 and US 3,903,485. The two texts differ on band edges, gains and
time constants. Both versions are recorded below and neither is preferred.

## US 3,846,719

R. M. Dolby, "Noise reduction systems", issued 1974-11-05. Continuation of Ser. No.
173,261 (col. 1, ll. 1-3). Figs. 1-6 are video circuits and Fig. 12 is a set of curves;
they are not extracted. The audio part starts at col. 6, l. 61.

| figure | shows | CAT22 block(s) | part values present (y/n) | topology complete for block |
| --- | --- | --- | --- | --- |
| Fig. 7 ([png](patents/us3846719-fig7.png)) | Four-band audio compressor: straight-through path 64, filters 1-4 (labelled 30-150 c/s, 150 c/s-1.5 kc/s, 1.5-5 kc/s, 5-20 kc/s), limiters 1-4, amplifiers 74 with attenuators 86 (labelled +10, +10, +10, +15 db), non-linear limiter 87 in path 4 only, adder 85 for the band outputs, adder 84 with the main path (labelled 0 db), switch 83 to an auxiliary output | band1-filter, band2-derivation, band3-filter, band4-filter, summation, limiter | y (band edges and gains, as labels) | block-diagram |
| Fig. 8 ([png](patents/us3846719-fig8.png)) | Limiter for path 1: balanced diode attenuator D1, D2 driven by transistors Q1, Q2; amplifier 94 fed by a "+" summing feedback 93 (from the output) and feed-forward 95 (from the input); transformer T1 with full-wave rectifier D3, D4; smoothing C7, R7; "CONTROL VOLTAGE" to Q1 | gain-element, detector, rectifier | y (on the drawing; listed below) | gain-element: full; rectifier: full; detector: partial (amplifier 94 is a box) |
| Fig. 9 ([png](patents/us3846719-fig9.png)) | Smoothing network replacing C7, R7 of Fig. 8: R8, two series Rs with diodes D5, D6 across them, C7A, C7B | rectifier | n | full |
| Fig. 10 ([png](patents/us3846719-fig10.png)) | Smoothing network: pre-integrator R9, C8, emitter follower 96, R10 with anti-parallel diodes D7, D8, integrator capacitor C9 | rectifier | n | full |
| Fig. 11 ([png](patents/us3846719-fig11.png)) | Variable cut-off filter and limiter for path 4 of a modified compressor: high-pass C10, L1, R11 shunted by voltage-controlled resistance 108, amplifier 110, rectifier and filter 112. Outside the vocabulary: a sliding-band variant in which paths 2 and 3 are omitted | band4-filter (variant), gain-element, rectifier | n | partial |

Passages tying figures to blocks:

- **Fig. 7, bands and paths.** Col. 6, ll. 61-68 to col. 7, l. 7: "Turning now to audio
  signals, the only fundamental difference from video systems lies in the need for linear
  limiting owing to the lack of preservation of phase in audio information channels. A
  noise reduction path is necessary for a high frequency band, say 5kc/s to 20kc/s and
  usually for a low frequency band, say 30c/s to 150c/s. For a high quality system further
  paths are preferably provided to cover say 150c/s to 1.5kc/s and 1.5kc/s to 5kc/s. The
  resulting compressor circuit is shown in FIG. 7 and includes a straight-through path
  64, adder 84, amplifiers 74 for the four paths, each with its attenuator 86, filters 66,
  68, 70 and 72 for the four bands, separate, linear limiters 76, 78, 80 and 82 and
  further path combining means 85."
- **Fig. 7, band filters.** Col. 7, ll. 24-25: "The filters 66 etc. may be conventional,".
  No filter circuit is given; band 2 is drawn as its own filter (filter 2, 68), not as a
  derivation.
- **Fig. 7, limiter 87.** Col. 9, ll. 28-32: "Such a non-linear limiter 87 is shown in path
  4 only of FIG. 7 (since it is an optional feature) and its effect is to clip
  symmetrically the output of the linear limiter 82 when a large suddenly applied signal
  passes therethrough".
- **Fig. 8.** Col. 7, ll. 46-47: "FIG. 8 shows suitable limiter circuit, the component
  values being appropriate to path 1, i.e., limiter 76." Col. 7, ll. 54-55 then read
  "Referring to FIG. 7, the dynamic resistances of diodes D1 and D2"; the parts named are
  those of Fig. 8, so "FIG. 7" there appears to be a misprint for Fig. 8.
- **Fig. 8, rectifier.** Col. 8, ll. 9-13: "The amplifier 94 drives the full wave rectifier
  circuit T1, D3, and D4, charging the smoothing capacitor C7. Resistor R7, in combination
  with C7, produces a time constant of one second, which is suitable for the signals
  handled by the low frequency channel."
- **Fig. 8, detector.** Col. 8, ll. 20-23: "The essential signal to the amplifier 94 is that
  provided by feedback connection 93. The feed-forward connection 95 is optional and
  provides for the above-mentioned cut-off of the output at about −10dB." Col. 8,
  ll. 25-29: band-pass filters may be put "into each of the control amplifiers 94".
- **Fig. 9.** Col. 8, ll. 52-54: "the circuit shown in FIG. 9 may replace the capacitor C7
  and resistor R7 in FIG. 8."
- **Fig. 10.** Col. 9, ll. 5-7: "a further refinement has been devised (FIG. 10)." Col. 9,
  ll. 9-10 say the pre-integrator "can of course also be of the type shown in FIG. 18"; the
  patent has no Fig. 18, so this appears to be a misprint (Fig. 9 is the likely meaning;
  not verified).
- **Fig. 11.** Col. 9, ll. 44-56: "In a modified embodiment of the audio compressor or
  expander paths 2 and 3 in FIG. 7 are omitted and the limiting action in paths 1 and 4 is
  achieved by moving the top and bottom cut-off frequencies of the respective bands
  respectively down and up whenever the path output exceeds a certain level. … FIG. 11
  shows a suitable filter and limiter circuit for achieving this."

Values stated in the text:

| value | where |
| --- | --- |
| Band edges: high band "say 5kc/s to 20kc/s"; low band "say 30c/s to 150c/s"; further paths "say 150c/s to 1.5kc/s and 1.5kc/s to 5kc/s" | col. 6, ll. 65-68; col. 7, l. 1 |
| Suggested path gains: Path 1 30c/s-150c/s 10dB; Path 2 150c/s-1.5kc/s 10dB; Path 3 1.5kc/s-5kc/s 10dB; Path 4 5kc/s-20kc/s 15dB | col. 7, ll. 9-13 (table) |
| Limiter "may commence to act at about −40dB, full limiting being achieved at about −30dB"; optional output decrease above −30dB, "falling to a negligable value at say −10dB" | col. 7, ll. 26-34 |
| Fig. 8 values are "appropriate to path 1, i.e., limiter 76" | col. 7, ll. 46-47 |
| D1, D2 "may be any diodes having suitable high-slope low saturation voltage characteristics, such as germanium type 0A81"; Q1, Q2 "should have low leakage currents and matched betas" | col. 7, ll. 54-60 |
| R7, C7 time constant "one second" | col. 8, ll. 11-12 |
| Feed-forward 95 gives the output cut-off "at about −10dB" | col. 8, ll. 22-23 |
| Path 4 release time constant "as small as 2 milliseconds, (compared with times of the order of 0.3 to 7 sec. ordinarily associated with compression or limiting)" | col. 8, ll. 40-43 |
| With a non-linear limiter following, "an attack time of at least a millisecond"; overshoot "limited to say 1 or 2dB" | col. 9, ll. 26-34 |
| Fig. 11 variant: path 4 boosts "from 2kc/s upwards"; slope "12dB/octave when resistance 108 is high impedance", may fall to 6dB/octave; rectifier-filter 112 time constants "of the order of 100 milliseconds for the high frequency channel and a few tenths of a second for the low frequency channel" | col. 9, ll. 52-53 and 67-68; col. 10, ll. 1-3 and 7-10 |

Values on the Fig. 8 drawing (sheet 5 of 7): C1 10µf; C2 10µf; R1 2·2K; R2 2·2K; R3 22K;
R4 22K; R5 15K; R6 2·2K; D1, D2 OA10; Q1 OC201; Q2 DT1612; C3 ·01µf; C5 ·01µf; C4 500pf
and C6 500pf (both drawn as variable); C7 10µf; R7 100K; supply −16V; a −2V node; R7
returned to "−BIAS". T1, D3, D4 and amplifier 94 carry no value or type. The drawing's
OA10 for D1, D2 differs from the text's "such as germanium type 0A81" (col. 7, l. 57).

## US 3,903,485

R. M. Dolby, "Compressors, expanders and noise reduction systems", issued 1975-09-02.
Continuation chain back to Ser. No. 569,615, filed 1966-08-02 (col. 1, ll. 3-14). Figs.
1-16 are general principles and video circuits and are not extracted; Figs. 19 and 24-25
are curves and system or variable-mode arrangements, not circuits of a block. The audio
part is "Audio Noise Reduction Systems", col. 14, l. 54 to col. 18, l. 56.

| figure | shows | CAT22 block(s) | part values present (y/n) | topology complete for block |
| --- | --- | --- | --- | --- |
| Fig. 17 ([png](patents/us3903485-fig17.png)) | Further paths of a professional audio system: filter paths 1-4 (106), linear limiters 1-4 (107) each controlled by a signal 108 taken from both the limiter input and the path output, non-linear limiters 1-4 (109), adder 110, final non-linear limiter 111 | band1-filter, band2-derivation, band3-filter, band4-filter, detector, limiter, summation | n | block-diagram |
| Fig. 18 ([png](patents/us3903485-fig18.png)) | Type I compressor: straight-through path 64, filter paths 1-4 (66, 68, 70, 72), limiters 1-4 (76, 78, 80, 82), amplifiers 74, attenuators 86, a non-linear limiter 87 in each path, adder 85, adder 84 (main path labelled 0 db), switch 83 to an auxiliary output | band1-filter, band2-derivation, band3-filter, band4-filter, limiter, summation | n | block-diagram |
| Fig. 18A ([png](patents/us3903485-fig18a.png)) | The same blocks as Fig. 18 in the Type II configuration (the further paths take their input from the compressor output) | band1-filter, band2-derivation, band3-filter, band4-filter, limiter, summation | n | block-diagram |
| Fig. 20 ([png](patents/us3903485-fig20.png)) | Limiter for path 1; the drawing matches US 3,846,719 Fig. 8, values included | gain-element, detector, rectifier | y (on the drawing) | gain-element: full; rectifier: full; detector: partial |
| Fig. 21 ([png](patents/us3903485-fig21.png)) | Smoothing network replacing C7, R7 of Fig. 20; matches US 3,846,719 Fig. 9 | rectifier | n | full |
| Fig. 22 ([png](patents/us3903485-fig22.png)) | Pre-integrator and integrator smoothing network; matches US 3,846,719 Fig. 10 | rectifier | n | full |
| Fig. 23 ([png](patents/us3903485-fig23.png)) | Variable cut-off filter and limiter; matches US 3,846,719 Fig. 11. The text numbers its parts 140, 142, 148; the drawing still reads 110, 112, 108 | band4-filter (variant), gain-element, rectifier | n | partial |

Passages tying figures to blocks:

- **Fig. 17, bands.** Col. 14, ll. 61-68 to col. 15, l. 3: "With regard to professional
  audio noise reduction systems, the further paths shown in FIG. 17 give good results.
  There are four further paths, Path 1 to Path 4 respectively assigned to four frequency
  bands: 80 Hz low-pass; 80 Hz – 3 KHz band-pass; 3 KHz high pass; and 9 KHz high-pass. The
  filters 106 are followed by identical linear limiters 107 having transfer
  characteristics similar to that shown in FIG. 4 (b). Each limiter is controlled by a
  rectified and smoothed control signal 108 obtained from a combination of the input
  signal to the limiter, and the path output signal".
- **Fig. 17, limiters and adder.** Col. 15, ll. 5-13: "Non-linear limiters 109 (diode
  clipper circuits) follow the linear limiters, their function being to limit the
  amplitudes of transients passed during the limiter attack period (about 1 ms). The
  outputs of the four bands are then combined in an adder 110, which can be followed by a
  further non-linear limiter 111. The further non-linear limiter clips the summed transient
  signals of the non-linear limiter in the several bands, thereby resulting in minimal
  overshoot."
- **Fig. 18 and Fig. 18A.** Col. 15, ll. 17-25: "The compressor circuit is shown again in
  FIG. 18, in slightly more detail in Type I configuration and includes a straight-through
  path 64, adder 84, filters 66, 68, 70 and 72 for the four bands, separate, linear
  limiters 76, 78, 80 and 82 and further path combining means 85, it being understood that
  each path includes such amplifiers and attenuators as are necessary, e.g. amplifiers 74
  and attenuators 86. FIG. 18A shows the corresponding Type II compressor."
- **Fig. 20, gain element.** Col. 15, ll. 54-55: "FIG. 20 shows a suitable limiter circuit,
  the component values being appropriate to path 1, i.e. limiter 76." Col. 15, ll. 62-67
  and col. 16, ll. 1-5: "Referring to FIG. 20, the dynamic resistances of diodes D1 and D2
  are controlled by the current passing through silicon transistors Q1 and Q2. Resistive
  voltage dividers are formed by R3 and D1 and by R4 and D2, the balanced connection
  cancelling out the signals produced by the control current. When Q1 and Q2 are in the
  cutoff condition the input signal will be passed to the output at essentially unaltered
  level, while if a control voltage is applied to Q1, the dynamic resistance of the diodes
  will be reduced and the output signal will be attenuated."
- **Fig. 20, rectifier.** Col. 16, ll. 14-18: "The amplifier 94 drives the full wave
  rectifier circuit T1, D3, and D4, charging the smoothing capacitor C7. Resistor R7, in
  combination with C7, produces a time constant of one second, which is suitable for the
  signals handled by the low frequency channel."
- **Fig. 20, detector.** Col. 16, ll. 26-30: "The signal to the amplifier 94 can be provided
  by a feedback connection 93 or by a feed-forward connection 95 or by both connections to
  provide for the above-mentioned cut-off of the output at about −10 dB." (US 3,846,719
  instead calls feedback 93 "essential" and feed-forward 95 "optional", col. 8, ll. 20-22.)
- **Fig. 21.** Col. 16, ll. 60-62: "the circuit shown in FIG. 21 may replace the capacitor C7
  and resistor R7 in FIG. 20."
- **Fig. 22.** Col. 17, ll. 12-14: "a further refinement has been devised (FIG. 22)."
- **Fig. 23.** Col. 17, ll. 54-67: "In a modified embodiment of the audio compressor or
  expander the limiting action in paths 1 and 4 is achieved by moving the top and bottom
  cut-off frequencies of the respective bands respectively down and up whenever the path
  output exceeds a certain level. … FIG. 23 shows a suitable filter and limiter circuit for
  achieving this." The certificate of correction at the end of the patent reads "In FIG. 23,
  change '108' to --148--" (OCR text; the drawing as printed still reads 108).

Values stated in the text:

| value | where |
| --- | --- |
| Band edges: "80 Hz low-pass; 80 Hz – 3 KHz band-pass; 3 KHz high pass; and 9 KHz high-pass" | col. 14, ll. 64-66 |
| Limiter attack period "about 1 ms" | col. 15, l. 8 |
| Limiter "may commence to act at about −40 dB, full limiting being achieved at about −30dB"; optional output decrease above −30 dB, "falling to a negligible value at say −10 dB", desirable where "15 dB" of noise reduction is required | col. 15, ll. 35-45 |
| Fig. 20 values are "appropriate to path 1, i.e. limiter 76" | col. 15, ll. 54-55 |
| R7, C7 time constant "one second" | col. 16, ll. 16-17 |
| Output cut-off "at about −10 dB" | col. 16, ll. 29-30 |
| Path 4 "may have a recovery time-constant as small as a few milliseconds, (compared with times of the order of 1 sec. ordinarily associated with compression or limiting)" | col. 16, ll. 47-50 |
| Overshoot "limited to say 1 or 2 dB with a full amplitude signal" | col. 17, ll. 44-46 |
| Fig. 23 variant: path 4 boosts "from 2 KHz upwards"; slope "12 dB octave when resistance 108 is high impedance", may fall to 6 dB/octave; rectifier-filter 142 time constants "of the order of 100 milliseconds for the high frequency channel and a few tenths of a second for the lower frequency channel" | col. 17, ll. 64-65; col. 18, ll. 10-15 and 20-23 |

Values on the Fig. 20 drawing (sheet 16): the same parts and values as US 3,846,719 Fig. 8,
listed above.

Differences from US 3,846,719, each Documented in its own patent: band edges (80 Hz,
3 kHz, 9 kHz here; 150 c/s, 1.5 kc/s, 5 kc/s there); the path 4 time constant ("a few
milliseconds" against "2 milliseconds"; "1 sec." against "0.3 to 7 sec."); a non-linear
limiter in every path (Fig. 18) against path 4 only (Fig. 7); the path gains appear only in
US 3,846,719.

## US 3,972,010

R. M. Dolby, "Compressors, expanders and noise reduction systems", issued 1976-07-27; a
division of the application that became US 3,903,485. Its 18 drawing sheets carry the same
figures, with the same numbers, as US 3,903,485 (compared sheet by sheet at low
resolution), and its description has the same audio text ("80 Hz low-pass; 80 Hz - 3 KHz
band-pass; 3 KHz high pass: and 9 KHz high-pass", found in the OCR text; column and line
not mapped). Its two claims are to a compressor/expander switchable between modes, which
is not a block in the vocabulary. The figure table is the one for US 3,903,485; no figure
is extracted twice.

## US 3,818,244

R. M. Dolby and D. P. Robinson, "Limiters for noise reduction systems", issued 1974-06-18.
It is relevant to `gain-element` only. Col. 1, ll. 5-11 name "British Pat. No. 1,120,541
which, in particular, describes the use of the voltage-current characteristics of diodes in
a balanced configuration to effect the required limiting" (the diode attenuator of
US 3,846,719 Fig. 8), and col. 1, ll. 21-24 say the distortion reduction "is particularly
important in syllabic compressors and expanders intended for audio applications". Nothing
in the patent says the Cat. 22 uses a FET limiter.

| figure | shows | CAT22 block(s) | part values present (y/n) | topology complete for block |
| --- | --- | --- | --- | --- |
| Fig. 1 ([png](patents/us3818244-fig1.png)) | Shunt FET 12 after series R1, amplifier 9 (gain A), amplifier 15 (gain B) feeding back half the FET output voltage through smoothing capacitor C1; control voltage generator 14 as a box | gain-element (also detector, rectifier as one box) | n | gain-element: partial (amplifiers are boxes) |
| Fig. 2 ([png](patents/us3818244-fig2.png)) | As Fig. 1, with C1 split into C2, C3 as a divider | gain-element | n | partial |
| Fig. 3 ([png](patents/us3818244-fig3.png)) | Phase splitter 16, equal resistors R2, R3, FET 12 across the balanced line, differential amplifier 17 | gain-element | n | partial |
| Fig. 4 ([png](patents/us3818244-fig4.png)) | Two shunt FETs 18, 19 behind R4/R6 and R5/R7, bias source 20 in the gate of FET 19 | gain-element | n | partial |
| Fig. 5 ([png](patents/us3818244-fig5.png)) | Fig. 4 combined with the Fig. 1 feedback through C1 | gain-element | n | partial |
| Fig. 6 ([png](patents/us3818244-fig6.png)) | Fig. 4 with the first FET in the Fig. 3 balanced configuration | gain-element | n | partial |

Passages tying figures to blocks:

- **Fig. 1.** Col. 3, ll. 6-10: "In FIG. 1 an input terminal 10 is connected to an output
  terminal 11 through a series resistor R1 and an amplifier 9 with gain A. The signal path
  is shunted by a FET 12 connected between the terminal 11 and ground." Col. 3, ll. 15-18:
  "the limiter control signal may be derived by rectifying and smoothing the input to
  and/or the output from the limiter."
- **Fig. 2.** Col. 3, ll. 36-43: "In FIG. 2 the factor of a half is introduced differently.
  … The smoothing capacitor C1 is split into capacitors C2 and C3".
- **Fig. 3.** Col. 3, ll. 44-54: "In FIG. 3 the input terminal 10 is connected to a phase
  splitter 16 whose two outputs are connected through two equal resistors R2 and R3 to the
  two inputs of a differential amplifier 17."
- **Fig. 4.** Col. 3, ll. 55-56: "FIG. 4 shows a limiter in which two FET's are used to
  simplify obtaining the required characteristics."
- **Fig. 5.** Col. 4, ll. 44-45: "FIG. 5 illustrates one way of combining the advantageous
  features of FIGS. 1 and 4."
- **Fig. 6.** Col. 4, ll. 55-56: "FIG. 6 illustrates one way of combining FIGS. 3 and 4."

Values stated in the text: R4 and R6 "may be 10K and 4.7K respectively, for example", the
first attenuator providing "only a modest amount of attenuation (say 10 dB)" (col. 4,
ll. 20-22); accuracy held "even at relatively high values of attenuation (e.g., 30 dB)"
(col. 4, ll. 29-30); AB = ½ for Fig. 1 (col. 3, l. 26).

## US 5,907,623

L. Mercs and P. M. Embree (Sony), "Audio noise reduction system implemented through digital
signal processing", issued 1999-05-25. A third party's description of "Dolby A", given as
prior art in its Fig. 3. Its own embodiment (Figs. 4-7) is a digital decoder and is not a
Cat. 22 block. The Fig. 3 description is Documented as *this patent's statement* about
Dolby A, not as a Dolby document.

| figure | shows | CAT22 block(s) | part values present (y/n) | topology complete for block |
| --- | --- | --- | --- | --- |
| Fig. 3 ([png](patents/us5907623-fig3.png)) | "Prior art" Dolby A, drawn as a decoder: output 315 feeds an 80Hz LPF 335, a 3 kHz HPF 375 and a 9 kHz HPF 395; adder 355 subtracts the 80 Hz and 3 kHz filter outputs from the full signal to form the 80 Hz-3 kHz band; four control blocks set the gains of four amplifiers; adder 310 subtracts the amplifier outputs from the input 305 | band1-filter, band2-derivation, band3-filter, band4-filter, detector, gain-element, summation | y (corner frequencies, as labels) | block-diagram |

Passage tying the figure to its blocks: col. 5, ll. 51-65: "FIG. 3 shows how an analog
Dolby A noise reduction system implementation can be conceptualized as having a linear
filter part and a control part. The output signal 315 is fed through three linear filters
335 (80 Hz lowpass), 375 (3 kHz highpass), 395 (9 kHz highpass). Furthermore, the outputs
of the 80 Hz lowpass filter 335 and 3 kHz highpass filter 375 are subtracted out from the
output signal 315 in adder 355, giving a signal 352 in the frequency range 80 Hz to 3 kHz.
This signal, and the bandlimited signals produced by the three filters 335, 375, 395, are
input both to control blocks 325, 345, 365, 385 and to amplifiers 320, 340, 360, 380, whose
gains are determined by the outputs of the control blocks. The amplifier outputs are what
is subtracted from the input signal 305 in adder 310 to get the output signal 315."

Values stated in the text: band edges 80 Hz, 3 kHz, 9 kHz (col. 5, ll. 54-55); the four
bands "(a) below 80 Hz, (b) between 80 Hz and 3 kHz, (c) above 3 kHz, and (d) above 9 kHz"
(col. 6, ll. 1-3). The "second order Butterworth filters" of col. 6, ll. 36-38 are the
digital decoder's own filters and are **not** a value for the Cat. 22.

This is the only patent read that describes band 2 as a subtraction. The Dolby patents
above draw band 2 as its own filter (US 3,846,719 Fig. 7, filter 68; US 3,903,485,
"80 Hz – 3 KHz band-pass", col. 14, l. 65). Which the Cat. 22 does was open when this
document was written; Task 4 settled it from the Cat. 22 drawing and the 360 manual: band
2 is derived by subtraction (`manuals.md`, "Band 2: subtraction, or its own filter").

## Not A-type, or not read

- **US 3,631,365** (src-us3631365): not A-type. A sliding-band compressor for domestic
  recorders: "These embodiments are designed for operation at the upper end only of the
  audio signal band, as they are intended for use in conjunction with domestic tape
  recorders" (col. 2, ll. 7-10); Fig. 3 is "a type I sliding band compressor" (col. 2,
  ll. 24-25).
- **US Re. 28,426** (src-usre28426): not A-type. The reissue of US 3,631,365: its heading
  reads "Original No. 3,631,365, dated Dec. 28, 1971, Ser. No. 867,454" (OCR text,
  confirming the inference recorded in `sources.md`); same drawings and sliding-band
  description.
- **US 3,665,345** (src-us3665345): not A-type. It contrasts itself with the fixed-band
  further paths ("A plurality of further paths have to be used to cover the whole audio
  band", col. 1, ll. 34-40) and provides a single further path whose filter is "essentially
  high-pass or low-pass under limiting conditions" (col. 1, ll. 41-45).
- **US 3,729,693** (src-us3729693): not A-type. Record/playback switching for home tape
  recorders built on the further path of US 3,631,365 ("application (3) … particularly
  suited for use in conjunction with home audio tape recorders", col. 2, ll. 15-22).
  Mode switching is not a block in the vocabulary.
- **US 3,828,280** (src-us3828280): not A-type. It introduces "two further general classes
  of circuits, which will be called Type 3 and Type 4" (col. 1, ll. 62-64), built from
  "conveyors"; the A-type compressor of US 3,903,485 is Type I.
- **GB 1,279,634** (src-gb1279634): not obtained. Google Patents serves no PDF, no text and
  no figures for it (page fetched 2026-12-09). Its priority applications (51985/68 and
  36466/69) are those of US 3,631,365 and US 3,665,345, so it is probably the sliding-band
  family (inferred, not read).
- **GB 1,438,711** (src-gb1438711): not obtained. Google Patents serves no PDF, no text and
  no figures (page fetched 2026-12-09); an Espacenet image request was refused (HTTP 403).
  By its title ("Calibration oscillators for noise reduction systems") it may bear on
  `calibration`; unread, so it covers nothing here.

## Block summary

From the figure tables above, as of 2026-12-09. A block counts as covered when at least one
figure of a Dolby patent or of US 5,907,623 has its function, at any of the three topology
levels.

covered by patents: band1-filter, band2-derivation, band3-filter, band4-filter,
gain-element, detector, rectifier, limiter, summation / not covered: io-stages, calibration

At component level (`full`), only `gain-element` and `rectifier` are covered (US 3,846,719
Figs. 8-10; US 3,903,485 Figs. 20-22), and both for path 1 only, by the patents' own words.
The four band filters, `band2-derivation`, `limiter` and `summation` are disclosed as
block diagrams only, with corner frequencies in the text that differ between the two Dolby
patents. `detector` is `partial`: amplifier 94 is a box.
