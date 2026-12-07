/**
 * The data-sheet figures the h7 Seed bench board's supplies are checked against (plan Task 5), each with its
 * source, and the calculations that use them: the 3.3 V and VA_PROTO current budgets, the VIN_9V diode's
 * current and drop, VA_PROTO's worst-case bounds, and VA_PROTO's headroom for the audio stages.
 * `tests/circuits/h7-seed-bench-power.test.ts` re-runs every one; docs/h7-seed-prototype/decisions.md
 * (CR-SEED-3V3-RAILS, CR-SEED-VA-PROTO) records the rulings they serve.
 *
 * Where a figure is an allocation rather than a data-sheet value (a load a later task builds), it says so
 * and names the task that must hold it.
 */

export interface Figure {
  readonly value: number
  readonly source: string
}

const fig = (value: number, source: string): Figure => ({ value, source })

const SNVS769J = "TI SNVS769J (LM2940, Mar 2000, rev. Dec 2014)"
const RECOM = "RECOM R-78E-0.5, REV. 9/2025"
const SLOS190H = "TI SLOS190H (TLC2272, Feb 1997, rev. Mar 2016)"
const ONSEMI = "onsemi 1N5817/D Rev. 11 (Aug 2021) p. 2"

/** The DC adapter. Contract seedExceptions S-1 (module-interface.json): "Seed benches run on 9-12 V supplies only". */
export const ADAPTER = {
  minV: fig(9.0, "module-interface.json S-1, 9-12 V"),
  maxV: fig(12.0, "module-interface.json S-1, 9-12 V"),
  tolerance: fig(0.05, "power.md:252, the full design's supply taken 5 % low"),
} as const

/** 1N5819RLG, both series diodes (CR-SEED-REVERSE-DIODE). */
export const SCHOTTKY = {
  vfAt100mA: fig(0.34, `${ONSEMI}, vF max at iF = 0.1 A`),
  vfAt1A: fig(0.6, `${ONSEMI}, vF max at iF = 1.0 A`),
  ratedA: fig(1.0, `${ONSEMI}, IO 1.0 A`),
  vrrm: fig(40, `${ONSEMI}, VRRM 40 V`),
} as const

/** LM2940CT-12/NOPB, VA_PROTO's clamp (CR-SEED-VA-PROTO). */
export const LM2940_12 = {
  voutMax: fig(12.6, `${SNVS769J} p. 7 section 6.7, 12 V output max, 5 mA <= IOUT <= 1 A, full range`),
  voutMin: fig(11.4, `${SNVS769J} p. 7 section 6.7, 12 V output min, 5 mA <= IOUT <= 1 A, full range`),
  minLoadA: fig(0.005, `${SNVS769J} p. 7 section 6.7, the 5 mA the output row is stated from`),
  dropoutMax: fig(0.2, `${SNVS769J} p. 7 section 6.7, dropout max at IOUT = 100 mA, full range (p. 8 Fig. 1: lower at lower current)`),
  /**
   * NOT a guaranteed figure. The table's 15 mA maximum (p. 7 section 6.7) holds only for VOUT + 2 V <= VIN,
   * and on every S-1 adapter the part is in dropout, where "Higher quiescent currents only exist" (p. 1,
   * p. 13 section 7.1) and no maximum is published. This is an allowance read from the typical p. 9 Fig. 5
   * (5 V part, TJ 25 C): the 500 mA trace's dropout peak, about 48 mA at VIN about 6 V, taken as 50 mA. The
   * 100 mA trace, which VA_PROTO's load (`railVaBudget()`, below) lies under, peaks at about 12 mA; the larger trace is
   * carried because the curve is typical, drawn for another output voltage, and its labels were read
   * differently in review. Settled by the bring-up measurement CR-SEED-VA-PROTO names (Task 12).
   */
  dropoutQuiescentAllowanceA: fig(0.05, `${SNVS769J} p. 9 Fig. 5 (typical), 500 mA trace dropout peak ~48 mA at VIN ~6 V: an allowance, not a maximum`),
  ratedA: fig(1.0, `${SNVS769J} p. 1, 1 A`),
  vinMax: fig(26, `${SNVS769J} p. 4 section 6.3, input 6-26 V`),
  coutMinF: fig(22e-6, `${SNVS769J} p. 15 section 8.1, COUT at least 22 uF`),
} as const

/** R-78E3.3-0.5, the 3.3 V supply (CR-SEED-SUPPLIES, CR-SEED-3V3-RAILS). */
export const R78E_3V3 = {
  vout: fig(3.3, `${RECOM} p. I-1 selection guide`),
  accuracy: fig(0.03, `${RECOM} p. I-2, output accuracy +/-3.0 % typ. (no maximum is published)`),
  ratedA: fig(0.5, `${RECOM} p. I-1 selection guide, 0.5 A`),
  minLoadFraction: fig(0.02, `${RECOM} p. I-1, minimum load 2 %, note 3: below it ripple may exceed specification, reliability unaffected`),
  efficiencyMin: fig(0.75, `${RECOM} p. I-1, efficiency 75 % at max. Vin, full load: the lowest listed, taken as an allowance`),
  quiescentA: fig(0.0015, `${RECOM} p. I-1, quiescent current 1.5 mA typ.`),
} as const

/** TLC2272ACP, every analog stage on VA_PROTO (CR-SEED-OPAMP). The +/-5 V and 5 V tables state the same rail drops. */
export const TLC2272 = {
  vddMax: fig(16, `${SLOS190H} p. 5 sections 6.1 and 6.3, +/-8 V`),
  iddMaxA: fig(0.003, `${SLOS190H} p. 8 section 6.6, IDD max 3 mA per package, full range`),
  vohDrop1mA: fig(0.75, `${SLOS190H} p. 8 section 6.6, VOM+ min 4.25 V at IO = -1 mA, VDD+ 5 V, full range`),
  volRise500uA: fig(0.15, `${SLOS190H} p. 8 section 6.6, VOM- -4.85 V at IO = 500 uA, VDD- -5 V, full range`),
  vicrBelowTop: fig(1.5, `${SLOS190H} p. 5 section 6.3, VIC from VDD- to VDD+ - 1.5 V`),
  vioMax: fig(0.0015, `${SLOS190H} p. 8 section 6.6, TLC2272A VIO max 1500 uV, full range`),
} as const

/** The swings the audio stages need from an op-amp on VA_PROTO. */
export const OPAMP_SWING_NEEDED = {
  outputVpp: fig(7.677, "analog.md:94 and :203: the output op-amp swings 7.677 Vp-p for 7.59 Vp-p into 10 kOhm at the jack (section 7.2)"),
  inputFollowerVpp: fig(7.63 * 0.4, "analog.md:176 (7.63 Vp-p at the jack, section 6.5) x analog.md:170 (divider 0.40000 before the follower)"),
} as const

/** VA_PROTO's own resistors (CR-SEED-VA-PROTO): 1 % metal film (CR-SEED-PASSIVES). */
export const VA_RESISTORS = {
  tolerance: fig(0.01, "CR-SEED-PASSIVES, MFR-25FBF52 1 %"),
  minLoadOhms: fig(2200, "CR-SEED-VA-PROTO, r_va_load"),
  vmidEachOhms: fig(100e3, "schematic-checklist.md:130 (PWR-09, 2 x 100 kOhm)"),
  outputBiasDividerOhms: fig(57e3, "CR-SEED-AUDIO-OUT (plan Task 8): VBIAS_OUT's divider, 33 kOhm + 24 kOhm across VA_PROTO (blocks/audio-out.ts)"),
} as const

/** Allocations for loads later tasks build on VA_PROTO; those tasks hold them (CR-SEED-VA-PROTO). */
export const VA_ALLOCATION = {
  opampPackages: fig(5, "controller ruling (fix round 1): u_vmid plus one dual each for the common input stage, the Seed input level stages, the Seed output level stages and the common output stage (plan Tasks 7, 8)"),
  signalChannels: fig(8, "the eight signal channels of those four duals"),
  channelOutputA: fig(0.001, "per channel, the -1 mA row the headroom figure is taken on"),
  outputSinkA: fig(0.0005, "per output stage, load plus feedback network at peak: the 500 uA VOM- row the headroom figure is taken on (Task 8 holds it)"),
} as const

/**
 * The MIDI logic parts' supply currents (plan Task 9, CR-SEED-MIDI), on V_MIDI. Neither data sheet states a figure at
 * 3.3 V, so each is its highest published maximum: SN74HC125N ICC 80 uA at VCC 6 V over -40 to 85 C (TI SCLS104F p. 5);
 * H11L1M ICC(off) and ICC(on) 5.0 mA at VCC 5 V (onsemi H11L3M/D Rev. 4 p. 3; p. 4 Fig. 5 shows it lower at 3.3 V, typical).
 */
export const MIDI_LOGIC = {
  hc125IccA: fig(80e-6, "TI SCLS104F p. 5, ICC 80 uA max, VCC 6 V, -40 to 85 C"),
  h11l1IccA: fig(0.005, "onsemi H11L3M/D Rev. 4 p. 3, ICC 5.0 mA max, VCC 5 V"),
} as const

const ln10 = Math.log(10)

/** 1N5819 vF at `amps`: the 0.1 A row below it, log-interpolated to the 1.0 A row (power.md:252's method). */
export function schottkyVf(amps: number): number {
  if (amps > SCHOTTKY.ratedA.value) {
    throw new Error(`schottkyVf: ${amps} A is over the 1N5819's 1.0 A rating (${SCHOTTKY.ratedA.source}); the branch is overloaded, not defaulted`)
  }
  if (amps <= 0.1) return SCHOTTKY.vfAt100mA.value
  return SCHOTTKY.vfAt100mA.value + (SCHOTTKY.vfAt1A.value - SCHOTTKY.vfAt100mA.value) * (Math.log(amps / 0.1) / ln10)
}

/** One load on the 3.3 V rail at its highest voltage. `idle` is what it draws with every output off. */
export interface RailLoad {
  readonly name: string
  readonly normalA: number
  readonly faultedA: number
  readonly idleA: number
  readonly source: string
}

/** The 3.3 V rail's highest voltage: nominal + the typical accuracy, the only figure RECOM publishes. */
export function rail3v3MaxV(): number {
  return R78E_3V3.vout.value * (1 + R78E_3V3.accuracy.value)
}

export function rail3v3Loads(): RailLoad[] {
  const v = rail3v3MaxV()
  const coil = v / (91 * 0.9 * 0.755)
  const pullUp = v / (10e3 * 0.99)
  return [
    { name: "relay coils, two", normalA: 2 * coil, faultedA: 2 * coil, idleA: 0,
      source: "Omron K106-E1-11 PDF p. 3 (91 ohm); power.md:441 method (-10 %, cold -40 C x 0.755)" },
    { name: "LEDs, two", normalA: 2 * 0.020, faultedA: 2 * 0.020, idleA: 0,
      source: "power.md:442, the full design's 20 mA cap each: an allocation Task 9's LED resistors hold" },
    { name: "MIDI OUT loop", normalA: 0.00846, faultedA: 0.1121, idleA: 0,
      source: "power.md:443 (8.46 mA at 3.513 V) and :446 (112.1 mA into a shorted cable): allocations Task 9 holds" },
    { name: "Q_MIDI gate pull-up", normalA: 0.02218, faultedA: 0.02218, idleA: 0,
      source: "power.md:444 (R_MGP 160 ohm while a 0 bit is sent): an allocation Task 9 holds" },
    { name: "button pull-ups, six", normalA: 6 * pullUp, faultedA: 6 * pullUp, idleA: 0,
      source: "plan Task 9 (10 kOhm each, only while a button is held; 1 %, CR-SEED-PASSIVES)" },
    { name: "footswitch pull-ups, two", normalA: 2 * pullUp, faultedA: 2 * pullUp, idleA: 0,
      source: "plan Task 9, CR-SEED-PULL-UPS (10.0 kOhm each, power.md:415, only while a footswitch is held; moved off Seed pin 38)" },
    { name: "MIDI OUT buffer and TX pull-up", normalA: MIDI_LOGIC.hc125IccA.value + v / (18e3 * 0.99), faultedA: MIDI_LOGIC.hc125IccA.value + v / (18e3 * 0.99),
      idleA: MIDI_LOGIC.hc125IccA.value,
      source: "plan Task 9, CR-SEED-MIDI: SN74HC125N ICC (TI SCLS104F p. 5, 80 uA, 6 V, -40 to 85 C) always; R_TXPU 18.0 kOhm while TX is low" },
    { name: "MIDI IN receiver", normalA: MIDI_LOGIC.h11l1IccA.value + v / (270 * 0.99), faultedA: MIDI_LOGIC.h11l1IccA.value + v / (270 * 0.99),
      idleA: MIDI_LOGIC.h11l1IccA.value,
      source: "plan Task 9, CR-SEED-MIDI: H11L1M ICC (onsemi H11L3M/D Rev. 4 p. 3, 5.0 mA max at VCC 5 V) always; RD 270 ohm while a 0 bit is received" },
  ]
}

export interface Rail3v3Budget {
  readonly normalA: number
  readonly faultedA: number
  readonly idleA: number
}

export function rail3v3Budget(): Rail3v3Budget {
  const loads = rail3v3Loads()
  const sum = (pick: (l: RailLoad) => number) => loads.reduce((s, l) => s + pick(l), 0)
  return { normalA: sum((l) => l.normalA), faultedA: sum((l) => l.faultedA), idleA: sum((l) => l.idleA) }
}

export interface RailVaBudget {
  readonly opampsA: number
  readonly signalA: number
  readonly dividerA: number
  /** The common output stage's bias divider (Task 8). */
  readonly outputBiasA: number
  /** r_va_load's current at VA_PROTO's highest voltage, in the total. */
  readonly loadResistorA: number
  /** r_va_load's least current while the LM2940 regulates (VA_PROTO at its 11.40 V minimum). */
  readonly minLoadResistorA: number
  readonly totalA: number
}

export function railVaBudget(): RailVaBudget {
  const v = LM2940_12.voutMax.value
  const tol = VA_RESISTORS.tolerance.value
  const opampsA = VA_ALLOCATION.opampPackages.value * TLC2272.iddMaxA.value
  const signalA = VA_ALLOCATION.signalChannels.value * VA_ALLOCATION.channelOutputA.value
  const dividerA = v / (2 * VA_RESISTORS.vmidEachOhms.value * (1 - tol))
  const loadResistorA = v / (VA_RESISTORS.minLoadOhms.value * (1 - tol))
  const minLoadResistorA = LM2940_12.voutMin.value / (VA_RESISTORS.minLoadOhms.value * (1 + tol))
  const outputBiasA = v / (VA_RESISTORS.outputBiasDividerOhms.value * (1 - tol))
  return {
    opampsA, signalA, dividerA, outputBiasA, loadResistorA, minLoadResistorA,
    totalA: opampsA + signalA + dividerA + outputBiasA + loadResistorA,
  }
}

/**
 * VA_PROTO's highest voltage while the LM2940 tracks its input (p. 14 section 7.4.1): the largest S-1
 * adapter with its tolerance, less nothing. The 1N5819's vF and the LM2940's dropout are published only
 * as maxima (1N5817/D p. 2; SNVS769J p. 7), so no drop is credited here.
 */
export function vaProtoTrackingMax(): number {
  return ADAPTER.maxV.value * (1 + ADAPTER.tolerance.value)
}

/**
 * VA_PROTO's highest voltage: the larger of the tracking case and the regulating case (the 12 V row's
 * 12.6 V maximum, SNVS769J p. 7). It holds for any input up to the LM2940's 26 V.
 */
export function vaProtoMax(): number {
  return Math.max(vaProtoTrackingMax(), LM2940_12.voutMax.value)
}

/** The current through the VIN_9V diode at adapter voltage `adapterV`: the R-78E's input and the LM2940's. */
export function vin9vCurrent(adapterV: number): number {
  return vin9vCurrentWith(adapterV, 0)
}

/**
 * The VIN_9V diode's current with `extraA` more drawn through it: the board-codec configuration's loads
 * (plan Task 6, `codec-supplies.ts`), which CR-SEED-POWER-ENTRY leaves Task 6 to budget.
 */
export function vin9vCurrentWith(adapterV: number, extraA: number): number {
  const p3v3 = rail3v3MaxV() * rail3v3Budget().normalA
  const vaBranch = railVaBudget().totalA + LM2940_12.dropoutQuiescentAllowanceA.value
  let amps = 0.1
  for (let i = 0; i < 50; i++) {
    const vin9v = adapterV - schottkyVf(amps)
    amps = p3v3 / (R78E_3V3.efficiencyMin.value * vin9v) + R78E_3V3.quiescentA.value + vaBranch + extraA
  }
  return amps
}

/** VA_PROTO's lowest voltage at adapter voltage `adapterV`: in dropout, or at the regulated minimum. */
export function vaProtoMin(adapterV: number): number {
  return vaProtoMinWith(adapterV, 0)
}

/** VA_PROTO's lowest voltage with `extraA` more through the VIN_9V diode (see `vin9vCurrentWith`). */
export function vaProtoMinWith(adapterV: number, extraA: number): number {
  const passThrough = adapterV - schottkyVf(vin9vCurrentWith(adapterV, extraA)) - LM2940_12.dropoutMax.value
  return Math.min(passThrough, LM2940_12.voutMin.value)
}

export interface StageHeadroom {
  readonly va: number
  /** The largest symmetric swing about VMID_PROTO an output stage is guaranteed, on the -1 mA / 500 uA rows. */
  readonly outputVpp: number
  /** The largest symmetric swing a unity follower's input and output both stay inside. */
  readonly followerVpp: number
}

/**
 * Headroom on VA_PROTO = `va`, about VMID_PROTO: VA/2 from two 1 % resistors, plus the buffer's offset.
 * Output: up to VDD+ less the -1 mA row's drop, down to the 500 uA row's rise. Follower: the same, and its
 * input below VDD+ - 1.5 V.
 */
export function stageHeadroom(va: number): StageHeadroom {
  const tol = VA_RESISTORS.tolerance.value
  const hiFrac = (1 + tol) / 2
  const loFrac = (1 - tol) / 2
  const vmidHi = va * hiFrac + TLC2272.vioMax.value
  const vmidLo = va * loFrac - TLC2272.vioMax.value
  const up = va - TLC2272.vohDrop1mA.value - vmidHi
  const down = vmidLo - TLC2272.volRise500uA.value
  const cmUp = va - TLC2272.vicrBelowTop.value - vmidHi
  return { va, outputVpp: 2 * Math.min(up, down), followerVpp: 2 * Math.min(up, down, cmUp) }
}
