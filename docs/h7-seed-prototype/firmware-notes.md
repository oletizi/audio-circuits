h7 Seed prototype: notes for the firmware
=========================================

What the prototype's hardware asks of the firmware the owner writes. Firmware itself is the owner's (spec,
Non-goals); this note only states what the board does, so the firmware can match it. Each figure is computed by a
test, named beside it, and the test is the authority if this note and the model ever disagree.

## Audio polarity: no sample is negated

**In plain words:** a sound wave that goes *up* at the input jack also goes *up* at the output jack, on both audio
paths, when the firmware passes the samples straight through. So the firmware does **not** flip the sign of the
samples (does not multiply them by -1) on either path.

**Why.** Every stage that turns the signal upside down is counted, from the input jack to the output jack. Two
upside-down turns cancel, so an even count means the output is the right way up.

| Path | Inversions, jack to jack | Firmware negates the samples |
|---|---|---|
| Seed codec | 2 | no |
| Board codec | 2 | no |

- **Seed codec path** (the shunts on the Seed side, the Seed's own codec doing the audio): the input level stage
  turns the signal over once on its way to Seed pin 16 or 17 (`blocks/audio-in.ts`, Task 7), and the output level
  stage turns it over once more on its way from Seed pin 18 or 19 (`blocks/audio-out.ts`, Task 8). The common
  output stage after the selector is a follower and does not turn it over.
- **Board codec path** (the shunts on the codec side, the board's PCM3060 fitted): the full design's arrangement,
  unchanged. The ADC driver turns it over once and the output difference amplifier once more (`analog.md` section
  7.1, which says firmware passes samples unnegated).

`tests/circuits/h7-seed-prototype-audio-out.test.ts` ("polarity matches the firmware note") counts the inversions on
the model at three trimmer settings, both channels, and fails if this table says otherwise.

**What the count takes as given, and how it is checked on the bench.** The count covers this board's analog stages.
It takes each codec's own conversion, analog to samples and samples back to analog, as not inverting; neither the
WM8731 data sheet (Rev 4.0) nor SLAS533B was read as saying otherwise, and that is not the same as having read that
they do not. On a Seed Rev7 the network between pins 16-19 and its PCM3060 is unpublished (CR-SEED-REV7-PROVISIONAL),
so its polarity is not known either. **At bring-up (Task 12):** with the firmware passing samples straight through,
feed the input a waveform that is not symmetric (a sawtooth, or a pulse train with a short duty cycle) and compare
input and output on a two-channel scope, once per path and per Seed revision fitted. If one is upside down, that
path's samples are negated in firmware and this note is corrected.

## The two paths need different firmware

The selector shunts choose the codec: the Seed's own codec on pins 16-19, or the board's PCM3060 on SAI2, pins 32-35
(spec, "The audio paths"). Firmware for one does not run the other; that is the owner's to arrange.
