/**
 * The bring-up carrier's codec loopback, ruled (h7 carrier loopback plan, Task 1): one constant per ruled
 * value, each carrying the id of its entry in `docs/h7-platform/decisions.md`, so the carrier's blocks
 * import a value instead of retyping it. Every ruling here is a controller ruling (the owner may
 * override), with a cost if wrong in its entry. The owner decisions D2, O-2/D20, D21 and D22 stand.
 *
 * `sources` are `path:line` citations into this repository; `tests/circuits/h7-carrier-rulings.test.ts`
 * reads each one. A data-sheet figure carries `cite`: document number, revision, page, table or section,
 * and the URL it was fetched from on 2026-11-30. The test recomputes the attenuator's and the supply's
 * arithmetic from those figures.
 *
 * This module imports no board model. The carrier's model (`carrier-board.ts`) and its blocks
 * (`carrier/codec-5v.ts`, `carrier/loopback.ts`) import it, so importing the carrier's model here
 * would close a cycle. (This said until the final fix wave that the pedal's rulings import the
 * carrier's model; since Task 3 they import only `cutOneBlock` from `carrier/cut-one.ts`, which does
 * not import this module, so the pedal's model is kept out for being a board, not for a cycle.)
 */
import { TEST_POINT } from "./parts.ts"
import type { RuledConstant } from "./pedal-rulings.ts"

const SLAS533B = "TI SLAS533B (rev. March 2008)"
const PCM3060_URL = "https://www.ti.com/lit/ds/symlink/pcm3060.pdf"
const SBVS121E = "TI SBVS121E (rev. May 2015)"
const TPS7A49_URL = "https://www.ti.com/lit/ds/symlink/tps7a49.pdf"
const OI = "docs/h7-platform/open-items.md"
const CHK = "docs/h7-platform/schematic-checklist.md"

/** 5V_A_CODEC, the codec's VCC, set by the TPS7A4901's feedback (power.md:474). */
const VCC = 5.024

/**
 * CR-CARRIER-LOOPBACK-FORM: analog, each channel's DAC output back into the same channel's ADC input
 * through a fixed attenuator. The pedal's codec_sup, codec and sai_iso are `include()`d; its input front
 * ends, ADC drivers and output stages are not carried.
 */
export const LOOPBACK_FORM = {
  ruling: "CR-CARRIER-LOOPBACK-FORM",
  form: "analog",
  includedPedalBlocks: ["codec_sup", "codec", "sai_iso"],
  notCarried: ["in_fe", "adc_drv", "out"],
  sources: [
    "docs/h7-platform/architecture.md:356", "docs/h7-platform/architecture.md:358", "docs/h7-platform/architecture.md:359",
    `${OI}:50`,
  ],
} satisfies RuledConstant

/**
 * CR-CARRIER-LOOPBACK-ATTENUATOR: per channel, VOUTx+ through `seriesOhm` to VINx, and VINx through
 * `shuntOhm` to VBIAS_x, a mid-VCC node built as AIO-10 builds it (2 x 2.00 kOhm 0.1 % from the codec's
 * 5 V to GND, 10 uF at the node), on 5V_A_CODEC because that is the carrier's only 5 V rail and the
 * codec's VCC. Not VCOM (CODEC-03). The gain is conditional until bring-up measures it.
 */
export const LOOPBACK_ATTENUATOR = {
  ruling: "CR-CARRIER-LOOPBACK-ATTENUATOR",
  channels: [
    { channel: "L", dacLeg: "VOUTL+", adcInput: "VINL", bias: "VBIAS_L" },
    { channel: "R", dacLeg: "VOUTR+", adcInput: "VINR", bias: "VBIAS_R" },
  ],
  seriesOhm: 10.2e3,
  shuntOhm: 10.2e3,
  resistorTolerance: 0.01,
  bias: { rail: "5V_A_CODEC", topOhm: 2.0e3, bottomOhm: 2.0e3, tolerance: 0.001, farads: 10e-6 },
  vcc: VCC,
  datasheet: {
    /** Hardware mode with MODE pulled down by 220 kOhm (the pedal's CODEC-06, D2) gives differential VOUTx. */
    outputMode: { cite: `${SLAS533B} p. 24, Mode Control table (pulldown resistor to DGND: 3-wire parallel control, differential VOUTX); ${PCM3060_URL}` },
    /** Differential output 1.6 VCC p-p; each leg swings half of it, 0.8 VCC p-p (p. 23 text). */
    dacFullScaleDifferential: { perVcc: 1.6, cite: `${SLAS533B} p. 4, Electrical Characteristics, DAC Analog Output, output voltage (differential 1.6 VCC Vp-p); p. 23, Analog Outputs From DAC ("0.8-VCC Vpp (1.6-Vpp in differential)"); ${PCM3060_URL}` },
    dacCentreDifferential: { perVcc: 0.48, cite: `${SLAS533B} p. 4, Electrical Characteristics, DAC Analog Output, center voltage (differential 0.48 VCC, typical); ${PCM3060_URL}` },
    dacMinLoad: { ohms: 10e3, cite: `${SLAS533B} p. 2, Recommended Operating Conditions, analog output load resistance (DC-coupled 10 kOhm minimum); p. 4, load impedance; ${PCM3060_URL}` },
    dacGainError: { maxFraction: 0.06, cite: `${SLAS533B} p. 4, Electrical Characteristics, DAC DC Accuracy, gain error (+/-6 % of FSR maximum); ${PCM3060_URL}` },
    /**
     * Recommended Operating Conditions, analog input level: 3 Vpp, printed in the NOM column with no MIN
     * or MAX (read from the page's text positions: the 3 is right-aligned with VCC's nominal 5, not with
     * its 5.5 maximum). Not a maximum, then, but the level the device is specified at; 0.6 VCC at 5 V.
     */
    recommendedInputLevel: { nominalVpp: 3, cite: `${SLAS533B} p. 2, Recommended Operating Conditions, analog input level (3 Vpp, NOM column; no MIN or MAX given); ${PCM3060_URL}` },
    adcFullScale: { perVcc: 0.6, cite:`${SLAS533B} p. 3, Electrical Characteristics, ADC Analog Input, full scale input voltage (0.6 VCC Vp-p); ${PCM3060_URL}` },
    adcCentre: { perVcc: 0.5, cite: `${SLAS533B} p. 3, Electrical Characteristics, ADC Analog Input, center voltage (0.5 VCC); ${PCM3060_URL}` },
    adcInputResistance: { ohms: 10e3, cite: `${SLAS533B} p. 3, Electrical Characteristics, ADC Analog Input, input impedance (10 kOhm, typical only); p. 23, Analog Inputs To ADC; ${PCM3060_URL}` },
    adcGainError: { maxFraction: 0.08, cite: `${SLAS533B} p. 3, Electrical Characteristics, ADC DC Accuracy, gain error (+/-8 % of FSR maximum); ${PCM3060_URL}` },
    vinAbsoluteMaximum: { aboveVcc: 0.3, currentMa: 10, cite: `${SLAS533B} p. 2, Absolute Maximum Ratings, analog input voltage VINL, VINR (-0.3 V to VCC + 0.3 V) and input current (+/-10 mA); ${PCM3060_URL}` },
    adcInputBias: { cite: `${SLAS533B} p. 40, Figure 34(a) (VINX driven DC-coupled from a VCOM-biased stage); p. 41, VINL, VINR Pins (a series resistor forms a divider with the input resistance); ${PCM3060_URL}` },
  },
  /** At DAC full scale on one leg, 4.019 Vp-p. Nominal: 10 kOhm input resistance, nominal resistors. */
  adcPeakAtDacFullScale: {
    nominalGain: 0.331126,
    nominalVpp: 1.3309,
    nominalDbfs: -7.10,
    /** Input resistance open, resistors at tolerance, the bias node's 1.0 kOhm Thevenin in series with the shunt. */
    boundGain: 0.528131,
    /** The bound's peak over the ADC full scale, times (1 + DAC gain error) and (1 + ADC gain error) at maximum. */
    boundFractionOfFullScale: 0.80614,
    status: "conditional until bring-up measures it",
  },
  dcAtAdcInput: {
    /** VINx minus the ADC's 0.5 VCC centre with the input resistance open (the larger case). */
    offsetInputOpenV: -0.05259,
  },
  vinAbsoluteMaximum: {
    /** Current into VINx with the pin held at either rail limit by the source at the other, through the network's lowest Thevenin. */
    worstPinCurrentMa: 1.007,
  },
  sources: [
    "docs/h7-platform/analog.md:73", "docs/h7-platform/analog.md:144", "docs/h7-platform/analog.md:159",
    `${CHK}:92`, `${CHK}:160`, `${CHK}:161`, `${CHK}:98`,
  ],
} satisfies RuledConstant

/** CR-CARRIER-UNUSED-DAC-LEG: VOUTL- and VOUTR- are left open, each to a test pad, the real part its port reaches. */
export const UNUSED_DAC_LEG = {
  ruling: "CR-CARRIER-UNUSED-DAC-LEG",
  legs: ["VOUTL-", "VOUTR-"],
  treatment: "open, one test pad each",
  part: TEST_POINT,
  datasheet: {
    cite: `${SLAS533B} p. 2, Recommended Operating Conditions, analog output load resistance (minimum only); p. 41, VOUTL+, VOUTL-, VOUTR+, VOUTR- Pins; ${PCM3060_URL}`,
  },
  sources: [`${CHK}:98`, "docs/h7-platform/architecture.md:358"],
} satisfies RuledConstant

/**
 * CR-CARRIER-CODEC-SUPPLY: the pedal's TPS7A4901 circuit (power.md:474) from VIN_IN, ahead of F1 (so the
 * bench supply's limit covers it and F1 carries the module alone), straight onto 5V_A_CODEC with no
 * R_5VA. `load` is what the LDO draws from the bench supply beside F1; `f1` is the module alone against
 * CR-CARRIER-VIN's 0.75 A hold.
 */
export const CARRIER_CODEC_SUPPLY = {
  ruling: "CR-CARRIER-CODEC-SUPPLY",
  inputNet: "VIN_IN",
  /** The fuse's other side: the codec branch does not pass through F1. */
  notThrough: "f_vin",
  outputNet: "5V_A_CODEC",
  testPadNet: "5V_A_CODEC",
  r5va: "not carried",
  vout: VCC,
  datasheet: {
    dropout: { maxV: 0.6, cite: `${SBVS121E} p. 6, 6.5 Electrical Characteristics, VDO (VIN = 95 % VOUT(nom), IOUT = 150 mA: 600 mV maximum, the only maximum given); ${TPS7A49_URL}` },
    accuracyCondition: { aboveVoutV: 1, cite: `${SBVS121E} p. 6, 6.5 Electrical Characteristics, VOUT overall accuracy (VOUT(nom) + 1 V <= VIN <= 35 V); ${TPS7A49_URL}` },
    groundCurrent: { typicalMa: 0.8, cite: `${SBVS121E} p. 6, 6.5 Electrical Characteristics, IGND (IOUT = 100 mA: 800 uA, typical only); ${TPS7A49_URL}` },
    currentLimit: { minMa: 220, cite: `${SBVS121E} p. 6, 6.5 Electrical Characteristics, ILIM (VOUT = 90 % VOUT(nom): 220 mA minimum); ${TPS7A49_URL}` },
    inputAbsoluteMaximum: { v: 36, cite: `${SBVS121E} p. 5, 6.1 Absolute Maximum Ratings, IN pin to GND pin (36 V); ${TPS7A49_URL}` },
  },
  minVinForRegulationV: 5.624,
  minVinForSpecifiedAccuracyV: 6.024,
  load: [
    { item: "codec VCC", ma: 36, source: "power.md:476" },
    { item: "codec domain through U_CVDD (VDD, U_XO, U_ISO_C, R_CRST, R_CBLD)", ma: 17.15, source: "power.md:476; analog.md:426" },
    { item: "LDO feedback divider", ma: 0.12, source: "power.md:476" },
    { item: "two VBIAS dividers, 5.024 V / 4.00 kOhm each", ma: 2.512, source: "CR-CARRIER-LOOPBACK-ATTENUATOR" },
    { item: "DAC drive into both attenuators at full scale, peak, series resistor at low tolerance", ma: 0.4, source: "CR-CARRIER-LOOPBACK-ATTENUATOR" },
    { item: "LDO ground current, an allowance from the typical figure", ma: 0.8, source: "SBVS121E p. 6 IGND; power.md:477" },
  ],
  /**
   * Drawn from the bench supply beside F1, not through it. The LDO's dissipation from VIN_IN up to 18 V is
   * bounded by the pedal's: power.md:477-482 takes the same TPS7A4901 at 60.75 mA out plus 0.8 mA IGND,
   * VIN up to 18 V (0.803 W, TJ at most 125 C up to 74 C ambient), and this load's output part, the sum
   * less the 0.8 mA IGND allowance, is 56.18 mA, under it.
   */
  besideF1Ma: 56.98,
  /** F1 carries the module alone; the brown-out figure through F1, as first ruled, is kept for the record. */
  f1: { holdMa: 750, moduleContractPeakMa: 674, moduleBrownOutPeakMa: 729, brownOutIfThroughF1Ma: 785.98 },
  /** The LDO's own output current limit, minimum: what bounds a fault on its output side. */
  ldoCurrentLimitMinMa: 220,
  sources: [
    "docs/h7-platform/architecture.md:356",
    "docs/h7-platform/power.md:474", "docs/h7-platform/power.md:476", "docs/h7-platform/power.md:477",
    "docs/h7-platform/power.md:482",
    "docs/h7-platform/power.md:236", "docs/h7-platform/power.md:237", "docs/h7-platform/power.md:240",
    "docs/h7-platform/power.md:246", "docs/h7-platform/power.md:489", "docs/h7-platform/analog.md:426",
    "docs/h7-platform/decisions.md:1415 (CR-CARRIER-VIN)",
  ],
} satisfies RuledConstant

/**
 * CR-CARRIER-PF-TRIP (as amended): codec_sup's PF_TRIP port binds to the carrier's own net PF_TRIP, held
 * low by the pedal's R_PFTPD (100 kOhm to GND, the part `pedal/pf.ts` fits) with a probe test pad, both
 * in `codec_5v`; so Q_PFR is held off, and a probe on the pad can assert the codec's reset. First ruled
 * bound straight to GND, which `tools/draught/drawing-pages.ts` refuses: PF_TRIP and GND would be two
 * ports of `codec_sup` on one parent net.
 */
export const CARRIER_PF_TRIP_NET = {
  ruling: "CR-CARRIER-PF-TRIP",
  port: "PF_TRIP",
  net: "PF_TRIP",
  pullDown: { ohms: 100e3, to: "GND", pedalPart: "r_pftpd" },
  testPad: TEST_POINT,
  block: "codec_5v",
  sources: [
    "docs/h7-platform/analog.md:63", "docs/h7-platform/architecture.md:359",
    "docs/h7-platform/bypass-relay.md:186", "docs/h7-platform/parts.md:74",
  ],
} satisfies RuledConstant

/** CR-CARRIER-BLOCKS: the carrier's six blocks, in page order. */
export const CARRIER_BLOCKS = {
  ruling: "CR-CARRIER-BLOCKS",
  blocks: ["carrier", "codec_5v", "codec_sup", "codec", "sai_iso", "loopback"],
  sources: ["docs/h7-platform/architecture.md:356", "docs/h7-platform/architecture.md:358"],
} satisfies RuledConstant

/** A carrier block's `include()` prefix, refused unless CR-CARRIER-BLOCKS rules a block of that name. */
export function carrierBlockPrefix(block: string): string {
  if (!CARRIER_BLOCKS.blocks.some((ruled) => ruled === block)) {
    throw new Error(`"${block}" is not a carrier block; CR-CARRIER-BLOCKS (carrier-rulings.ts, CARRIER_BLOCKS) rules ${CARRIER_BLOCKS.blocks.join(", ")}`)
  }
  return block
}

/**
 * CR-CARRIER-DESIGNATORS: the included pedal blocks keep the pedal's designators; a new part takes the
 * next number above the highest in use for its prefix, across every block of the carrier.
 */
export const CARRIER_DESIGNATORS = {
  ruling: "CR-CARRIER-DESIGNATORS",
  keepPedalDesignators: ["codec_sup", "codec", "sai_iso"],
  nextFree: { J: 9, F: 2, U: 12, R: 41, C: 44, TP: 9, D: 7, Q: 6 },
  sources: ["docs/h7-platform/architecture.md:358"],
} satisfies RuledConstant
