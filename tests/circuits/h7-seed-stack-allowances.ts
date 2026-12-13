/**
 * THE CONDITION ON CR-STACK-ROOT-BUS-PASS-THROUGH-ERC, MADE MECHANICAL (h7 Seed stack plan 2, Task 4 review minor 1).
 *
 * The ruling (`docs/h7-seed-stack/decisions.md`) admits a root `label_dangling` error only on a PASS-THROUGH BUS NET of
 * the board: a bus net (`BUS_PINS`) bound to the port of the `bus` block alone on that board, with two or more header
 * pins on the bus page. The controller adopted it on the condition that each allowance names its net and board, never a
 * class. `draughting/pages/erc-allowances.ts`'s model check holds a root label allowance only to "a board port bound to
 * exactly one block", which a net bound to the board's own block alone would also pass. So this derives the set from the
 * board's drawing network and holds the board's allowances under the ruling to it exactly, both ways: an allowance on a
 * net outside the set is refused, and a net in the set with no allowance is named.
 */
import { BUS_PINS } from "../../circuits/h7-seed-stack/bus.ts"
import { BUS_BLOCK } from "../../circuits/h7-seed-stack/drawing/networks.ts"
import type { Network } from "../../lib/model/index.ts"

export const PASS_THROUGH_RULING = "CR-STACK-ROOT-BUS-PASS-THROUGH-ERC"

/** One root label allowance, as the board's table declares it. */
export interface DeclaredRootLabel {
  readonly ruling: string
  readonly sheet: string
  readonly type: string
  readonly label: string
  readonly net: string
}

const BUS_NETS: ReadonlySet<string> = new Set(BUS_PINS.flatMap((p) => (p.net === null ? [] : [p.net])))

/** Every component pin on `net` in the network, as `<component>.<pin>`. */
function pinsOn(network: Network, net: string): string[] {
  const out: string[] = []
  for (const c of network.components) {
    for (const [pin, conn] of Object.entries(c.pins)) if (conn.kind === "net" && conn.net === net) out.push(`${c.id}.${pin}`)
    for (const u of c.units) for (const [pin, conn] of Object.entries(u.pins)) if (conn.kind === "net" && conn.net === net) out.push(`${c.id}.${u.name}.${pin}`)
  }
  return out
}

/** The board's pass-through bus nets: bus nets bound to the bus block's port alone, with two or more pins, all of them header pins. */
export function passThroughBusNets(network: Network): string[] {
  const bus = network.blocks.find((b) => b.prefix === BUS_BLOCK)
  if (bus === undefined) throw new Error(`the network has no "${BUS_BLOCK}" block; every stack board draws its header there`)
  const header = new Set(bus.componentIds)
  return [...BUS_NETS].filter((net) => {
    const blocks = network.blocks.filter((b) => Object.values(b.ports).includes(net))
    if (blocks.length !== 1 || blocks[0]?.prefix !== BUS_BLOCK) return false
    const pins = pinsOn(network, net)
    return pins.length >= 2 && pins.every((p) => header.has(p.split(".")[0] ?? ""))
  }).sort()
}

/** The board's allowances under the ruling, read from its committed table, each checked for shape. Throws naming a bad entry. */
export async function declaredPassThroughLabels(tableFile: string): Promise<DeclaredRootLabel[]> {
  const module: unknown = await import(tableFile)
  if (typeof module !== "object" || module === null || !("ERC_ALLOWANCES" in module) || !Array.isArray(module.ERC_ALLOWANCES)) {
    throw new Error(`${tableFile} exports no ERC_ALLOWANCES array`)
  }
  const out: DeclaredRootLabel[] = []
  for (const entry of module.ERC_ALLOWANCES) {
    if (typeof entry !== "object" || entry === null || !("ruling" in entry) || entry.ruling !== PASS_THROUGH_RULING) continue
    const field = (name: string): string => {
      const value: unknown = name in entry ? Reflect.get(entry, name) : undefined
      if (typeof value !== "string") throw new Error(`${tableFile}: an allowance under ${PASS_THROUGH_RULING} has no string "${name}"`)
      return value
    }
    out.push({ ruling: PASS_THROUGH_RULING, sheet: field("sheet"), type: field("type"), label: field("label"), net: field("net") })
  }
  return out
}

/** Every way the declared allowances and the derived set disagree; empty when they are the same nets, each declared once on the root. */
export function passThroughProblems(network: Network, declared: readonly DeclaredRootLabel[]): string[] {
  const wanted = new Set(passThroughBusNets(network))
  const problems: string[] = []
  const seen = new Set<string>()
  for (const a of declared) {
    if (!wanted.has(a.net)) problems.push(`allowance on ${a.net}: not a pass-through bus net of this board`)
    if (a.sheet !== "/" || a.type !== "label_dangling" || a.label !== a.net) problems.push(`allowance on ${a.net}: not a root label_dangling on its own label`)
    if (seen.has(a.net)) problems.push(`allowance on ${a.net}: declared twice`)
    seen.add(a.net)
  }
  for (const net of wanted) if (!seen.has(net)) problems.push(`pass-through bus net ${net}: no allowance`)
  return problems
}
