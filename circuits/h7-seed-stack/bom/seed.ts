/**
 * The h7 Seed stack seed board's parts-list conditions (`boards/h7-seed-stack-seed/perfboard.json` `"bomConditions"`):
 * the shared rails (`./conditions.ts`). The board carries no resistor and no trimmer (its parts are the Seed's two 1x20
 * sockets, two test pads and the bus headers), so it declares no bound; the rails still set the parts list's
 * capacitor rule and are what the board's sockets carry.
 */
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import type { BoardRequirements, BoardRequirementsExport } from "../../../tools/bom/requirements.ts"
import { BLOCKS, busPositions, envelope, stackBomConditions, stackRequirements } from "./conditions.ts"

export const bomConditions: BomConditionsExport = (): BomConditions => stackBomConditions("seed", {})

// ---- Parts-selection requirements (plan Task 9; spec section 2b) ----------------------------------------------------

/**
 * The Seed's sockets: the full design's low-profile Mill-Max 801-43-020-10-012000, chosen there for the pedal's module
 * envelope and 15.17 mm stack height (docs/h7-platform/decisions.md:166, R-61; parts.md:158). Whether the stack board
 * depends on that height, or would take any 2.54 mm 1 x 20 female strip the Seed's pins mate with, is not settled
 * from the circuit: the strictest plausible requirement, the named device only, stands until the owner answers.
 */
const SEED_SOCKET_WHY = (part: string, pins: string): string =>
  `${BLOCKS}/seed.ts:${part}: the Seed's ${pins} socket, Mill-Max 801-43-020-10-012000 (CR-SEED-HEADERS, the full ` +
  "design's R-61 low-profile socket); the named device only, pending the owner on whether its height matters here"

export const bomRequirements: BoardRequirementsExport = (): BoardRequirements =>
  stackRequirements({
    seed_j_seed_a: envelope("801-43-020-10-012000", SEED_SOCKET_WHY("25", "contract pins 1-20"), false),
    seed_j_seed_b: envelope("801-43-020-10-012000", SEED_SOCKET_WHY("26", "contract pins 21-40"), false),
    ...busPositions("seed"),
  }, [])
