# Requirements verdict: pt2399-core

Reviewer: independent requirements reviewer (agent), part-selection plan Task 9 Step 2. I did not write these
requirements. They were reviewed at commit `2d5aca07`, `circuits/pt2399-core/pt2399-core.ts` (`bomRequirements`,
:303-370), against the circuit in the same module (:97-214), its header and `bomConditions`, and the PT2399 datasheet
V1.6 (February 2010). These are the proposer's requirements and I have not rewritten them.

**Overall: APPROVED.**

## Positions

Line numbers are `circuits/pt2399-core/pt2399-core.ts` at `2d5aca07`: the circuit line, then the requirement line.

| Designator | Id | Requirement | Verdict | Reason |
| --- | --- | --- | --- | --- |
| C1 | `supply_bypass_local` | supply | PASS | 100 nF from +5V to GND (:100; req :326). Rail decoupling. |
| C2 | `supply_bulk` | supply | PASS | 100 uF from +5V to GND (:102; req :327). Bulk on the rail. A 20 % electrolytic meets the role. |
| C3 | `reference_bypass` | supply | PASS | 47 uF from pin 2 to GND (:106; req :328-329). The datasheet's p. 3 pin table, which I read in the cited copy, says REF is "Analog reference voltage (1/2VCC)". It is a DC node, and a bypass to GND is supply work. |
| C4 | `oscillator_cc1_bypass` | supply | PASS | 100 nF from pin 7 to GND (:110; req :332-333). The datasheet says "Current control 1", a DC control node. |
| C5 | `oscillator_cc0_bypass` | supply | PASS | 100 nF from pin 8 to GND (:108; req :330-331). The datasheet says "Current control 0". |
| C6 | `lpf1_feedback_cap` | audio-precision | PASS | 560 pF across LPF1-IN/OUT (:128; req :341). A filter in the audio path, which is the role table's case. |
| C7 | `input_coupling_cap` | audio-coupling | PASS | 4.7 uF from INPUT to the input network (:114; req :334). DC blocking in the audio path. |
| C8 | `lpf1_node_filter_cap` | audio-precision | PASS | 5600 pF to GND at LPF1's summing node, with R3 (:122; req :338). A filter. |
| C9 | `output_node_filter_cap` | audio-precision | PASS | 10 nF to GND at the output node, with R5 (:152; req :354). A filter. |
| C10 | `output_coupling_cap` | audio-coupling | PASS | 10 uF to OUTPUT (:154; req :355). DC blocking. |
| C11 | `lpf2_feedback_cap` | audio-precision | PASS | 560 pF across LPF2 (:140; req :346). A filter. |
| C12 | `regen_node_filter_cap` | audio-precision | PASS | 5600 pF at the LPF2/regeneration node (:132; req :342). A filter. |
| C13 | `op2_feedback_cap` | audio-precision | PASS | 100 nF across OP2-IN/OUT (:146; req :350-352). This is the strictest plausible requirement for an open position. See "C13 and C14" below. |
| C14 | `op1_feedback_cap` | audio-precision | PASS | 100 nF across OP1-OUT/IN (:144; req :347-349). As C13. |
| J1 | `power_signal_header` | footprint | PASS | A generic 1 x 5 2.54 mm header with no MPN (:194-204; req :363-366). The footprint fixes everything it depends on. |
| R1 | `lpf1_input_resistor` | audio-precision | PASS | 10 kOhm into LPF1-IN (:124; req :339). Part of filter 1. |
| R2 | `lpf1_feedback_resistor` | audio-precision | PASS | 15 kOhm from LPF1-OUT (:126; req :340). Part of filter 1. |
| R3 | `input_mix_resistor` | audio-precision | PASS | 15 kOhm into the LPF1 summing node. With C8 it sets the input filter (:118; req :336-337). |
| R4 | `input_bias_resistor` | audio-coupling | PASS | 100 kOhm from INPUT to GND (:116; req :335). Bias only. No figure takes it. |
| R5 | `output_mix_resistor` | audio-precision | PASS | 2.7 kOhm from LPF2-OUT to the output node. With C9 it is the output filter (:150; req :353). |
| R6 | `regen_feedback_resistor` | audio-precision | PASS | 15 kOhm, part of filter 2 (:134; req :343). |
| R7 | `regen_input_resistor` | audio-precision | PASS | 10 kOhm, part of filter 2 (:136; req :344). |
| R8 | `op2_mix_resistor` | audio-precision | PASS | 15 kOhm from OP2-OUT into the LPF2 node. It sets the delayed signal's mix into the filter (:138; req :345). |
| U1 | `delay_ic` | envelope PT2399, tier 1, audioPath true | PASS | The named device (:162-185, part.mpn "PT2399"; req :356-362). The repository has no PT2399 model for a substitute's simulation check (:260-266), so the named device only is right. `audioPath` true is right. The chip carries the delay path. |

**Constraints: none, and none are missing.** The module, `tests/circuits/pt2399-core.test.ts` and the module header
cite no tolerance, dielectric, ESR or voltage for any passive. The circuit is a transcription of a built unit with
values only. Ratings come from the 5 V rail (`bomConditions`, :280-293). Nothing states an external DC limit at INPUT
that would load C7 beyond the rail rating, as C_IN's did on audio-in.

**Not stricter than supported.** Every audio-precision position is a filter, mix or integrator element on the delay
path. That is the role table's "filter" case (spec section 2), and the spec's anti-goals name a class-2 ceramic in a
filter as the failure. The resistors' 1 % costs nothing over 5 % in metal film. I note, as an observation and not a
failure, that the built unit's 560 pF and 5600 pF sit on `C_Disc` footprints, so they may have been class-2 discs.
CLAUDE.md is explicit that the as-built board is not a veto on a stated criterion.

**Operating conditions:** 0 to 40 C, "low-voltage, low-power, indoor". This is right for a 5 V board.

## C13 and C14: the datasheet citation checks out

I read the cited copy (`static.chipdip.ru/lib/370/DOC004370558.pdf`, V1.6, February 2010), p. 3, "PIN DESCRIPTION".
It says, verbatim: pins 9-10 "OP amplifier 1 input/output. This pin can be used as modulated/Demodulated integrator by
connecting capacitor"; pins 11-12 "OP Amplifier 2 input/output. This pin can be used as Modulated/Demodulated
Integrator by connecting Capacitor". The proposer's quotations are exact. p. 1 describes the signal path as "a high
sample rate ADC transfer the analog signal into a bit stream ... will de-modulate by DAC". So the capacitors across OP1
and OP2 are the modulator's and demodulator's integrators. The delayed audio is formed in them.

**Commit `05e62e0` called these positions "not signal path".** That is refuted for C13 and C14, so a class-2 ceramic
there is the anti-goal's failure. It stands for C1, C4 and C5.

**Is the position settleable from the repository?** The dielectric half is: the datasheet puts these capacitors in the
audio path, so at least class-2 is excluded. The tolerance half is not. Nothing in the datasheet (pp. 1-3, including
the application circuits on p. 2) or the repository says how closely an integrator's value must hold. Nothing records
what was fitted on the built unit either: the netlists carry ".1uF" on a `C_Disc` footprint and no dielectric. So
audio-precision is the strictest plausible requirement, as Task 9 Step 3 directs, and the owner question is genuinely
open on that half.

**On the question's wording, advice to the controller and not a failure:** a "yes, ordinary ceramics, it sounded
right" would not lead to `audio-coupling`, since that role excludes class-2 ceramics too. It would argue for leaving
the dielectric open, and the anti-goal forbids that in the audio path. The decision the answer can actually move is
the 5 % tolerance. The question should say what each answer changes.

## Review record

`boards/pt2399-core/requirements-review.json`. It holds the sha256
`b0d30e2d0adc3071ffb6020194fd567d6a872ddf0ab6e6e0f7b4d1a40893c4b9` of `canonicalRequirementsJson` at `2d5aca07`.
