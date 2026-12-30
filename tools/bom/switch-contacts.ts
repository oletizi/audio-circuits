/**
 * A switch's poles and throws, derived from what the model actually carries: its
 * `positions` and, per position, the pin pairs that position shorts
 * (`SwitchParameters` in lib/model/parameters.ts). The model has no `poles` or
 * `throws` field, so these are COMPUTED from it rather than declared beside it -
 * there is one place to keep correct.
 *
 * - POLES: the most independent contact groups closed in any one position. A
 *   group is a set of terminals joined by that position's pairs, so a position
 *   whose two pairs share a terminal (`common`-`t1`, `common`-`t2`, a bridging
 *   position) is ONE pole, and a DPDT position's two unconnected pairs are two.
 * - THROWS: how many positions close anything. A centre-off position closes
 *   nothing and is not a throw, so ON-OFF-ON is 1P2T, and a momentary push button
 *   (released: nothing, pressed: one pair) is 1P1T.
 *
 * Refused rather than guessed: a position with no `contacts` entry (an omission
 * is not an open position), and a switch that closes nothing in any position
 * (there is nothing to derive from, and 0P0T would match no real part).
 */
import type { SwitchComponent } from "../../lib/model/types.ts"

/** How many disjoint terminal groups a set of shorted pairs forms. */
function groupCount(pairs: readonly (readonly [string, string])[]): number {
  const parent = new Map<string, string>()
  const find = (pin: string): string => {
    let root = pin
    for (;;) {
      const next = parent.get(root) ?? root
      if (next === root) return root
      root = next
    }
  }
  for (const [a, b] of pairs) {
    const rootA = find(a)
    const rootB = find(b)
    if (!parent.has(rootA)) parent.set(rootA, rootA)
    if (!parent.has(rootB)) parent.set(rootB, rootB)
    if (rootA !== rootB) parent.set(rootA, rootB)
  }
  return new Set([...parent.keys()].map(find)).size
}

export function switchPolesAndThrows(component: SwitchComponent): { readonly poles: number; readonly throws: number } {
  const { positions, contacts } = component.parameters
  let poles = 0
  let throws = 0
  for (const position of positions) {
    const pairs = contacts[position]
    if (pairs === undefined) {
      throw new Error(
        `switch "${component.id}": position "${position}" has no entry in parameters.contacts, so what it ` +
          "closes is unknown and its poles and throws cannot be derived. Add the position to contacts " +
          "(an empty list if it closes nothing).",
      )
    }
    const groups = groupCount(pairs)
    if (groups > 0) throws += 1
    poles = Math.max(poles, groups)
  }
  if (throws === 0) {
    throw new Error(
      `switch "${component.id}" closes no contact in any of its positions (${positions.join(", ")}), so ` +
        "its poles and throws cannot be derived for a parts line. Model the contacts the part has, or " +
        "add a parts-list rule for a switch bought only by part number in tools/bom/line-input.ts.",
    )
  }
  return { poles, throws }
}
