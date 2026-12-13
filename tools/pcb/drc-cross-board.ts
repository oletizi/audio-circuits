/**
 * WHICH UNCONNECTED ITEMS ON A SNAP-OFF PANEL ARE THE EXPECTED ONES (`./drc-policy.ts`'s `crossBoard`).
 *
 * A panel's boards are joined by tabs of bare FR4, so DRC has no copper path between them: a net that reaches two
 * boards through a lead soldered at assembly is, to DRC, an unconnected item between them. That and only that is
 * expected. An unconnected item is expected when:
 * - its net is one of the named nets (read from the item's own description, `... [<net>] of <ref>`), and
 * - its two ends lie on two DIFFERENT boards of the panel (point in each board's outline), and
 * - that net has not already used up its crossings: at most one fewer than the panel's boards.
 * WHICH two boards is not restricted: a GND gap between two hung boards (fsw1 to fsw2) is expected too. Neither hung
 * board is wired to the other, but KiCad's ratsnest is a spanning tree over the whole net and may join any two islands
 * of it, so a fsw1-fsw2 edge is a legitimate report of the same lead-joined net; the per-net count bounds it. The
 * h7 board test asserts which two boards each expected gap joins on the committed board.
 * Anything else - another net, a named net's gap within one board, an end on no board (a part still parked), an item
 * KiCad gave no positions - is unexpected, and a routed board fails on it.
 */
import type { CrossBoardSpec, GeometryPoint } from "./board-geometry.ts"
import type { ReportItem } from "./drc-report.ts"

export interface CrossBoardClassification {
  /** Each expected gap as "<net>: <board> to <board> (<reason>)", in report order. */
  readonly expected: readonly string[]
  /** How many unconnected items were not expected. */
  readonly unexpected: number
  /** One failure line per named net that crossed more often than the panel allows. */
  readonly overCrossed: readonly string[]
}

/** Ray casting; a point on an edge counts as inside either way, which a pad centre never is. */
function inside(p: GeometryPoint, ring: readonly GeometryPoint[]): boolean {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i]
    const b = ring[j]
    if (a === undefined || b === undefined) continue
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

/** The net in a KiCad item description, `PTH pad 1 [/GND] of J12`: the text between " [" and the last "] of ". */
export function netOfItem(description: string): string | undefined {
  const open = description.indexOf(" [")
  const close = description.lastIndexOf("] of ")
  return open === -1 || close <= open ? undefined : description.slice(open + 2, close)
}

export function classifyCrossBoard(items: readonly ReportItem[], spec: CrossBoardSpec): CrossBoardClassification {
  const reasons = new Map(spec.nets.map((n) => [n.net, n.reason]))
  const limit = spec.boards.length - 1
  const used = new Map<string, number>()
  const expected: string[] = []
  const over = new Set<string>()
  let unexpected = 0
  for (const item of items) {
    const ends = item.items ?? []
    const nets = ends.map((e) => netOfItem(e.description))
    const net = nets[0]
    const boards = ends.map((e) => {
      const pos = e.pos
      return pos === undefined ? undefined : spec.boards.find((b) => inside(pos, b.outline))?.name
    })
    const [from, to] = boards
    const crosses = ends.length === 2 && net !== undefined && nets[1] === net && reasons.has(net) &&
      from !== undefined && to !== undefined && from !== to
    if (!crosses) {
      unexpected += 1
      continue
    }
    const count = (used.get(net) ?? 0) + 1
    used.set(net, count)
    if (count > limit) {
      over.add(net)
      continue
    }
    expected.push(`${net}: ${from} to ${to} (${reasons.get(net)})`)
  }
  const overCrossed = [...over].map((net) =>
    `${net} crosses between boards ${used.get(net)} time(s), more than the ${limit} a ${spec.boards.length}-board panel allows: some board's copper on it is split`)
  return { expected, unexpected, overCrossed }
}
