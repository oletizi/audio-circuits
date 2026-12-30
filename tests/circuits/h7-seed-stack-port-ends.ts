/**
 * WHERE A STACK BLOCK PAGE'S MOVED-PART NETS END (h7 Seed stack plan 2, Tasks 6 and 7). On the bypass and io boards a
 * part the bench drew on the page (a junction or a connector) is on the controls board instead (plan 2 decision 4), so
 * each net that reached it is a port of the block and ends in its hierarchical label. These helpers read a committed
 * block page and say whether a port's one label stands where the page's `layout.py` puts it - a fixed run from the pin
 * (or wire tap) it is drawn from, along that point's row - with one wire between. Written for the bypass board's test
 * (Task 6) and moved here when the io board's (Task 7) needed the same check.
 */
import fs from "node:fs"
import path from "node:path"
import { children, parseSexpr, type SNode } from "../../lib/kicad/sexpr.ts"

const MIL = 0.0254

/** The placed symbols' references on a sheet. Throws on a symbol with none, rather than reading it as an empty reference. */
export function references(sheet: string): string[] {
  return children(parseSexpr(fs.readFileSync(sheet, "utf8")), "symbol").map((s) => {
    const value = s.nodes.find((n) => n.name === "property" && n.atoms[0] === "Reference")?.atoms[1]
    if (value === undefined) throw new Error(`${sheet}: a placed symbol has no Reference property`)
    return value
  })
}

/** A node's `(at x y ...)` as [x, y] in mm. */
export function at(node: SNode): [number, number] {
  const a = node.nodes.find((n) => n.name === "at")
  if (a === undefined) throw new Error(`a ${node.name} has no (at ...)`)
  return [Number(a.atoms[0]), Number(a.atoms[1])]
}

/** mils to mm, to the sheet's two decimals. */
export function mm(mil: number): number {
  return Math.round(mil * MIL * 100) / 100
}

/** A pin's point in mils, from a block's committed `repair/<block>/pins.json` (`pins.py`'s reading after op-list 01). */
export function pinPoint(boardDir: string, block: string, ref: string, pin: string): [number, number] {
  const file = path.join(boardDir, "repair", block, "pins.json")
  const pins: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  const byRef: unknown = typeof pins === "object" && pins !== null && ref in pins ? Reflect.get(pins, ref) : undefined
  const point: unknown = typeof byRef === "object" && byRef !== null && pin in byRef ? Reflect.get(byRef, pin) : undefined
  if (!Array.isArray(point) || point.length !== 2 || typeof point[0] !== "number" || typeof point[1] !== "number") {
    throw new Error(`${file} holds no [x, y] for ${ref}.${pin}`)
  }
  return [point[0], point[1]]
}

/** The sheet's wires, each as its two end points in mm, sorted so a wire reads the same either way. */
export function wires(text: string): string[] {
  return children(parseSexpr(text), "wire").map((w) => {
    const pts = w.nodes.find((n) => n.name === "pts")
    if (pts === undefined) throw new Error("a wire has no (pts ...)")
    const ends = children(pts, "xy").map((xy) => `${Number(xy.atoms[0])},${Number(xy.atoms[1])}`)
    if (ends.length !== 2) throw new Error(`a wire has ${ends.length} points, expected two`)
    return ends.sort().join(" ")
  })
}

export interface PortEnd {
  readonly net: string
  /** The pin the label's row is measured from. */
  readonly ref: string
  readonly pin: string
  /** The label's offset from the pin along its row, in mils: negative west, positive east. */
  readonly dx: number
  /** Where the label's one wire starts, as an offset from the pin along its row in mils: 0 (the pin itself) unless the
   * net is drawn from a tap on a wire (the io page's MIDI OUT ring, from the ladder's ring vertical). */
  readonly wireFrom: number
}

/** Where `end.net`'s one hierarchical label stands on `text`, or why it does not stand at its place with a wire to it. */
export function portEndProblem(text: string, boardDir: string, block: string, end: PortEnd): string | null {
  const labels = children(parseSexpr(text), "hierarchical_label").filter((n) => n.atoms[0] === end.net)
  if (labels.length !== 1) return `${end.net}: ${labels.length} hierarchical labels, expected one`
  const [label] = labels
  if (label === undefined) return `${end.net}: no hierarchical label`
  const [px, py] = pinPoint(boardDir, block, end.ref, end.pin)
  const from = [mm(px + end.wireFrom), mm(py)]
  const want = [mm(px + end.dx), mm(py)]
  const got = at(label)
  if (got[0] !== want[0] || got[1] !== want[1]) return `${end.net}: label at ${got.join(",")}, expected ${want.join(",")}`
  const wire = [`${from[0]},${from[1]}`, `${want[0]},${want[1]}`].sort().join(" ")
  if (!wires(text).includes(wire)) return `${end.net}: no wire from ${from.join(",")} (${end.ref}.${end.pin}'s row) to the label`
  return null
}
