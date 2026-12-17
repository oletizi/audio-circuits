/**
 * The h7 Seed stack's nets in the `Power` net class, which the fab standard routes at 0.5 mm against `Default`'s 0.3 mm
 * (`tools/pcb/fab-standard.ts`), per board (plan 4 Task 3).
 *
 * THE RULE is the bench's (`circuits/h7-seed-bench/layout/net-classes.ts`, the box version's CR-SEED-POWER-NETCLASS): a net
 * is in Power when it carries a supply or load current of tens of mA or more. The stack's circuit is the bench's cut
 * into boards, its nets keep the bench's names, and the bus adds no net that carries supply current beyond those, so the
 * list is the bench's, read from that module rather than copied. Each board takes the listed nets it carries.
 */
import { POWER_NETS } from "../../h7-seed-bench/layout/net-classes.ts"
import { drawnBoardNetwork } from "../drawing/networks.ts"
import { componentNets } from "../../../lib/model/topology.ts"
import type { LaidOutBoard } from "./model-boards.ts"

export const STACK_POWER_NETS: readonly string[] = POWER_NETS

/** The Power nets one board carries, in the list's order. */
export function boardPowerNets(board: LaidOutBoard): readonly string[] {
  const nets = new Set(drawnBoardNetwork(board).components.flatMap(componentNets))
  return STACK_POWER_NETS.filter((n) => nets.has(n))
}
