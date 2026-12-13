/**
 * Block ports that cross no block boundary, pruned (ruling R37e, CR-BENCH-G343 in docs/h7-seed-bench/decisions.md).
 *
 * CLAUDE.md, composition: a net that crosses a composition boundary must be a declared port; one that does not is not
 * one. When the owner's G343 took the board codec's path off this board, six block ports stopped crossing a boundary:
 * power's VIN_9V (the codec LDO is gone), seed's 3V3_D (the SAI isolator is gone; the Seed's pad and its test pad are
 * both the seed block's), and audio_in's CODEC_IN_x and audio_out's CODEC_OUT_x (each now reaches only its selector's
 * codec position and the bias resistor beside it). A port kept on such a net draws a hierarchical label on its page
 * and a sheet pin on the root with nothing on its other end. Five are pruned; VIN_9V is kept (board.ts KEPT_UNCROSSED_PORTS).
 *
 * WHY HERE AND NOT IN EACH BLOCK. A block cannot see the board's test pads (`./test-points.ts` adds them to the composed
 * board), and the seed block's 3V3_D reaches only the Seed's pad until its test pad joins it: dropped from the block's
 * ports, it would be a one-pin net the model refuses. So the rule is applied once, to the composed board with its test
 * pads, and derived rather than listed.
 *
 * THE RULE. A block port is pruned when every component on its parent net belongs to that one block and the parent net
 * is not a port of the board itself (a socket-only net such as USB_EN_N is a board port, so it crosses to the board's own
 * interface). The pruned net is renamed to what `include()` names a block's own net, `<prefix>_<port>`, so its page draws
 * it by its port name as a local net (tools/draught/drawing-pages.ts) and the root draws no sheet pin for it.
 *
 * 3V3_D IS A SEED CONTRACT NET AND IS PRUNED ALL THE SAME. The contract names Seed pin 38's net 3V3_D (rule 7,
 * `checkInterface`, circuits/h7-platform/interface-check.ts), so the rename to seed_3V3_D is a change of name the
 * contract check is told of (`withNetsRenamed` and the board's `prunedNetNames`), never a change of connectivity. Keeping
 * 3V3_D's port instead was tried and fails ERC on the root: its label there, on the sheet pin's stub, joins a net with
 * two pins and nothing else on the root, and kicad-cli 10.0.5 reports `label_dangling` ("Label not connected"), an ERC
 * error and so a ground to withhold the page (EVALUATING-DRAWINGS.md section 3). USB_EN_N's label on its stub is only
 * `isolated_pin_label`, a warning, because its net has one pin.
 *
 * A PORT NAMED IN `kept` IS NOT PRUNED, each for a reason its caller states (board.ts KEPT_UNCROSSED_PORTS). On this
 * board that is VIN_9V alone; see there.
 */
import type { Component, Connection, Network, Unit } from "../../lib/model/index.ts"

function blockOfComponent(network: Network): ReadonlyMap<string, string> {
  const owner = new Map<string, string>()
  for (const b of network.blocks) for (const id of b.componentIds) owner.set(id, b.prefix)
  return owner
}

/** Per net, the blocks whose components touch it. A component in no block refuses: the rule cannot be judged for it. */
function blocksOnNets(network: Network): ReadonlyMap<string, ReadonlySet<string>> {
  const owner = blockOfComponent(network)
  const on = new Map<string, Set<string>>()
  for (const c of network.components) {
    const block = owner.get(c.id)
    if (block === undefined) {
      throw new Error(`uncrossed-ports: component "${c.id}" belongs to no block, so whether a net it is on crosses a block boundary cannot be said; every part of the bench board is included through a block (board.ts)`)
    }
    for (const conn of [...Object.values(c.pins), ...c.units.flatMap((u) => Object.values(u.pins))]) {
      if (conn.kind !== "net") continue
      const set = on.get(conn.net) ?? new Set<string>()
      set.add(block)
      on.set(conn.net, set)
    }
  }
  return on
}

/** The parent nets to rename, each to the block-local name `include()` would have given it. */
export function uncrossedPorts(network: Network, kept: ReadonlySet<string>): ReadonlyMap<string, string> {
  const on = blocksOnNets(network)
  const boardPorts = new Set(Object.values(network.ports))
  const renames = new Map<string, string>()
  for (const b of network.blocks) {
    for (const [port, parent] of Object.entries(b.ports)) {
      const blocks = on.get(parent)
      if (blocks === undefined) {
        throw new Error(`uncrossed-ports: block "${b.prefix}" port "${port}" is bound to "${parent}", which no component pin sits on; a port must reach a pin`)
      }
      if (boardPorts.has(parent) || kept.has(parent) || blocks.size !== 1 || !blocks.has(b.prefix)) continue
      renames.set(parent, `${b.prefix}_${port}`)
    }
  }
  const existing = new Set(on.keys())
  for (const [from, to] of renames) {
    if (existing.has(to)) {
      throw new Error(`uncrossed-ports: pruning port net "${from}" would rename it "${to}", which is already a net of the board; two nets would merge. Rename the block's own net`)
    }
  }
  return renames
}

/** `network` with each net `renames` names renamed, everywhere a component pin is on it; nothing else changes. */
export function withNetsRenamed(network: Network, renames: ReadonlyMap<string, string>): Network {
  const rename = (conn: Connection): Connection => {
    if (conn.kind !== "net") return conn
    const to = renames.get(conn.net)
    return to === undefined ? conn : { kind: "net", net: to }
  }
  const renamePins = (pins: Readonly<Record<string, Connection>>): Record<string, Connection> =>
    Object.fromEntries(Object.entries(pins).map(([pin, conn]) => [pin, rename(conn)]))
  return {
    ...network,
    components: network.components.map((c): Component => ({
      ...c,
      pins: renamePins(c.pins),
      units: c.units.map((u): Unit => ({ ...u, pins: renamePins(u.pins) })),
    })),
  }
}

/** `network` with every uncrossed block port pruned and its net renamed; see the module comment. */
export function withUncrossedPortsPruned(network: Network, kept: ReadonlySet<string>): Network {
  const renames = uncrossedPorts(network, kept)
  if (renames.size === 0) return network
  const renamed = withNetsRenamed(network, renames)
  return {
    ...renamed,
    blocks: renamed.blocks.map((b) => ({
      ...b,
      ports: Object.fromEntries(Object.entries(b.ports).filter(([, parent]) => !renames.has(parent))),
    })),
  }
}
