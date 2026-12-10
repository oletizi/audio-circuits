/**
 * EVERY BOARD PAD AGAINST THE SCHEMATIC'S EXPORTED NETLIST, BY NET NAME, WITH NO CAP.
 *
 * KiCad's schematic parity reports at most 199 items of each type (`drc_engine.cpp` ERROR_LIMIT), and on 10.0.5 it
 * reports a false `net_conflict` for every pad on an auto-named net (upstream issue 26065), so on a board of any size
 * its net check fills its cap with false findings and a real one past the cap is never reported. This comparison
 * does the net half of parity directly: every `ref.pin` the netlist names must be carried, under that net's name, by
 * every board pad of that number; and every netted pad of a footprint the netlist holds must be one the netlist names.
 * Footprints the netlist does not hold (board-only hardware) are not compared; parity's missing/extra check and the
 * model check cover parts.
 *
 * NAMES are compared as written: the board file and the exported netlist both spell a "/" inside an auto-generated
 * net name as KiCad's `{slash}` escape (measured: `Net-(U8-MC{slash}SCL{slash}FMT)` in both), so no unescaping is done.
 */
import type { ImportedNetlist } from "../../lib/kicad/netlist.ts"
import type { BoardFootprint } from "./board-model-check.ts"

export interface NetlistMismatch {
  readonly ref: string
  readonly pad: string
  /** The net the board pad carries ("" for none, "<no pad>" when the footprint has no pad of that number). */
  readonly board: string
  /** The net the netlist gives that pin ("" when the netlist names none). */
  readonly netlist: string
}

export interface NetlistComparison {
  /** `ref.pin` members the netlist names. */
  readonly pins: number
  /** Distinct `ref.pad` keys on the board with a net, among footprints the netlist holds. */
  readonly padKeys: number
  readonly mismatches: readonly NetlistMismatch[]
}

export function compareBoardToNetlist(footprints: readonly BoardFootprint[], netlist: ImportedNetlist): NetlistComparison {
  const want = new Map<string, string>()
  for (const [net, members] of Object.entries(netlist.nets)) for (const m of members) want.set(m, net)
  const held = new Set(netlist.components.map((c) => c.designator))
  const byRef = new Map(footprints.filter((f) => held.has(f.ref)).map((f) => [f.ref, f]))
  const mismatches: NetlistMismatch[] = []
  for (const [key, net] of want) {
    const dot = key.indexOf(".")
    const ref = key.slice(0, dot)
    const pad = key.slice(dot + 1)
    const pads = byRef.get(ref)?.pads.filter((p) => p.number === pad) ?? []
    if (pads.length === 0) mismatches.push({ ref, pad, board: "<no pad>", netlist: net })
    for (const p of pads) if (p.net !== net) mismatches.push({ ref, pad, board: p.net, netlist: net })
  }
  const padKeys = new Set<string>()
  for (const f of byRef.values()) {
    for (const p of f.pads) {
      if (p.net === "") continue
      const key = `${f.ref}.${p.number}`
      padKeys.add(key)
      if (!want.has(key)) mismatches.push({ ref: f.ref, pad: p.number, board: p.net, netlist: "" })
    }
  }
  return { pins: want.size, padKeys: padKeys.size, mismatches }
}
