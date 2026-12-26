/**
 * The h7 Seed stack bypass board's parts-list conditions (`boards/h7-seed-stack-bypass/perfboard.json`
 * `"bomConditions"`): the shared rails (`./conditions.ts`). Its two resistors, bypass_r_relay_en 3.9 kOhm and
 * bypass_r_bpd 15 kOhm (the relay driver's gate resistor and pull-down), are above the 1270 ohms the 12.6 V rail covers
 * (12.6^2 / 3900 = 41 mW, doubled 0.081 W), so the board declares no bound.
 */
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import { stackBomConditions } from "./conditions.ts"

export const bomConditions: BomConditionsExport = (): BomConditions => stackBomConditions("bypass", {})
