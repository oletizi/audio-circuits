/**
 * The h7 Seed stack power board's parts-list conditions (`boards/h7-seed-stack-power/perfboard.json`
 * `"bomConditions"`): the shared rails (`./conditions.ts`) and a bound for each part the 12.6 V rail alone refuses.
 *
 * Refused by the rail: the four 0 ohm links from the R-78E3.3's output (power_3V3_PROTO) to its branches. At 0 ohms a
 * voltage says nothing about dissipation, so each takes an "amps" bound: the most current its branch can draw, read
 * from the model's own loads (circuits/h7-seed-bench/supplies.ts, circuits/h7-seed-bench/blocks/io.ts and panel.ts).
 * I^2 x 0 ohms is 0 W whatever the figure; the figure is still a claim about the circuit, and the catalog part's
 * current rating is checked against it by a reviewer.
 *
 * Not refused: power_r_va_load 2.2 kOhm across VA_PROTO (12.6^2 / 2200 = 72 mW, doubled 0.144 W), the VMID divider
 * (100 kOhm) and power_r_vmid_in (10 kOhm) are all above the 1270 ohm threshold and are rated over the whole rail.
 */
import { LM2940_12, MIDI_LOGIC, rail3v3Loads, railVaBudget } from "../../h7-seed-bench/supplies.ts"
import { MIDI_VALUES } from "../../h7-seed-bench/blocks/io.ts"
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import type { BoardRequirements, BoardRequirementsExport, EnvelopeParameter } from "../../../tools/bom/requirements.ts"
import {
  BLOCKS, V3_MAX_V, VIN_MAX_V, busPositions, constrained, envelope, envelopeWith, role, sig, stackBomConditions,
  boundedStackRequirements, tlc2272a,
} from "./conditions.ts"

/** 1 % metal film at its low end (CR-SEED-PASSIVES, MFR-25FBF52), as supplies.ts takes it. */
const RESISTOR_LOW = 0.99

function loadNamed(name: string): number {
  const load = rail3v3Loads().find((l) => l.name === name)
  if (load === undefined) {
    throw new Error(
      `circuits/h7-seed-stack/bom/power.ts: circuits/h7-seed-bench/supplies.ts rail3v3Loads() has no load named ` +
        `"${name}", so the 0 ohm link that feeds it has no current to be bounded by. Rename the lookup to the load's ` +
        "current name; the figure is not defaulted.",
    )
  }
  return Math.max(load.normalA, load.faultedA)
}

const COIL_A = loadNamed("relay coils, two")

/** panel.ts: two LEDs, each from V_LED through r_led 100 ohm to a TN0702 drain; LED drop and FET on-resistance taken
 * as 0, an upper bound above the 20 mA per LED allocation supplies.ts carries. */
const LED_OHMS = 100
const LED_A = (2 * V3_MAX_V) / (LED_OHMS * RESISTOR_LOW)

/** blocks/io.ts, everything on V_MIDI at once, each at its worst. */
const RA_GROUP_OHMS = (MIDI_VALUES.raEachOhms * RESISTOR_LOW) / MIDI_VALUES.raCount
const MIDI_LOOP_A = V3_MAX_V / RA_GROUP_OHMS
const MIDI_GATE_A = V3_MAX_V / (MIDI_VALUES.rMgpOhms * RESISTOR_LOW)
const MIDI_TXPU_A = V3_MAX_V / (MIDI_VALUES.txPullUpOhms * RESISTOR_LOW)
const MIDI_RD_A = V3_MAX_V / (MIDI_VALUES.rdOhms * RESISTOR_LOW)
const MIDI_A = MIDI_LOOP_A + MIDI_GATE_A + MIDI_TXPU_A + MIDI_RD_A + MIDI_LOGIC.hc125IccA.value + MIDI_LOGIC.h11l1IccA.value

/** panel.ts: six button pull-ups and two footswitch pull-ups, 10.0 kOhm each from 3V3_PU, all held at once. */
const PULL_UP_COUNT = 8
const PULL_UP_OHMS = 10e3
const PU_A = (PULL_UP_COUNT * V3_MAX_V) / (PULL_UP_OHMS * RESISTOR_LOW)

const V3 = `${sig(V3_MAX_V)} V (rail3v3MaxV, the R-78E3.3 at 3.3 V + 3 %)`

export const bomConditions: BomConditionsExport = (): BomConditions =>
  stackBomConditions("power", {
    power_r_link_coil: {
      amps: COIL_A,
      basis:
        `0 ohm link power_3V3_PROTO to V_COIL, which feeds only the bypass board's two relay coils: supplies.ts ` +
        `rail3v3Loads "relay coils, two" = 2 x ${V3} / (91 ohm x 0.9 x 0.755) = ${sig(COIL_A)} A (Omron 91 ohm coil, ` +
        "-10 %, cold -40 C x 0.755, power.md:441's method)",
    },
    power_r_link_led: {
      amps: LED_A,
      basis:
        `0 ohm link power_3V3_PROTO to V_LED, which feeds only the controls board's two LEDs, each through r_led ` +
        `100 ohm (blocks/panel.ts): 2 x ${V3} / (100 ohm x 0.99) = ${sig(LED_A)} A, LED drop and the TN0702's ` +
        "on-resistance taken as 0 (an upper bound; supplies.ts allocates 20 mA per LED)",
    },
    power_r_link_midi: {
      amps: MIDI_A,
      basis:
        `0 ohm link power_3V3_PROTO to V_MIDI, everything on V_MIDI at its worst at once (blocks/io.ts): the MIDI OUT ` +
        `ring shorted to GND through RA 4 x 130 ohm in parallel at -1 %, ${V3} / ${sig(RA_GROUP_OHMS)} ohm = ` +
        `${sig(MIDI_LOOP_A)} A (Q_MIDI on-resistance 0); r_mgp 1.00 kOhm ${sig(MIDI_GATE_A)} A; r_txpu 18.0 kOhm ` +
        `${sig(MIDI_TXPU_A)} A; r_rd 270 ohm ${sig(MIDI_RD_A)} A; SN74HC125N ICC 80 uA and H11L1M ICC 5.0 mA ` +
        `(supplies.ts MIDI_LOGIC) - total ${sig(MIDI_A)} A`,
    },
    power_r_link_pu: {
      amps: PU_A,
      basis:
        `0 ohm link power_3V3_PROTO to 3V3_PU, which feeds only the controls board's six button and two footswitch ` +
        `pull-ups, 10.0 kOhm each (blocks/panel.ts; supplies.ts rail3v3Loads): all eight held, 8 x ${V3} / ` +
        `(10 kOhm x 0.99) = ${sig(PU_A)} A`,
    },
  })

// ---- Parts-selection requirements (plan Task 9; spec sections 2, 2b, 2c) -------------------------------------------

const P = `${BLOCKS}/power.ts`
const S = "circuits/h7-seed-bench/supplies.ts"
/** The LM2940's stated output-capacitor window, as the model cites it at c_va_out. */
const COUT_WINDOW = `${P}:80-81 (TI SNVS769J p. 15 section 8.1: COUT >= 22 uF, ESR 100 mOhm to 1 ohm; p. 16 Fig. 27)`
const COUT_MIN_F = LM2940_12.coutMinF.value
const COUT_ESR_MIN_OHMS = 0.1
const COUT_ESR_MAX_OHMS = 1
/** G401, the owner on part selection's question 4: no 100 uF part fitting C5 states a minimum or typical ESR, and
 * he accepted the stated maximum as showing the LM2940's 100 mOhm floor is met ("accept the max esr as good enough"). */
const COUT_MIN_ESR_BY_MAX = "docs/known-gaps.md G401: the owner accepts C5's stated maximum ESR as showing the LM2940's minimum"

const VA_BUDGET = railVaBudget()

/**
 * u_va, the LM2940 (G382: bought as LM2940CT-12, standing in for the model's LM2940CT-12/NOPB, the owner's decision;
 * this envelope carries that case). Every parameter is a figure the model's own supply analysis takes from it.
 */
const LM2940_PARAMETERS: readonly EnvelopeParameter[] = [
  {
    name: "vout-nominal-volts", unit: "V", equals: "12",
    source: `${P}:17-18 and :78-79 (VA_PROTO, the LM2940CT-12; CR-SEED-VA-PROTO) and ${S}:39-44 (LM2940CT-12/NOPB): ` +
      "the fixed 12 V device",
  },
  {
    name: "pinout", unit: "", equals: "IN-GND-OUT",
    source: `${P}:79 (TI SNVS769J p. 3, TO-220 NDE: 1 IN, 2 GND, 3 OUT): pads 1, 2, 3 of the footprint are wired ` +
      "VIN_9V, GND, VA_PROTO, so a substitute in the same TO-220 must take the same order",
  },
  {
    name: "dropout-ground-current-amps", unit: "A", max: LM2940_12.dropoutQuiescentAllowanceA.value,
    source: `${S}:45-54 LM2940_12.dropoutQuiescentAllowanceA (${LM2940_12.dropoutQuiescentAllowanceA.source}): the ` +
      "regulator's own draw in dropout, which vin9vCurrent (supplies.ts:225-234) adds to the VIN_9V diode current and " +
      "vaProtoMin (:237-240) takes through the diode's drop; a larger ground current lowers VA_PROTO under the headroom figures",
  },
  {
    name: "vout-min-volts", unit: "V", min: LM2940_12.voutMin.value,
    source: `${S}:42 LM2940_12.voutMin (${LM2940_12.voutMin.source}): VA_PROTO's least regulated value, which the ` +
      "minimum-load check (supplies.ts:195) and the stages' headroom take",
  },
  {
    name: "vout-max-volts", unit: "V", max: LM2940_12.voutMax.value,
    source: `${S}:41 LM2940_12.voutMax (${LM2940_12.voutMax.source}): VA_PROTO never above 12.6 V, under the ` +
      `TLC2272's 16 V (${P}:17-18, CR-SEED-VA-PROTO), and the 12.6 V every stack rating is taken at (vaProtoMax)`,
  },
  {
    name: "dropout-max-volts", unit: "V", max: LM2940_12.dropoutMax.value,
    source: `${S}:44 LM2940_12.dropoutMax (${LM2940_12.dropoutMax.source}): VA_PROTO's lowest value in dropout ` +
      "(vaProtoMin, supplies.ts:237-239) takes it",
  },
  {
    name: "iout-max-amps", unit: "A", min: VA_BUDGET.totalA,
    source: `${S}:188 railVaBudget().totalA, VA_PROTO's whole load at its highest voltage, ${sig(VA_BUDGET.totalA * 1e3)} mA`,
  },
  {
    name: "vin-max-volts", unit: "V", min: VIN_MAX_V,
    source: `circuits/h7-seed-stack/bom/conditions.ts VIN_MAX_V: VIN_9V follows the adapter, at most ${sig(VIN_MAX_V)} V ` +
      `(vaProtoTrackingMax, ${S}:208)`,
  },
  {
    name: "min-load-amps", unit: "A", max: VA_BUDGET.minLoadResistorA,
    source: `${S}:195 railVaBudget().minLoadResistorA: r_va_load's least current while regulating, ` +
      `${sig(VA_BUDGET.minLoadResistorA * 1e3)} mA (VA_PROTO 11.40 V into 2.2 kOhm +1 %), the load the board guarantees ` +
      `(${P}:82-83, SNVS769J p. 7 section 6.7: the output row is stated for 5 mA <= IOUT)`,
  },
  {
    name: "cout-min-farads", unit: "F", max: COUT_MIN_F,
    source: `${COUT_WINDOW}; ${S}:57 coutMinF: a regulator needing no more than the LM2940's 22 uF`,
  },
  {
    name: "cout-esr-min-ohms", unit: "ohm", max: COUT_ESR_MIN_OHMS,
    source: `${COUT_WINDOW}: a regulator whose stable ESR floor is no higher than the LM2940's 100 mOhm`,
  },
  {
    name: "cout-esr-max-ohms", unit: "ohm", min: COUT_ESR_MAX_OHMS,
    source: `${COUT_WINDOW}: a regulator stable up to at least the LM2940's 1 ohm`,
  },
]

const SUPPLY_100N = (where: string): string => `${where}: 100 nF high-frequency decoupling`
const SUPPLY_10U = (where: string): string => `${where}: 10 uF bulk`

export const bomRequirements: BoardRequirementsExport = (): BoardRequirements =>
  boundedStackRequirements({
    power_c_vin: role("supply", SUPPLY_10U(`${P}:65 (VIN_9V input bulk, SNVS769J p. 15 Fig. 26 C1)`)),
    power_c_vin_hf: role("supply", SUPPLY_100N(`${P}:67 (VIN_9V, SNVS769J p. 15 Fig. 26)`)),
    power_c_3v3_hf: role("supply", SUPPLY_100N(`${P}:71 (the R-78E3.3's output, RECOM p. I-1 note 4)`)),
    power_c_3v3_bulk: role("supply", SUPPLY_10U(`${P}:72 (the R-78E3.3's output, RECOM p. I-4 C2; 220 uF max load)`)),
    power_c_va_out: constrained("supply",
      `${P}:80-81: the LM2940's COUT on VA_PROTO, its stability capacitor. COUT >= 22 uF is held by the fitted 100 uF at ` +
        "the supply role's 20 % (80 uF at least) and checked by the u_va coupling against the regulator's own " +
        "cout-min-farads; the constraint vocabulary has no capacitance minimum to state it here", [
        {
          kind: "esr", minOhms: COUT_ESR_MIN_OHMS, maxOhms: COUT_ESR_MAX_OHMS, source: COUT_WINDOW,
          minShownByStatedMax: COUT_MIN_ESR_BY_MAX,
        },
      ]),
    power_c_vmid: role("supply", `${P}:89: the VMID divider node's 10 uF filter (analog.md:148, corner 0.32 Hz)`),
    power_c_vmid_hf: role("supply", SUPPLY_100N(`${P}:97 (u_vmid's V+, PWR-11)`)),
    power_c_vmid_bulk: role("supply", SUPPLY_10U(`${P}:98 (u_vmid's V+, PWR-11)`)),
    power_r_link_coil: role("supply", `${P}:73: 0 ohm link from the 3.3 V rail to V_COIL`),
    power_r_link_led: role("supply", `${P}:74: 0 ohm link from the 3.3 V rail to V_LED`),
    power_r_link_midi: role("supply", `${P}:75: 0 ohm link from the 3.3 V rail to V_MIDI`),
    power_r_link_pu: role("supply", `${P}:76: 0 ohm link from the 3.3 V rail to 3V3_PU`),
    power_r_va_load: constrained("supply", `${P}:82-83: the LM2940's minimum load across VA_PROTO`, [
      {
        kind: "tolerance", maxPercent: 1,
        source: `${S}:88 VA_RESISTORS.tolerance (1 %) and :195 minLoadResistorA: 11.40 V / (2.2 kOhm x 1.01) = ` +
          `${sig(VA_BUDGET.minLoadResistorA * 1e3)} mA against the 5 mA the LM2940's output row needs (SNVS769J p. 7); ` +
          "at 5 % it would be 4.94 mA, under it",
      },
    ]),
    power_r_vmid_top: role("precision-reference",
      `${P}:85-86: VMID_PROTO's divider, VA_PROTO / 2; 1 % because the stages' headroom figure includes its spread ` +
        "(docs/h7-seed-prototype/decisions.md:586-590; supplies.ts:88)"),
    power_r_vmid_bottom: role("precision-reference",
      `${P}:87-88: VMID_PROTO's divider, lower leg; 1 % as r_vmid_top (decisions.md:586-590)`),
    power_r_vmid_in: role("supply",
      `${P}:90-91: the VMID follower's input resistor, which limits the discharge into its input at power-down ` +
        "(analog.md:149); no figure depends on its tolerance (PWR-10's 1 % is the family's, CR-SEED-PASSIVES)"),
    power_d_mod: envelope("1N5819", `${P}:61-62: VIN_MOD's reverse-polarity Schottky (1N5819RLG; supplies.ts:32-36 takes its vF and VRRM)`, false),
    power_d_9v: envelope("1N5819", `${P}:63-64: VIN_9V's reverse-polarity Schottky, one per branch (power.md:26)`, false),
    power_u_3v3: envelope("R-78E3.3-0.5",
      `${P}:69-70: the 3.3 V switching regulator module, RECOM R-78E3.3-0.5 on its own footprint (supplies.ts:61-68)`, false),
    power_u_va: envelopeWith("LM2940-12",
      `${P}:78-79: VA_PROTO's 12 V clamp (CR-SEED-VA-PROTO); G382: bought as LM2940CT-12 for the model's LM2940CT-12/NOPB`,
      false, LM2940_PARAMETERS),
    power_u_vmid: tlc2272a(`${P}:92-96: the VMID_PROTO follower; VMID_PROTO is the reference every audio stage sits on, so ` +
      "its noise reaches the outputs (analog.md:151)"),
    power_tp_gnd1: groundLoop(),
    power_tp_gnd2: groundLoop(),
    power_tp_gnd3: groundLoop(),
    power_tp_gnd4: groundLoop(),
    ...busPositions("power"),
  }, [
    {
      kind: "output-capacitor-stability", regulator: "power_u_va", capacitor: "power_c_va_out",
      source: `${COUT_WINDOW}: the selected regulator's stated output-capacitor window against the selected capacitor's ` +
        "capacitance and ESR (spec section 2c)",
      minShownByStatedMax: COUT_MIN_ESR_BY_MAX,
    },
  ])

function groundLoop() {
  return envelope("5001",
    "a scope-probe ground loop, Keystone 5001 (circuits/h7-seed-bench/parts.ts:234-241, CR-BENCH-GROUND-LOOP: base, loop " +
      "and height are the part's own, read from Keystone's catalogue p. 62)", false)
}
