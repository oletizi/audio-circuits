/**
 * The h7 Seed stack seed board's parts-list conditions (`boards/h7-seed-stack-seed/perfboard.json` `"bomConditions"`):
 * the shared rails (`./conditions.ts`). The board carries no resistor and no trimmer (its parts are the Seed's two 1x20
 * sockets, two test pads and the bus headers), so it declares no bound; the rails still set the parts list's
 * capacitor rule and are what the board's sockets carry.
 */
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import type { BoardRequirements, BoardRequirementsExport } from "../../../tools/bom/requirements.ts"
import { BLOCKS, busPositions, footprintOnly, stackBomConditions, stackRequirements } from "./conditions.ts"

export const bomConditions: BomConditionsExport = (): BomConditions => stackBomConditions("seed", {})

// ---- Parts-selection requirements (plan Task 9; spec section 2b) ----------------------------------------------------

/**
 * The Seed's sockets. Their height does not matter on the stack: the owner put the Seed at the back of an open-backed
 * case where "Depth does not limit the stack" (docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md:31-36,
 * decisions 2 and 3), and the stack's height census checks the rearmost board, the Seed's, against no limit
 * (circuits/h7-seed-stack/layout/heights.ts:113-150). The Mill-Max's low profile was the full pedal's (R-61, its
 * 15.17 mm stack height). What the position needs is a 1 x 20 female strip at 2.54 mm on its socket-strip footprint,
 * which fixes pitch, rows and pins; the strip must also take the Seed's pins (the 801-43 "accepts 0.025-0.037 in
 * leads", docs/h7-seed-prototype/decisions.md:207-208), which the footprint check does not compare.
 */
const SEED_SOCKET_WHY = (part: string, pins: string): string =>
  `${BLOCKS}/seed.ts:${part}: the Seed's ${pins} socket, a 1 x 20 female strip at 2.54 mm; its height does not ` +
  "matter on the stack (stack design spec :31-36; heights.ts:113-150), so the socket-strip footprint fixes what it " +
  "needs: pitch, rows and pins; the strip must take the Seed's pins, which the 801-43 does at 0.025-0.037 in " +
  "(docs/h7-seed-prototype/decisions.md:207-208), and the footprint check does not compare that"

export const bomRequirements: BoardRequirementsExport = (): BoardRequirements =>
  stackRequirements({
    seed_j_seed_a: footprintOnly(SEED_SOCKET_WHY("25", "contract pins 1-20")),
    seed_j_seed_b: footprintOnly(SEED_SOCKET_WHY("26", "contract pins 21-40")),
    ...busPositions("seed"),
  }, [])
