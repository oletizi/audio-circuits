/**
 * MEASURING AND WORDING THE SMALL THINGS THE BUILD GUIDE IS MADE OF.
 *
 * Everything here is pure and takes its answer from the board: a lead spacing
 * is the distance between two pads, a direction is a vector in the plot's
 * frame, a ground net is the net carrying the most pads. Nothing in this file
 * knows what a section of the document looks like, and nothing in
 * `./build-guide.ts` recomputes any of it.
 *
 * **THE FRAME IS THE PLOT'S FRAME: x right, y DOWN.** `bearing` is the only
 * place that turns coordinates into words, so "top-left" means the same thing
 * in the orientation table, the IC section and the mounting-hole table, and it
 * means what the printed plot shows.
 */
import { familyOf } from "./build-guide-parts.ts"
import type { GuideBoard, GuidePart } from "./build-guide-read.ts"
import { BuildGuideRefusal } from "./build-guide-read.ts"
import { placedCourtyards } from "./board-outline.ts"
import type { Pt } from "./pour-geometry.ts"

export const mm = (value: number): string => value.toFixed(2).replace(/\.?0+$/, "")

/**
 * The hole spacing a builder has to bend leads to: the distance between the two
 * pads of a two-pad part, and the CLOSEST pair for anything with more, which is
 * a multi-pin part's pitch. Null only when the part has one pad.
 */
export function leadSpanMm(part: GuidePart): number | null {
  if (part.pads.length < 2) return null
  let least = Number.POSITIVE_INFINITY
  for (let i = 0; i < part.pads.length; i++) {
    for (let j = i + 1; j < part.pads.length; j++) {
      const a = part.pads[i].centre
      const b = part.pads[j].centre
      least = Math.min(least, Math.hypot(a[0] - b[0], a[1] - b[1]))
    }
  }
  return least
}

/**
 * A net name as a builder should read it. KiCad writes `unconnected-(...)` for a
 * symbol pin with nothing on it, which is the exporter saying "no connection" -
 * printing that string in a pinout reads as a net somebody forgot to name.
 */
export function netLabel(net: string | null): string {
  if (net === null) return "not connected"
  return net.startsWith("unconnected-") ? "not connected" : net
}

export function centroid(part: GuidePart): Pt {
  const n = part.pads.length
  return [
    part.pads.reduce((s, p) => s + p.centre[0], 0) / n,
    part.pads.reduce((s, p) => s + p.centre[1], 0) / n,
  ]
}

/**
 * Where `to` lies from `from`, in the plot's frame: x right, y DOWN. An axis
 * contributes only when it carries at least `floor` mm, so a pad 0.01 mm off
 * centre does not produce a confident "left".
 */
export function bearing(from: Pt, to: Pt, floor = 0.5): string {
  const words: string[] = []
  if (to[1] - from[1] < -floor) words.push("top")
  if (to[1] - from[1] > floor) words.push("bottom")
  if (to[0] - from[0] < -floor) words.push("left")
  if (to[0] - from[0] > floor) words.push("right")
  return words.length === 0 ? "centre" : words.join("-")
}

/** The net every part's semantic role is looked up through. */
export function roleOf(ref: string, designators: Readonly<Record<string, string>>): string {
  const id = Object.entries(designators).find(([, d]) => d === ref)?.[0]
  return id === undefined ? "" : id.replace(/_/g, " ")
}

/** The net carrying the most pads. On a board with a ground pour that is ground, and it is measured. */
export function busiestNet(board: GuideBoard): string {
  const counts = new Map<string, number>()
  for (const part of board.parts) {
    for (const pad of part.pads) {
      if (pad.net === null) continue
      counts.set(pad.net, (counts.get(pad.net) ?? 0) + 1)
    }
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  if (ranked.length === 0) throw new BuildGuideRefusal("the board carries no pad on any net.")
  return ranked[0][0]
}

/**
 * Whether two nets are joined through the board's RESISTORS alone - the state
 * an ohmmeter sees across a board whose IC is still out of its socket.
 * Capacitors are not edges: they block DC.
 */
export function joinedByResistors(board: GuideBoard, a: string, b: string, where: string): boolean {
  const parent = new Map<string, string>()
  const find = (x: string): string => {
    const p = parent.get(x)
    if (p === undefined || p === x) return x
    const root = find(p)
    parent.set(x, root)
    return root
  }
  const union = (x: string, y: string): void => {
    parent.set(find(x), find(y))
  }
  for (const part of board.parts) {
    if (familyOf(part, where).what !== "axial resistor") continue
    const nets = part.pads.map((p) => p.net).filter((n): n is string => n !== null)
    if (nets.length !== 2) continue
    if (!parent.has(nets[0])) parent.set(nets[0], nets[0])
    if (!parent.has(nets[1])) parent.set(nets[1], nets[1])
    union(nets[0], nets[1])
  }
  if (!parent.has(a) || !parent.has(b)) return false
  return find(a) === find(b)
}

/** Part pairs whose courtyards overlap - bodies to watch as you fit them, not a rule. */
export function touchingPairs(boardText: string, where: string): readonly string[] {
  const boxes = placedCourtyards(boardText, where)
  const out: string[] = []
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].box
      const b = boxes[j].box
      if (a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0) continue
      out.push([boxes[i].ref, boxes[j].ref].sort().join(" and "))
    }
  }
  return [...new Set(out)].sort()
}

export function row(cells: readonly string[]): string {
  return `| ${cells.join(" | ")} |`
}

export function table(headers: readonly string[], rows: readonly (readonly string[])[]): string {
  return [row(headers), row(headers.map(() => "---")), ...rows.map(row)].join("\n")
}

