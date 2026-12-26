/**
 * The h7 Seed stack seed board's parts-list conditions (`boards/h7-seed-stack-seed/perfboard.json` `"bomConditions"`):
 * the shared rails (`./conditions.ts`). The board carries no resistor and no trimmer (its parts are the Seed's two 1x20
 * sockets, two test pads and the bus headers), so it declares no bound; the rails still set the parts list's
 * capacitor rule and are what the board's sockets carry.
 */
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import { stackBomConditions } from "./conditions.ts"

export const bomConditions: BomConditionsExport = (): BomConditions => stackBomConditions("seed", {})
