/**
 * The stack against the bench rig less its junctions, canonically, with only the representation changes plan 2 names
 * (`STACK_REPRESENTATION_CHANGES`, `circuits/h7-seed-stack/panel-parts.ts`; plan 2 decisions 7 and 11) set aside, and each
 * of those held to `NC`. Shared by `./h7-seed-stack.test.ts` and `./h7-seed-stack-panel-parts.test.ts`, which both hold the
 * stack to the bench's circuit.
 *
 * A DROPPED pin is removed from the bench side, after checking the bench had it and had it `NC`, and the stack is checked
 * not to carry it. An ADDED pin is removed from the stack side, after checking the stack has it `NC`, and the bench is
 * checked not to carry it. Anything else that differs is a difference, reported by component id.
 */
import { canonicalNetwork, type CanonicalComponent } from "../../circuits/h7-seed-bench/equivalence.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import type { ControlFits } from "../../circuits/h7-seed-bench/manifest.ts"
import { benchRig } from "../../circuits/h7-seed-bench/rig.ts"
import { STACK_REPRESENTATION_CHANGES } from "../../circuits/h7-seed-stack/panel-parts.ts"
import type { Network } from "../../lib/model/index.ts"

const JUNCTION_IDS: ReadonlySet<string> = new Set(JUNCTIONS.map(junctionBoardId))

/** The pin's canonical connection on `c`, package pins and every unit's; undefined when `c` has no such pin. */
function pinNet(c: CanonicalComponent, pin: string): string | undefined {
  return [c.pins, ...Object.values(c.units)].map((pins) => pins[pin]).find((n) => n !== undefined)
}

function withoutPin(c: CanonicalComponent, pin: string): CanonicalComponent {
  const drop = (pins: Readonly<Record<string, string>>) => Object.fromEntries(Object.entries(pins).filter(([p]) => p !== pin))
  return { ...c, pins: drop(c.pins), units: Object.fromEntries(Object.entries(c.units).map(([u, pins]) => [u, drop(pins)])) }
}

/** How many components each change applied to in one comparison, keyed `<mpn>/<pin>`. */
export type ChangeCounts = ReadonlyMap<string, number>

export interface StackComparison {
  /** Every difference, each naming its component and pin; empty when the stack is the bench's circuit. */
  readonly differences: readonly string[]
  readonly applied: ChangeCounts
}

/** `stack` (the stack's network for `fits`, or a copy of it) against `benchRig(fits)` less its junctions. */
export function compareStackToBench(fits: ControlFits, stack: Network): StackComparison {
  const bench = new Map(canonicalNetwork(benchRig(fits)).filter((c) => !JUNCTION_IDS.has(c.id)).map((c) => [c.id, c]))
  const ours = new Map(canonicalNetwork(stack).map((c) => [c.id, c]))
  const mpnOf = new Map(stack.components.map((c) => [c.id, c.part?.mpn]))
  const differences: string[] = []
  const applied = new Map<string, number>()
  for (const change of STACK_REPRESENTATION_CHANGES) {
    const key = `${change.componentMpn}/${change.pin}`
    applied.set(key, 0)
    for (const [id, mpn] of mpnOf) {
      if (mpn !== change.componentMpn) continue
      const b = bench.get(id)
      const s = ours.get(id)
      if (b === undefined || s === undefined) continue
      applied.set(key, (applied.get(key) ?? 0) + 1)
      const [had, has] = [pinNet(b, change.pin), pinNet(s, change.pin)]
      if (change.change === "dropped") {
        if (had !== "NC") differences.push(`${id} pin ${change.pin} (dropped): the bench's is ${had ?? "absent"}, not NC`)
        if (has !== undefined) differences.push(`${id} pin ${change.pin} (dropped): the stack still carries it, ${has}`)
        bench.set(id, withoutPin(b, change.pin))
      } else {
        if (has !== "NC") differences.push(`${id} pin ${change.pin} (added): the stack's is ${has ?? "absent"}, not NC`)
        if (had !== undefined) differences.push(`${id} pin ${change.pin} (added): the bench already carries it, ${had}`)
        ours.set(id, withoutPin(s, change.pin))
      }
    }
  }
  for (const id of new Set([...bench.keys(), ...ours.keys()])) {
    const [b, s] = [bench.get(id), ours.get(id)]
    if (JSON.stringify(b) !== JSON.stringify(s)) {
      differences.push(`${id}: bench ${JSON.stringify(b) ?? "absent"}, stack ${JSON.stringify(s) ?? "absent"}`)
    }
  }
  return { differences, applied }
}
