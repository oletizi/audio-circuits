/**
 * The h7 Seed bench board's Seed sockets (h7 Seed prototype plan, Task 9): two 1 x 20 female sockets, the full design's
 * Mill-Max 801-43-020-10-012000 on its through-hole footprint (CR-SEED-HEADERS; parts.md:158, R-61), built through
 * `socketPads("prototype")` (circuits/h7-platform/socket-pads.ts) as the pedal's `interface` block is built: socket A
 * pad n is contract pin n and socket B pad n is contract pin n + 20 (architecture.md:127); every pad's net is the
 * contract's signal (rule 7); pins 16-19 carry the Seed-audio nets `PROTOTYPE_RESERVED_NETS` names, a departure the
 * spec names ("The contract"); pads A20 and B20, pins 20 and 40, are both GND, so the board joins them (S-4).
 */
import type { Network } from "../../../lib/model/index.ts"
import { socketPads } from "../../h7-platform/socket-pads.ts"
import { block, part } from "../../h7-platform/pedal/build.ts"
import { SEED_SOCKET } from "../parts.ts"

/** The two sockets' ids: `a` holds contract pins 1-20, `b` pins 21-40. */
export const SEED_SOCKETS = { a: "j_seed_a", b: "j_seed_b" } as const

const SRC =
  "spec \"The board\" (the Seed in two 1 x 20 female sockets); CR-SEED-HEADERS (MODULE_SOCKET, parts.md:158, R-61); " +
  "pads per architecture.md:127; nets from module-interface.json (architecture.md:292, rule 7); pins 16-19 on " +
  "PROTOTYPE_RESERVED_NETS (spec \"The contract\"); pins 20 and 40 both GND (contract S-4)"

export function seedBlock(): Network {
  const pads = socketPads("prototype")
  return block([
    part(SEED_SOCKETS.a, "connector", pads.J_MOD_A, SEED_SOCKET, `${SRC}; contract pins 1-20`),
    part(SEED_SOCKETS.b, "connector", pads.J_MOD_B, SEED_SOCKET, `${SRC}; contract pins 21-40`),
  ], pads.nets)
}
