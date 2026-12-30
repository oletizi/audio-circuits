/**
 * The h7 Seed stack's boards as they are drawn (plan 2 Task 2; decisions 1, 3, 4 and 9): one network per board, each a C3
 * project of block pages, built from plan 1's `boardNetwork(fits, board)` with its components and connections unchanged
 * (integration/circuits/h7-seed-stack-drawing-circuit.test.ts holds that for every fit).
 *
 * - THE UNION OVER THE FITS. Each board's network is the union of `boardNetwork(fits, board)` over every entry of
 *   `CONTROL_FIT_COMBINATIONS`, each component id taken once; a component whose definition differs between fits refuses
 *   (none does). Only controls changes with the fits, so its network holds both fits of each control position, drawn as the
 *   pedal and the box version draw them (decision 3, CR-PEDAL-POPULATION). Every other board is the same in every fit, and
 *   the union is that network.
 * - BLOCKS. Every component is in a block, because a C3 root holds only sheets (tools/draught/drawing-pages.ts). The
 *   header's two parts are block `bus`, a page of its own on every board (decision 1). On controls, block `panel` holds the
 *   panel block's parts and the control positions' and footswitches' parts, and block `connectors` the nine jacks and
 *   sockets the stack moved there from power, bypass and io (decision 4). Every other part keeps the block plan 1 gives it.
 * - PORTS. A block's ports are the nets it shares with another block on the board or with the board's ports (every bus
 *   net, and a net with one pin on the whole board, which the model refuses unless it is a port), plus the ports plan 1's
 *   record of the same block already has that reach one of its pins, each named by its full net name and bound to itself
 *   (decision 9). The last keeps a port the bench keeps for its own reason: power's VIN_9V crosses no block boundary and
 *   is a port so its PWR_FLAG sits on the root (`KEPT_UNCROSSED_PORTS`, circuits/h7-seed-bench/board.ts); without it the
 *   net would be drawn private under a name that is not prefixed `power_`, which the page tools refuse. The board's ports are those, cut to the nets that are a bus net or still
 *   have one pin in the union: on controls, a button's node has one pin under a pot fit and two in the union, so it is
 *   a plain net there.
 */
import { validateNetwork } from "../../../lib/model/index.ts"
import type { Component, Network } from "../../../lib/model/index.ts"
import type { BlockRecord } from "../../../lib/model/types.ts"
import { drawingPagesFromNetwork, type DrawingPage } from "../../../tools/draught/drawing-pages.ts"
import { PAGE_GROUPS as BENCH_PAGE_GROUPS } from "../../h7-seed-bench/board.ts"
import { CONTROL_FIT_COMBINATIONS } from "../../h7-seed-bench/manifest.ts"
import { boardNetwork, headerIds } from "../boards.ts"
import { BUS_PINS } from "../bus.ts"
import type { StackBoard } from "../ownership.ts"
import { STACK_DESIGNATORS } from "./designators.ts"
import { STACK_PIN_NUMBERS } from "./pin-numbers.ts"

export const BUS_BLOCK = "bus"
export const CONNECTORS_BLOCK = "connectors"
const PANEL_BLOCK = "panel"

/** One caption per block: the bench's where the block is the bench's, and the stack's two own blocks. */
export const STACK_PAGE_GROUPS: Readonly<Record<string, string>> = {
  ...BENCH_PAGE_GROUPS,
  // The bench's bypass caption is "Jacks and bypass relays" because its bypass block holds the four audio junctions
  // J23-J26; on the stack those jacks are on the controls board (decision 4), so a caption naming them would misstate
  // the page (plan 2 controller ruling, Task 6 follow-up).
  bypass: "Bypass relays",
  [BUS_BLOCK]: "Stack bus header",
  [CONNECTORS_BLOCK]: "Panel jacks and sockets",
}

const BUS_NETS: ReadonlySet<string> = new Set(BUS_PINS.flatMap((p) => (p.net === null ? [] : [p.net])))

function netsOf(c: Component): string[] {
  return [...Object.values(c.pins), ...c.units.flatMap((u) => Object.values(u.pins))].flatMap((k) => (k.kind === "net" ? [k.net] : []))
}

interface Union {
  readonly components: readonly Component[]
  /** Component id to the block plan 1 gives it on this board; the header and controls' loose parts have none. */
  readonly planBlock: ReadonlyMap<string, string>
  readonly ports: ReadonlySet<string>
  /** Block prefix to the nets plan 1's block record binds its ports to. */
  readonly planPorts: ReadonlyMap<string, ReadonlySet<string>>
}

/** The union of `boardNetwork(fits, board)` over every fit. */
function unionOverFits(board: StackBoard): Union {
  const components = new Map<string, { readonly c: Component; readonly json: string }>()
  const planBlock = new Map<string, string>()
  const ports = new Set<string>()
  const planPorts = new Map<string, Set<string>>()
  for (const fits of CONTROL_FIT_COMBINATIONS) {
    const n = boardNetwork(fits, board)
    for (const c of n.components) {
      const json = JSON.stringify(c)
      const seen = components.get(c.id)
      if (seen !== undefined && seen.json !== json) {
        throw new Error(
          `drawing/networks.ts: component "${c.id}" on ${board} differs between control fits, so one drawing cannot show it. ` +
            "A part drawn once must be one part in every fit; not resolved by taking one fit's, because the page would then be wrong for the others",
        )
      }
      components.set(c.id, { c, json })
    }
    for (const k of n.blocks) {
      for (const id of k.componentIds) {
        const held = planBlock.get(id)
        if (held !== undefined && held !== k.prefix) throw new Error(`drawing/networks.ts: "${id}" is in block ${held} in one fit and ${k.prefix} in another`)
        planBlock.set(id, k.prefix)
      }
      for (const [name, parent] of Object.entries(k.ports)) {
        if (name !== parent) {
          throw new Error(`drawing/networks.ts: block ${k.prefix}'s port "${name}" is bound to "${parent}"; decision 9 names a port by its full net name, so a port renamed by its binding is not drawn here`)
        }
        planPorts.set(k.prefix, (planPorts.get(k.prefix) ?? new Set<string>()).add(parent))
      }
    }
    for (const p of Object.keys(n.ports)) ports.add(p)
  }
  return { components: [...components.values()].map((e) => e.c), planBlock, ports, planPorts }
}

/** The drawn block of `c` on `board` (see the module comment). */
function drawnBlock(board: StackBoard, c: Component, planBlock: ReadonlyMap<string, string>): string {
  if (headerIds(board).includes(c.id)) return BUS_BLOCK
  if (board === "controls") return c.id.startsWith(`${PANEL_BLOCK}_`) ? PANEL_BLOCK : CONNECTORS_BLOCK
  const block = planBlock.get(c.id)
  if (block === undefined) {
    throw new Error(`drawing/networks.ts: "${c.id}" on ${board} is in no block of plan 1's board network, and only controls' loose parts are placed here; give it a block in boardNetwork`)
  }
  return block
}

function buildDrawn(board: StackBoard): Network {
  const union = unionOverFits(board)
  const pinCount = new Map<string, number>()
  for (const c of union.components) for (const n of netsOf(c)) pinCount.set(n, (pinCount.get(n) ?? 0) + 1)
  const boardPorts = new Set([...union.ports].filter((n) => BUS_NETS.has(n) || pinCount.get(n) === 1))

  const members = new Map<string, Component[]>()
  for (const c of union.components) {
    const block = drawnBlock(board, c, union.planBlock)
    members.set(block, [...(members.get(block) ?? []), c])
  }
  const order = [...members.keys()].filter((b) => b !== BUS_BLOCK)
  const netsByBlock = new Map([...members].map(([b, cs]) => [b, new Set(cs.flatMap(netsOf))]))
  const blocks: BlockRecord[] = [...order, BUS_BLOCK].map((prefix) => {
    const own = netsByBlock.get(prefix) ?? new Set<string>()
    const kept = union.planPorts.get(prefix) ?? new Set<string>()
    const shared = [...own].filter((n) => kept.has(n) || boardPorts.has(n) || [...netsByBlock].some(([other, nets]) => other !== prefix && nets.has(n)))
    return {
      prefix,
      componentIds: (members.get(prefix) ?? []).map((c) => c.id),
      ports: Object.fromEntries(shared.sort().map((n) => [n, n])),
    }
  })
  const built: Network = {
    components: union.components,
    ports: Object.fromEntries([...boardPorts].sort().map((n) => [n, n])),
    blocks,
  }
  validateNetwork(built)
  return built
}

const DRAWN = new Map<StackBoard, Network>()

/** `board` as drawn: the union over the fits, every part in a block, the header in `bus` (see the module comment). */
export function drawnBoardNetwork(board: StackBoard): Network {
  const held = DRAWN.get(board)
  if (held !== undefined) return held
  const built = buildDrawn(board)
  DRAWN.set(board, built)
  return built
}

/** The captions of `network`'s blocks, from `STACK_PAGE_GROUPS`; refuses a block with none. */
export function stackPageGroups(network: Network): Readonly<Record<string, string>> {
  return Object.fromEntries(network.blocks.map((k) => {
    const caption = STACK_PAGE_GROUPS[k.prefix]
    if (caption === undefined) throw new Error(`drawing/networks.ts: block "${k.prefix}" has no caption in STACK_PAGE_GROUPS; add one there`)
    return [k.prefix, caption]
  }))
}

/** `board`'s pages, one per block (design change C3). */
export function drawnPages(board: StackBoard): readonly DrawingPage[] {
  const n = drawnBoardNetwork(board)
  return drawingPagesFromNetwork(n, STACK_DESIGNATORS, STACK_PIN_NUMBERS, stackPageGroups(n))
}
