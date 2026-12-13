/**
 * Composition. One primitive, deliberately.
 *
 * THERE ARE NO IMPLICIT OR GLOBAL NETS. Ground, supply rails and bias
 * references are not special: every net crossing a composition boundary must be
 * a declared port and must be explicitly bound. The property this buys is that
 * `mid_GND` can never silently appear because someone assumed ground was
 * ambient - a rail that should be shared and is not becomes a construction
 * error instead of a subtle simulation result.
 *
 * A COMPONENT IS ATOMIC HERE. `includeNetwork` maps over whole components, so a
 * multi-section package cannot be split across two included networks: its units
 * travel together or not at all. That is structural rather than incidental, and
 * it constrains how a circuit may be decomposed. When one package's sections
 * serve different functional blocks - a dual op-amp with one section in the
 * sidechain and the other buffering the bias reference, say - the package
 * allocation decides the file layout rather than the other way round. The whole
 * component is declared in one block, and the other block reaches what it needs
 * through a declared port, like any other boundary net.
 * `circuits/optical-compressor/` is the worked example; CLAUDE.md's Composition
 * section states the rule.
 */
import type { Component, Connection, Network, Unit } from "./types.ts"

export type PortMap = Readonly<Record<string, string>>

/**
 * THE ONE NAMING RULE OF COMPOSITION: a component id or private net `local` inside a block included as
 * `prefix` is named `<prefix>_<local>` in the parent. `includeNetwork` names everything through this, so
 * a caller that needs a block's name in the composed network calls it rather than retyping the rule.
 * Refuses an empty prefix or local name: either would make a name that no included block produces.
 */
export function prefixedName(prefix: string, local: string): string {
  if (prefix.length === 0) throw new Error(`prefixedName: empty prefix for "${local}"; include() refuses an empty prefix, so no block is named this way`)
  if (local.length === 0) throw new Error(`prefixedName: empty local name in block "${prefix}"; no component id or net is empty`)
  return `${prefix}_${local}`
}

/** Whether `name` is one `prefixedName(prefix, ...)` makes: it starts with the prefix and its separator. */
export function isPrefixedBy(prefix: string, name: string): boolean {
  if (prefix.length === 0) throw new Error(`isPrefixedBy: empty prefix for "${name}"; include() refuses an empty prefix, so no block is named this way`)
  return name.startsWith(`${prefix}_`) && name.length > prefix.length + 1
}

/** The local name `prefixedName(prefix, local)` was made from; refuses a name that is not in the block. */
export function localName(prefix: string, name: string): string {
  if (!isPrefixedBy(prefix, name)) throw new Error(`localName: "${name}" is not a name in block "${prefix}" (it does not start with "${prefix}_")`)
  return name.slice(prefix.length + 1)
}

/** The prefix of the block holding the component, or null for a top-level part. */
export function blockOf(network: Network, componentId: string): string | null {
  for (const block of network.blocks) {
    if (block.componentIds.includes(componentId)) return block.prefix
  }
  return null
}

function rename(
  c: Connection,
  prefix: string,
  bound: Readonly<Record<string, string>>,
): Connection {
  if (c.kind === "nc") return c
  const parent = bound[c.net]
  return { kind: "net", net: parent ?? prefixedName(prefix, c.net) }
}

export function includeNetwork(
  prefix: string,
  network: Network,
  portMap: PortMap,
): readonly Component[] {
  if (prefix.length === 0) throw new Error("include prefix must not be empty")

  if (network.blocks.length > 0) {
    throw new Error(
      `cannot include "${prefix}": the included network itself includes blocks ` +
        `(${network.blocks.map((b) => b.prefix).join(", ")}). Nested composition is ` +
        `not yet drawn (C3 draws one level), and flattening would lose the inner ` +
        `boundary, so it is refused rather than flattened. Include the inner ` +
        `blocks directly in the parent instead.`,
    )
  }

  for (const portName of Object.keys(portMap)) {
    if (!Object.prototype.hasOwnProperty.call(network.ports, portName)) {
      throw new Error(
        `"${portName}" is not a declared port of the included network. ` +
          `Declared: ${Object.keys(network.ports).join(", ") || "(none)"}`,
      )
    }
  }
  for (const portName of Object.keys(network.ports)) {
    if (!Object.prototype.hasOwnProperty.call(portMap, portName)) {
      throw new Error(
        `port "${portName}" of the included network is not bound. There are no ` +
          `implicit global nets: bind every declared port explicitly.`,
      )
    }
  }

  // Internal net name -> parent net name, for the nets the ports name.
  const bound: Record<string, string> = {}
  for (const [portName, parentNet] of Object.entries(portMap)) {
    const internal = network.ports[portName]
    if (internal === undefined) {
      throw new Error(`port "${portName}" has no net`)
    }
    bound[internal] = parentNet
  }

  return network.components.map((component): Component => {
    const units: readonly Unit[] = component.units.map((unit) => ({
      ...unit,
      pins: Object.fromEntries(
        Object.entries(unit.pins).map(([pin, c]) => [pin, rename(c, prefix, bound)]),
      ),
    }))
    return {
      ...component,
      id: prefixedName(prefix, component.id),
      pins: Object.fromEntries(
        Object.entries(component.pins).map(([pin, c]) => [pin, rename(c, prefix, bound)]),
      ),
      units,
    }
  })
}
