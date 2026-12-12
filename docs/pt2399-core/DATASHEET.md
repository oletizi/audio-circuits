# PT2399 datasheet figures, transcribed

**This file is a transcription of a third-party document, not a measurement of
anything in this repository.** `CLAUDE.md` sends measurements to a tool or a
test that re-runs them, because a figure in prose is a transcription with a date
on it. That rule is about figures this repository can re-derive. Nothing below
can be re-derived here: it is what a vendor printed about a part we buy, and the
only honest form for it is a transcription that names its source. The rule that
governs it is the other one — *transcription is evidence, not memory* — so every
figure below was read off the document named here, and anything the document does
not state is marked **NOT STATED** rather than filled in.

## The authority for this transcription

| | |
| --- | --- |
| Document | Princeton Technology Corp., *PT2399 Echo Processor IC* |
| Revision | **V1.6, February 2010** (9 pages) |
| Retrieved from | `https://static.chipdip.ru/lib/370/DOC004370558.pdf` |
| Retrieved on | 2026-12-09 |
| sha256 of the PDF | `5a51200a2942bd33980f950377a927e20fc61bdd634d8fa5e01857cb28b0d0f5` |

V1.6 is the authority because it is the only revision of the three read that
carries all of the pin descriptions, Table 1, the ratings and the characteristics
together. Two other revisions were read to check it, and the differences are
recorded under **Revision differences** below:

| Revision | Retrieved from | sha256 |
| --- | --- | --- |
| V1.2, September 2000 (5 pages) | `https://sound-au.com/pt2399.pdf` | `c6d272416e3051fb73d3e2aebe856cdf3153f0c4f4f3ca48b890d3dff8a2bcce` |
| V1.8, January 2017 (9 pages) | `https://atta.szlcsc.com/upload/public/pdf/source/20180713/C251578_4AA7801C075C55B88E7D863501D91A91.pdf` | `3dbfe9c9ffc81cc92dbab677398bf54b2327131721dc7c9ac7d14b3fe2e5804f` |

The PDFs are not committed. The sha256 above is what identifies the exact
document a later reader should be holding; a revision number alone is not enough,
because these are redistributed by many mirrors.

**What was NOT carried across:** the package mechanical drawings and their
dimension tables (pages 6-8), the block diagram on page 1, and the
auto-reset waveform drawing. Nothing electrical was left out.

## Pin description

Transcribed verbatim from V1.6 page 3. The `Pin Name` column is the datasheet's,
and it is the source of the symbol pin labels this repository's model carries as
`Net-(U1-CC0)`, `Net-(U1-LPF1-IN)` and so on.

| Pin | Name | I/O | Description |
| --- | --- | --- | --- |
| 1 | VCC | - | Analog supply voltage input |
| 2 | REF | - | Analog reference voltage (1/2VCC) |
| 3 | AGND | - | Analog ground |
| 4 | DGND | - | Digital ground |
| 5 | CLK_O | O | System clock output pin |
| 6 | VCO | I | VCO Frequency adjustment |
| 7 | CC1 | - | Current control 1 |
| 8 | CC0 | - | Current control 0 |
| 9 | OP1-OUT | O | OP amplifier 1 input/output. This pin can be used as |
| 10 | OP1-IN | I | modulated/Demodulated integrator by connecting capacitor |
| 11 | OP2-IN | I | OP Amplifier 2 input/output. This pin can be used as |
| 12 | OP2-OUT | O | Modulated/Demodulated Integrator by connecting Capacitor |
| 13 | LPF2-IN | I | Low pass filter 2 input/output pin |
| 14 | LPF2-OUT | O | Low pass filter 2 input/output pin |
| 15 | LPF1-OUT | O | Low pass filter 1 input/output pin |
| 16 | LPF1-IN | I | Low pass filter 1 input/output pin |

(The descriptions for 9/10, 11/12, 13/14 and 15/16 are each printed once across a
merged pair of rows; they are repeated here per pin rather than merged.)

**CC0 and CC1 are "Current control 0" and "Current control 1", and that is the
entire description the datasheet gives them.** It does not say what current they
control, what the 0.1 uF capacitors on them do, or what happens if those values
change. Anyone changing C4 or C5 on this board is operating with no datasheet
support at all.

**There is no compressor/expander in this part.** The description is ADC into a
44 Kbit internal RAM and back out through a DAC and a low-pass filter; pins 9-12
are the modulator/demodulator integrators of that converter. The word companding
does not appear in the document, and no compander block is shown.

## Pin 6, the VCO pin

What the datasheet states:

- Its name is `VCO` and its description is **"VCO Frequency adjustment"**. It is
  marked **`I`** — an input (V1.6 page 3).
- *"Overall delay time is determined by internal VCO clock frequency, and user
  can easy to change the VCO frequency by changing the external resistance."*
  (V1.6 page 1, Description.)
- In both application circuits (V1.6 page 2) the external element is a resistor
  from pin 6 to ground, and nothing else is on the pin.
- Application-circuit note: *"External Resistor having a value of 10 KΩ to 50 KΩ
  may be used. The recommended Resistor Value(R) is 10 KΩ. When the value of the
  Resistor (R) increases, the range of the Delay Time also increases."*
- Table 1 note 5: ***We do not recommend the “R” value below 1KΩ when power
  on.***

What the datasheet does **NOT** state, and these matter:

- **The voltage at pin 6: NOT STATED.** The 1/2 VCC figure printed in the
  datasheet belongs to **pin 2 (REF)**, a different pin. A widely repeated claim
  that pin 6 also sits at VCC/2 is not supported by anything in this document,
  and is not supported here either. **Measure it on the board before designing
  any current-mode drive around it.**
- **A maximum current into pin 6: NOT STATED.** There is no figure for it
  anywhere in the document. The only bound the datasheet gives on how hard pin 6
  may be driven is the 1 KΩ resistance floor above.
- **Whether pin 6 is current-programmed or voltage-programmed: NOT STATED.** The
  datasheet only ever describes an external resistance.

## A second source, and what the two of them imply about pin 6

ElectroSmash's PT2399 analysis
(`https://electrosmash.mas-effects.com/pt2399-analysis.html`, read 2026-12-09;
the page describes itself as rescued from a 2022 Wayback capture and is hosted
on an unofficial mirror) states *"The voltage at this pin is always 2.5V"* — but
it **asserts** that, with no measurement and no datasheet citation. On its own it
is the same unevidenced figure that circulates everywhere.

What is worth having is a different number on that page. It fits pin-6 **current**
to delay time:

> `Pin 6 current (mA) = 28.65 / (Delay msecs - 29.70)`

That fit used delay time and never used resistance. Princeton's Table 1 maps
resistance to delay time and never mentions current. So multiplying one by the
other yields a voltage that neither source computed, from columns that were never
fitted to each other — and if pin 6 is a fixed voltage into the external
resistor, that product is constant and equal to it.

**It is, at 2.5 V.** Across the 23 tabulated rows at or above note 5's 1 KΩ floor
the implied voltage runs 2.45 V to 2.84 V with a mean of 2.53 V, and across the
19 rows where Table 1 is finely stepped (R ≥ 2 KΩ) the two agree to within 5%.

`tests/circuits/pt2399-pin6-current.test.ts` re-derives that on every run. It
reads Table 1 out of **this file** rather than carrying a second copy, so editing
a value here breaks the test — which is the point, and is checked: mutating one
delay cell fails three of its six assertions.

**This is still not a measurement, and it cannot become one.** Both inputs are
publications; a shared error would be agreed with rather than caught. The bench
reading on the board is what would settle it. Until then, 2.5 V is a working
figure consistent with two independent sources rather than a remembered one.

Two further things that page adds, both design inputs:

- **It puts the minimum external resistance at 2 KΩ** — *"A minimum resistor (R)
  of 2K is always needed"* — stricter than Princeton's 1 KΩ, and it carries a
  section on an anti-latch-up circuit. Where the two disagree, the stricter
  figure costs nothing to honour.
- **It puts the practical range beyond Table 1**, at 35 ms to 600 ms, and says
  the delay *"could be extended up to 1 second at the expense of sound quality"*.
  It reports measured THD rising **to 3% and beyond** at long delays, against
  Princeton's 1% at 342 ms. Table 1's top row is not the part's limit; it is the
  limit of what Princeton tabulated.

## The anti-latch-up circuit on that same page, and what it reframes

Read 2026-12-10 from the same mirror. **The circuit's schematic is in images
(`pt2399_latch_up_circuit.png`, `PT2399_power-on.png`) which were not
retrievable, so its topology is NOT TRANSCRIBED here and must not be inferred
from the prose.** What the text states is below; what it does not state is
marked.

**LATCH-UP IS A POWER-ON PHENOMENON ON THAT PAGE, NOT A CONTINUOUS ONE, and
that is the part that matters.** Verbatim:

> *"if the delay resistance from pin 6 to ground is less than 2kΩ then the
> PT2399 may latch-up, which will make the chip to crash and stop."*

> *"If a very short delay time is required, ensure that the delay resistance is
> greater than 2kΩ for the first 400ms after power on."*

> *"After the first 400ms, the pin6 resistance to ground can go as low as
> needed."*

> *"Once the oscillator has started, there is no need for 2K a minimum resistor
> (R)"* — the page's own wording, garbled in the mirror.

**Princeton's note 5 reads the same way, and this is a reading rather than a
quotation.** Note 5 as transcribed above says *"We do not recommend the "R" value
below 1KΩ when power on"* — **"when power on"**. That phrasing supports a
start-up constraint rather than a continuous one, and ElectroSmash asserts the
same thing independently. **But Princeton never says the converse**: nowhere does
the datasheet state that the floor stops applying once the oscillator is
running. **So "the floor is a start-up constraint" is an INFERENCE from an
ambiguous translated note plus an uncited third-party claim. It is not a
transcribed fact, and it is a decision for the owner rather than an agent.**

**What the page states about the circuit's parts** — types and values only, no
designators and no connections:

- An RC timer. *"R = 100K"* and *"C = 1uF"* are given as the example values.
- *"The diode can be any 1N4001 or similar."* Stated role: it protects the
  transistor during a fast supply drop by discharging the capacitor, so current
  does not flow through the transistor base.
- *"The transistor can be any generic BC337 or similar."*

**Stated mechanism:**

> *"The Anti Latch-Up Circuit will ensure that the resistance from pin 6 to
> ground is higher than 2K during power-on."*

> *"so the system starts with a high impedance on pin 6 and then it is removed
> after power on so the PT2399 can accomplish shorter delay times."*

The page says the time constant *"is set to be significantly longer than the
reset time (400ms in the datasheet)"*, attributing the 400 ms to the datasheet
without quoting the passage. (The 400 ms auto-reset is transcribed from
Princeton above, so that attribution checks out.)

**THE PAGE'S OWN EXAMPLE VALUES FAIL THE PAGE'S OWN REQUIREMENT, and this is
why a transcription is worth more than a reading.** It states
*"Using any values of R=100K and C=1uF of higher will give more than 1 second of
start-up time"* and gives the time constant as 1 s. **100 KΩ × 1 µF is 0.1 s,
not 1 s** — off by a factor of ten. A single-pole decay from 5 V with that time
constant holds a switch on for 51 ms to 183 ms across any plausible threshold
between 0.8 V and 3.0 V, **all of which are SHORTER than the 400 ms window the
circuit exists to outlast.** Either the stated values or the stated time
constant is wrong; the page gives no way to tell which. Any implementation must
size its own timer rather than copy those values.

**No evidence is cited for the circuit or for the 2 KΩ threshold.** No datasheet
passage, no measurement, no application note, no test. The page claims one
variant *"will ensure that the circuit will always start under any condition"*
with nothing shown. The only citations in the surrounding text are the 400 ms
reset and a 10K-50K pot range, both attributed to the datasheet.

**One further floor the page gives, and it is a current claim rather than a
latch-up one:** *"using an R smaller than 100ohms will just cause an increase in
the current demand without shorting the delay time."* Its stated practical
delay range is 35 ms to 600 ms.

**AND THAT IS WHERE PRINCETON BINDS AGAIN, WHICH IS THE USEFUL FINDING.** If the
resistance floor really is only a start-up constraint, the limit on how low pin 6
may go afterwards is **Icc, which Princeton does state**: 15 mA typical, 30 mA
maximum. At V₆ = 2.5 V a 470 Ω path draws 5.3 mA, a 220 Ω path 11.4 mA, and a
100 Ω path 25 mA — so 100 Ω alone would put the part over its maximum supply
current, and the page's own observation that it buys no delay is corroborated by
its own fit: the curve's asymptote is 29.70 ms, and 220 Ω already reaches
32.9 ms. **So the binding limit below 1 KΩ is a datasheet figure and not an
ElectroSmash assertion**, which is a better bound than either resistance floor.


The page does **not** address pins 7 and 8 at all, so CC0 and CC1 remain
undocumented in both sources.

## Table 1: VCO frequency vs delay time

Transcribed complete from V1.6 page 4. The datasheet prints this as four
horizontal blocks of eight columns; it is reshaped here into one vertical table.
No value is changed.

| R | fck | td | THD |
| --- | --- | --- | --- |
| 27.6K | 2.0M | 342ms | 1.0% |
| 21.3K | 2.5M | 273ms | 0.8% |
| 17.2K | 3.0M | 228ms | 0.63% |
| 14.3K | 3.5M | 196ms | 0.53% |
| 12.1K | 4.0M | 171ms | 0.46% |
| 10.5K | 4.5M | 151ms | 0.41% |
| 9.2K | 5.0M | 136.6ms | 0.36% |
| 8.2K | 5.5M | 124.1ms | 0.33% |
| 7.2K | 6.0M | 113.7ms | 0.29% |
| 6.4K | 6.5M | 104.3ms | 0.27% |
| 5.8K | 7.0M | 97.1ms | 0.25% |
| 5.4K | 7.5M | 92.2ms | 0.25% |
| 4.9K | 8.0M | 86.3ms | 0.23% |
| 4.5K | 8.5M | 81ms | 0.22% |
| 4K | 9.0M | 75.9ms | 0.21% |
| 3.4K | 10M | 68.1ms | 0.19% |
| 2.8K | 11M | 61.6ms | 0.18% |
| 2.4K | 12M | 56.6ms | 0.16% |
| 2K | 13M | 52.3ms | 0.15% |
| 1.67K | 14M | 48.1ms | 0.15% |
| 1.47K | 15M | 45.8ms | 0.15% |
| 1.28K | 16M | 43ms | 0.15% |
| 1.08K | 17M | 40.6ms | 0.14% |
| **894** | **18M** | **38.5ms** | **0.14%** |
| **723** | **19M** | **36.6ms** | **0.14%** |
| **519** | **20M** | **34.4ms** | **0.13%** |
| **288** | **21M** | **32.6ms** | **0.13%** |
| **0.5** | **22M** | **31.3ms** | **0.13%** |

Notes, verbatim:

1. R = VCO External Resistor (Ω), please refer to PT2399 Application Circuit.
2. fck = VCO Clock Frequency (Hz).
3. td = Delay Time
4. THD = Total Harmonic Distortion
5. We do not recommend the “R” value below 1KΩ when power on.

**The bolded rows are printed in inverse video (white on black) in the
datasheet.** They are exactly the rows at R below 1 KΩ — the ones note 5 warns
against. The typography and the note agree, which is why the floor is treated
here as unambiguous rather than as a remark.

**THD rises with R.** The dirty end of this part is the LONG-delay end: 1.0% at
342 ms against 0.13% at 31.3 ms. That is the opposite of what one might assume
from a clock-rate argument, and it is measured data rather than inference.

## Ratings and characteristics

**Absolute maximum rating** (V1.6 page 5; Ta=25°C unless otherwise specified):

| Parameter | Symbol | Rating | Unit |
| --- | --- | --- | --- |
| Supply voltage | Vcc | 6.5 | V |
| Supply current | Icc | 100 | mA |
| Power dissipation | Pd | 1.7 | W |
| Operation temperature | Topr | -40 to +85 | °C |
| Storage temperature | Tstg | -65 to +150 | °C |

**Recommended operating conditions** (V1.6 page 5):

| Parameter | Symbol | Min. | Typ. | Max. | Unit |
| --- | --- | --- | --- | --- | --- |
| Supply voltage | Vcc | 4.5 | 5 | 5.5 | V |
| Clock frequency | fck | - | 4 | 5 | MHz |

**AC characteristics** (V1.6 page 5; Vcc=5.0V, fin=1KHz, Vi=500mVrms, fck=4MHz,
Ta=25°C unless otherwise specified):

| Parameter | Symbol | Test condition | Min. | Typ. | Max. | Unit |
| --- | --- | --- | --- | --- | --- | --- |
| Supply voltage | Vcc | - | 4.5 | 5.0 | 5.5 | V |
| Supply current | Icc | - | - | 15 | 30 | mA |
| Voltage gain | Gv | RL=47KΩ | - | -0.5 | 2.5 | dB |
| Max. output voltage | Vomax | THD=10% | 1 | 1.25 | 1.5 | Vrms |
| Output distortion | THD | A-weighted | - | 0.4 | 1.0 | % |
| Output noise voltage | No | A-Weighted | -95 | -90 | -80 | dBV |
| Power supply rejection ratio | PSRR | Vr=100mV, f=100Hz | - | -40 | -30 | dB |

**Auto reset** (V1.6 page 4): the power-on waveform is drawn with
**Reset Time = 400 ms** before audio appears.

## This board is the datasheet's SURROUND/DELAY application circuit

V1.6 page 2 prints two application circuits. The **SURROUND/DELAY** one is this
board, component value for component value — 4.7uF input coupling into 15K with
100K to ground, the 5600pF/10K/15K/560pF filter around LPF1, 0.1uF on each of
OP1 and OP2, the 15K/10K/15K/560pF/5600pF filter around LPF2, 2.7K into
0.01uF and 10uF out, 0.1uF + 100uF on the supply, 47uF on REF, and 0.1uF on each
of CC0 and CC1. The resistor R runs from pin 6 to ground, alone.

Two consequences that are easy to get wrong by reading the board alone:

**There is no regeneration in this circuit, and that is by design, not omission.**
The datasheet's **ECHO MODE** function diagram (page 4) draws the signal path as
`Vin -> (+) -> Low Pass Filter -> A/D -> Delay Time Circuit -> D/A -> Low Pass
Filter -> Vout` with a feedback line from the output back to that summing node —
and the summing node is **external**. The ECHO application circuit on page 2 is
the surround/delay circuit plus that external feedback network and a 50K level
pot. So repeats are made outside the chip on this part. A board built to the
surround/delay circuit is a single-pass delay, and adding feedback outside it is
the vendor's own method, not a workaround.

**The model's `regen_*` component ids are misleading.** `regen_feedback_resistor`
(R6), `regen_input_resistor` (R7) and `regen_node_filter_cap` (C12) are the
LPF2 reconstruction filter, structurally identical to `lpf1_feedback_resistor`
(R2), `lpf1_input_resistor` (R1) and `lpf1_node_filter_cap` (C8) on the input
side. The module header for `circuits/pt2399-core/pt2399-core.ts` says semantic
ids were *"inferred from which nets it sits on"*, and this is an inference that
came out wrong. The ids are left alone here because renaming them is a change to
the owner's model, not a documentation fix; this note is the record that they do
not mean what they say.

**The ECHO circuit puts 20K in series with R on pin 6.** The surround/delay
circuit, whose R is a fixed value, does not. Where the datasheet expects a user
to vary R, it guarantees a floor in hardware.

## What this bounds, for anything driving pin 6 externally

Derived from the figures above rather than transcribed — the arithmetic is shown
so it can be checked, and it rests on Table 1 and the recommended operating
conditions, both of which are quoted in full above.

- **Recommended operating conditions cap fck at 5 MHz**, which is the Table 1 row
  `R = 9.2K, td = 136.6ms`. Everything faster than that in Table 1 — two thirds
  of the table — is characterised but outside the recommended conditions. Table 1
  is data about how the part behaves, not a permission slip.
- **Note 5 puts a floor at R = 1 KΩ**, the last tabulated row above it being
  `1.08K, 17M, 40.6ms`.
- So there are two different limits, and they are an order of magnitude apart:
  **9.2K if you stay inside recommended conditions, 1K if you are willing to
  leave them.** Which one applies is a decision, not a fact.
- **A maximum current for pin 6 cannot be computed from this datasheet**, because
  the pin's voltage is NOT STATED. If pin 6 were to measure at REF (1/2 Vcc =
  2.5 V), then R = 9.2K implies 272 uA and R = 1K implies 2.5 mA — but the "if"
  is doing real work there and the figure must be measured before any
  current-mode drive is sized against it.
- **Vomax is 1.25 Vrms typical at THD=10%**, so this part clips around 3.5 Vpp.
  Any interface from a 10 Vpp environment needs attenuation going in.
- **Gv is -0.5 dB typical** — the part is near unity gain, so in an external
  feedback loop the loop gain is essentially whatever the external network sets.
- **Vcc recommended minimum is 4.5 V.** Running the rail lower is outside
  recommended conditions; the absolute maximum is 6.5 V.

## Revision differences

Three revisions were read. **No electrical value differs between them.**

- **V1.2 (September 2000, 5 pages)** carries the description, features,
  applications, pin configuration, both application circuits and Table 1 — with
  values identical to V1.6, under the heading `TABLE 1: RESISTOR/DELAY TIME
  VALUES`. It has **no pin description table, no absolute maximum ratings, no
  recommended operating conditions and no AC characteristics**, and **it does not
  carry note 5** — the 1 KΩ warning is absent in 2000 and present by 2010. A
  reader working from V1.2 would not know about the floor.
- **V1.6 (February 2010, 9 pages)** is the complete document and the authority
  used here. Table 1 is retitled `TABLE 1: VCO FREQUENCY VS DELAY TIME`.
- **V1.8 (January 2017, 9 pages)** matches V1.6 in every figure checked: the pin
  description table is identical word for word, the application circuits and
  their notes are identical, and the order information gains nothing. The company
  address and phone number changed.

The practical point: **cite the revision when quoting note 5**, because the
oldest revision in circulation does not contain it.
