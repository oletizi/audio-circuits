/**
 * The h7 Seed stack seed board's parts-list conditions (`boards/h7-seed-stack-seed/perfboard.json` `"bomConditions"`):
 * the shared rails (`./conditions.ts`). The board carries no resistor and no trimmer (its parts are the Seed's two 1x20
 * sockets, two test pads and the bus headers), so it declares no bound; the rails still set the parts list's
 * capacitor rule and are what the board's sockets carry.
 */
import type { BomConditions, BomConditionsExport } from "../../../tools/bom/conditions.ts"
import type { BoardRequirements, BoardRequirementsExport, EnvelopeParameter } from "../../../tools/bom/requirements.ts"
import { BLOCKS, busPositions, envelopeWith, stackBomConditions, stackRequirements } from "./conditions.ts"

export const bomConditions: BomConditionsExport = (): BomConditions => stackBomConditions("seed", {})

// ---- Parts-selection requirements (plan Task 9; spec section 2b) ----------------------------------------------------

/**
 * The Seed's sockets. Their height does not matter on the stack: the owner put the Seed at the back of an open-backed
 * case where "Depth does not limit the stack" (docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md:31-36,
 * decisions 2 and 3), and the stack's height census checks the rearmost board, the Seed's, against no limit
 * (circuits/h7-seed-stack/layout/heights.ts:113-150). The Mill-Max's low profile was the full pedal's (R-61, its
 * 15.17 mm stack height). What the position needs is a 1 x 20 female strip at 2.54 mm whose contacts take the Seed's
 * 0.635 mm (0.025 in) square pins (mechanical-and-controls.md:240-245), so it is a tier 2 envelope on those four parameters: the
 * footprint check compares package, rows, pins and pitch but not what lead the contacts accept.
 */
const SOCKET_PART_SOURCE = "circuits/h7-seed-bench/parts.ts:101-102 (SEED_SOCKET on Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical)"
const SEED_PINS =
  "docs/h7-platform/mechanical-and-controls.md:240-245 (FIG-SEED-IN-SOCKETS, from the Daisy Seed datasheet v1.2.0 p. 10: " +
  "\"its 0.635 square posts\")"
const MATE = "docs/h7-platform/mechanical-and-controls.md:216 (the 801-43 \"accepts 0.64 square pins\", catalogue p. 53 FIG. 4)"

/** What the socket must be: a 1 x 20 strip at 2.54 mm whose contacts take the Seed's 0.635 mm square pins. No height. */
const SEED_SOCKET_PARAMETERS: readonly EnvelopeParameter[] = [
  { name: "pitch-mm", unit: "mm", min: 2.54, max: 2.54, source: `${SOCKET_PART_SOURCE}: the Seed's 0.1 in pin rows` },
  { name: "pins", unit: "", min: 20, max: 20, source: `${SOCKET_PART_SOURCE}; ${BLOCKS}/seed.ts:1-6 (two 1 x 20 female sockets)` },
  { name: "rows", unit: "", min: 1, max: 1, source: `${SOCKET_PART_SOURCE}; ${BLOCKS}/seed.ts:1-6` },
  {
    name: "accepts-square-lead-mm", unit: "mm", min: 0.635,
    source: `${SEED_PINS}: the Seed's pins are 0.025 in (0.635 mm) square posts, so the largest square lead the ` +
      `contacts accept must be at least that; the fitted socket accepts 0.64 square (${MATE}; ` +
      "docs/h7-seed-prototype/decisions.md:207-208)",
  },
]

const SEED_SOCKET_WHY = (part: string, pins: string): string =>
  `${BLOCKS}/seed.ts:${part}: the Seed's ${pins} socket. Its height does not matter on the stack (stack design spec ` +
  ":31-36; heights.ts:113-150); it must be a 1 x 20 strip at 2.54 mm whose contacts take the Seed's 0.635 mm square " +
  "pins, which the footprint check alone does not compare"

export const bomRequirements: BoardRequirementsExport = (): BoardRequirements =>
  stackRequirements({
    seed_j_seed_a: envelopeWith("801-43-020-10-012000", SEED_SOCKET_WHY("25", "contract pins 1-20"), false, SEED_SOCKET_PARAMETERS),
    seed_j_seed_b: envelopeWith("801-43-020-10-012000", SEED_SOCKET_WHY("26", "contract pins 21-40"), false, SEED_SOCKET_PARAMETERS),
    ...busPositions("seed"),
  }, [])
