/**
 * The h7 Seed stack's network (plan 1 Task 1; CR-STACK-SINGLE-SOURCE in docs/h7-seed-stack/decisions.md; spec decision 10).
 *
 * It is READ from the bench's circuit, `benchRig` (`../h7-seed-bench/rig.ts`), and not copied: the same blocks, the same Seed
 * pins, the same values, less the bench's wire junctions, which exist to take lab wires and have no place in a stack whose
 * boards plug together. A net is implied by pin references, so a net whose only pins were junction pads would vanish with
 * them; none is (the test computes it for all 64 fits), so every net survives.
 */
import type { Component, Network } from "../../lib/model/index.ts"
import { JUNCTIONS, junctionBoardId } from "../h7-seed-bench/junctions.ts"
import { benchRig } from "../h7-seed-bench/rig.ts"
import type { ControlFits } from "../h7-seed-bench/manifest.ts"
import { applyKeptForms, applySubstitutions, keptFor, substitutionsFor } from "./panel-parts.ts"
import { applyLaidDown } from "./laid-down.ts"

/** `rig` without any bench junction: its components, and their ids in each block's record. */
export function withoutJunctions(rig: Network): Network {
  const junctionIds: ReadonlySet<string> = new Set(JUNCTIONS.map(junctionBoardId))
  const keep = (c: Component): boolean => !junctionIds.has(c.id)
  return {
    ...rig,
    components: rig.components.filter(keep),
    blocks: rig.blocks.map((b) => ({ ...b, componentIds: b.componentIds.filter((id) => !junctionIds.has(id)) })),
  }
}

/**
 * The stack's circuit for one choice of control fits, its panel parts in their panel-mount form (`./panel-parts.ts`,
 * CR-STACK-PANEL-PARTS): the same circuit, the substituted parts' MPN, footprint, symbol and pads changed, and the kept
 * panel parts (pots, lamps) given their footprint and pads, and the parts over the stack's height limit laid down
 * (`./laid-down.ts`, the owner's G357).
 */
export function h7SeedStack(fits: ControlFits): Network {
  return applyLaidDown(applyKeptForms(applySubstitutions(withoutJunctions(benchRig(fits)), substitutionsFor(fits)), keptFor(fits)))
}
