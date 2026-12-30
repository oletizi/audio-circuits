/**
 * The h7 Seed stack bypass board's parts-list conditions (`boards/h7-seed-stack-bypass/perfboard.json`
 * `"bomConditions"`): the shared rails (`./conditions.ts`). Its two resistors, bypass_r_relay_en 3.9 kOhm and
 * bypass_r_bpd 15 kOhm (the relay driver's gate resistor and pull-down), are above the 1270 ohms the 12.6 V rail covers
 * (12.6^2 / 3900 = 41 mW, doubled 0.081 W), so the board declares no bound.
 */
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import type { BoardRequirements, BoardRequirementsExport, Constraint } from "../../../tools/bom/requirements.ts"
import {
  BLOCKS, busPositions, constrained, diode1n4148, envelope, stackBomConditions, boundedStackRequirements,
} from "./conditions.ts"

export const bomConditions: BomConditionsExport = (): BomConditions => stackBomConditions("bypass", {})

// ---- Parts-selection requirements (plan Task 9; spec sections 2, 2b) ------------------------------------------------

const B = `${BLOCKS}/bypass.ts`
/** The relay gate's divider is computed at its resistors' 1 % limits: the least onboard pull-up the gate tolerates
 * (87.4 kOhm, against the 100 kOhm criterion) and the gate's drive at the 3V3_D minimum. */
const GATE_DIVIDER_1PCT: Constraint = {
  kind: "tolerance", maxPercent: 1,
  source: "docs/h7-platform/architecture.md:266 (section 4.9, R-13 as amended by R-57): R_pd x 1.01 x (3.513 / 0.5 - 1) " +
    "- R_series x 0.99 <= 100 kOhm, and the gate's 2.58 V at 3V3_D minimum, both taken at the resistors' 1 % limits",
}
const RELAY = (side: string, lines: string): string =>
  `${B}:${lines}: K_BYP_${side}, the DPDT bypass relay; its contacts carry the audio (coils off, each input jack ` +
    "joins its output jack through two NC contacts, bypass.ts:15-16); coil 3 V, 91 ohm (circuits/h7-seed-bench/parts.ts:67-72), " +
    "which V_COIL's budget and the link bound take (circuits/h7-seed-bench/supplies.ts rail3v3Loads)"
const SUPPRESSOR = `the coil's flyback path, ${B}:21-22 (bypass-relay.md:102); the flyback peak is circuits/h7-seed-bench/bypass-drive.ts:102 flybackPeak`

export const bomRequirements: BoardRequirementsExport = (): BoardRequirements =>
  boundedStackRequirements({
    bypass_k_byp_in: envelope("G6K-2P-Y-DC3", RELAY("IN", "65-67"), true),
    bypass_k_byp_out: envelope("G6K-2P-Y-DC3", RELAY("OUT", "68-70"), true),
    bypass_q_byp: envelope("TN0702",
      `${B}:71-72: Q_BYP, the relay coils' low-side N-MOSFET driven from the 3.3 V RELAY_EN; TN0702N3-G, VGS(th) ` +
        "0.5-1.0 V, RDS(on) 2.5 ohm at 3 V (circuits/h7-seed-bench/parts.ts:73-74)", false),
    bypass_r_relay_en: constrained("control", `${B}:73-74: R_RELAY_EN 3.9 kOhm, the gate's series resistor from RELAY_EN`, [
      GATE_DIVIDER_1PCT,
    ]),
    bypass_r_bpd: constrained("control", `${B}:75: R_BPD 15.0 kOhm, the gate pull-down`, [GATE_DIVIDER_1PCT]),
    bypass_d_bf_in: diode1n4148(`${B}:76: D_BF_IN, ${SUPPRESSOR}`),
    bypass_d_bz_in: envelope("1N5242B", `${B}:77: D_BZ_IN, the 12 V Zener in ${SUPPRESSOR}`, false),
    bypass_d_bf_out: diode1n4148(`${B}:78: D_BF_OUT, ${SUPPRESSOR}`),
    bypass_d_bz_out: envelope("1N5242B", `${B}:79: D_BZ_OUT, the 12 V Zener in ${SUPPRESSOR}`, false),
    ...busPositions("bypass"),
  }, [])
