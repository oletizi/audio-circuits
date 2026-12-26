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
import { MIDI_LOGIC, rail3v3Loads } from "../../h7-seed-bench/supplies.ts"
import { MIDI_VALUES } from "../../h7-seed-bench/blocks/io.ts"
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import { V3_MAX_V, sig, stackBomConditions } from "./conditions.ts"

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
