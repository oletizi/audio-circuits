/**
 * The bench rig (plan Task 3): the board plus each off-board item's fitted part, each of its pins on the net of the junction
 * pad it is wired to. It is the circuit a person builds on the bench, and what `./equivalence.ts` compares to the fork point.
 *
 * A wired pin takes its junction pad's net on the board. A pin the wiring does not name is on no net (NC), whatever the
 * part was built with: an unwired contact is an open contact on the bench, and the equivalence check reports it against the
 * fork's net (Review Focus 2). A wiring that names a pad the junction lacks, or a pin the part lacks, refuses: that is a
 * malformed item, not a circuit difference.
 */
import { NC } from "../../lib/model/index.ts"
import type { Component, Connection, Network } from "../../lib/model/index.ts"
import { h7SeedBench } from "./board.ts"
import type { ControlFits } from "./manifest.ts"
import { OFF_BOARD, type OffBoardFit, type OffBoardItem } from "./off-board.ts"

function junctionPads(board: Network, id: string): Readonly<Record<string, Connection>> {
  const junction = board.components.find((c) => c.id === id)
  const unit = junction?.units.length === 1 ? junction.units[0] : undefined
  if (junction === undefined || junction.kind !== "connector" || unit === undefined) {
    throw new Error(`rig: off-board item names junction "${id}", which is not a single-unit connector on the board; fix the item's junction id (circuits/h7-seed-bench/off-board.ts)`)
  }
  return unit.pins
}

/** The fit an item takes: its `always`, or for a control position (junction `panel_jn_pos<n>`) the position's fit. */
function chosenFit(item: OffBoardItem, fits: ControlFits): OffBoardFit {
  const match = /^panel_jn_pos([1-6])$/.exec(item.junction)
  const key = match === null ? "always" : fits[Number(match[1]) - 1]
  const fit = key === undefined ? undefined : item.fits[key]
  if (fit === undefined) {
    throw new Error(`rig: off-board item at ${item.junction} has no fit "${key ?? "?"}" (it has ${Object.keys(item.fits).join(", ")}); a control position has pot and button, every other item always`)
  }
  return fit
}

function wired(fit: OffBoardFit, pads: Readonly<Record<string, Connection>>, junction: string): Component {
  const c = fit.component
  const pinNames = new Set([...Object.keys(c.pins), ...c.units.flatMap((u) => Object.keys(u.pins))])
  for (const pin of Object.keys(fit.wiring)) {
    if (!pinNames.has(pin)) throw new Error(`rig: ${c.id} has no pin "${pin}", which its wiring to ${junction} names`)
  }
  const padNet = (pin: string, pad: string): Connection => {
    const conn = pads[pad]
    if (conn === undefined) throw new Error(`rig: ${c.id}.${pin} is wired to pad "${pad}", which junction ${junction} does not have (it has ${Object.keys(pads).join(", ")})`)
    return conn
  }
  const rewire = (pins: Readonly<Record<string, Connection>>): Record<string, Connection> =>
    Object.fromEntries(Object.keys(pins).map((pin) => {
      const pad = fit.wiring[pin]
      return [pin, pad === undefined ? NC : padNet(pin, pad)]
    }))
  return { ...c, pins: rewire(c.pins), units: c.units.map((u) => ({ ...u, pins: rewire(u.pins) })) }
}

/** `board` plus each item's fitted part, wired to its junction's pads. Off-board parts belong to no block. */
export function assembleRig(board: Network, items: readonly OffBoardItem[], fits: ControlFits): Network {
  const ids = new Set(board.components.map((c) => c.id))
  const extra = items.map((item) => {
    const part = wired(chosenFit(item, fits), junctionPads(board, item.junction), item.junction)
    if (ids.has(part.id)) throw new Error(`rig: off-board part ${part.id} is also on the board; a part is on the board or wired to it, not both`)
    ids.add(part.id)
    return part
  })
  return { ...board, components: [...board.components, ...extra] }
}

/** The bench board's rig for one choice of control fits. */
export function benchRig(fits: ControlFits): Network {
  return assembleRig(h7SeedBench(), OFF_BOARD, fits)
}
