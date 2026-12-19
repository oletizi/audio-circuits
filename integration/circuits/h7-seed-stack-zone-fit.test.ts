/**
 * EVERY ZONE OF EVERY STACK MODULE BOARD CAN HOLD ITS PARTS (plan 4 Task 5, criteria review round 4, finding 1). Area
 * alone misled: round 3's audio-out strip had room by area and none for its 8.5 mm radial caps, because under the bus
 * header a courtyard starts at the header's courtyard plus the part gap (G315's 2.0 then). So each zone is checked by SHAPE, two ways:
 *
 * 1. Each part's narrow courtyard dimension against the zone's usable height (and its long one against the usable width):
 *    the zone less, where it lies beside the header, the header's courtyard plus the part gap.
 * 2. A constructive packing, the sufficient condition: the zone's parts are set one by one (largest first, both quarter
 *    turns, bottom-left first fit on a 0.25 grid) with every courtyard at least the part gap (placement-rules.json
 *    separation.part_to_part.min_gap_mm) from every other, from the locked parts' courtyards (the header, the Seed's
 *    sockets) and from each standoff hole's courtyard circle, and inside the board's edge clearance (the fab floor's
 *    board_edge). A zone edge shared with another zone is drawn in by half the part gap, so two zones packed this way
 *    are legal side by side. THE ZONE TOLERANCE (0.5) IS NOT USED, so this is stricter than the grader: a zone that
 *    packs here holds its parts with room the grader would also accept.
 * Courtyards are boxes (a circle by its square), as tools/pcb/board-outline.ts placedCourtyards reads them.
 *
 * It does not place a board: it keeps no decoupling distance and no net in mind, and the engine's placement is still to
 * be run. It shows that no zone is too small or the wrong shape for what it holds. Each zone's fill (courtyards grown
 * by half the gap a side, over the usable area) is printed.
 *
 * NEGATIVE CONTROLS: audio-out's seed_coupling strip cut off at J38's south end (y 40) is refused: at G315's 2.0 C23 and
 * C27 are unplaced (beside J38 the strip is narrower than the 8.5 mm caps), and at the placer's 0.25 R29 and R37 are.
 *
 * G369 (docs/known-gaps.md; docs/h7-seed-stack/decisions.md "G369"): the owner replaced G315's 2 mm part spacing on these
 * boards with industry practice, courtyards may touch, never overlap (placement-rules.json separation.part_to_part,
 * min_gap_mm 0), and kept the board sizes and the zones. So the zones are checked at CHECK_GAP, the larger of the rules'
 * gap (0) and the placer's required --clearance (placement-policy.json operations.place, 0.25): the placer keeps every
 * courtyard that far apart, so a zone the placer must fill is checked at the gap it will actually place at, which is the
 * stricter of the two. The size controls and the 2.0 negative control are held at SIZED_AT_GAP_MM, G315's 2.0, the gap the
 * sizes and zones were found and drawn at, because that is the claim they check (placement-rules.json board_sizes.what);
 * a second negative control runs at CHECK_GAP. At CHECK_GAP the sizes are not the least: the last describe states that
 * each board packs one mm smaller there, which is the room G369 gives back.
 *
 * AND G362 (round 11): every zone of the audio boards at least the binding line's 11.75 from J39's pad centres
 * (placement-rules.json separation.audio_from_switching.audio_boards), with a negative control.
 *
 * THE HEADER IS READ FROM THE ANCHORS MODULE (round 8, G360 and G361): the sockets' courtyards are anchors.ts partCourtyard,
 * not the board's J38 / J39, which may still be the old 2 x 20 / 2 x 19 stand-ins until the page redraws land. The outline
 * and the holes are the board's, so a board whose outline or holes are not where board-geometry.ts puts them is refused
 * by the resolver here (run `make pcb-geometry` in the board's directory).
 *
 * AND IT SETS EACH BOARD'S SIZE (the owner's G358, each board sized to its own parts; per-board on arrangement 3 by
 * controller ruling, decisions.md "Anchors on arrangement 3"). Each board's width and depth,
 * circuits/h7-seed-stack/layout/board-geometry.ts MODULE_SIZES, is the least whole-mm area at or above MIN_WIDTH x MIN_DEPTH
 * that the drafter's search found this packing to pack every zone at, at G315's 2.0 (placement-rules.json board_sizes, which records
 * the search). The first describe shows it packs at that size; the second resolves a scratch copy of each board one mm shallower (each board deeper than MIN_DEPTH) and one mm
 * narrower (each board wider than MIN_WIDTH), its outline and its intent's declared size moved together and the zones
 * re-resolved, and shows some zone no longer packs (or, for a zone an anchor fixes, that the resolver refuses it), so the
 * size is the least AT G315's 2.0, the gap it was found at, not merely enough. The packing is greedy, so "least" is the
 * least at which THIS packing packs at 2.0, not a bound on the engine; under G369 the sizes are kept and are not the least
 * (the last describe).
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { boardBasename, druPath, RULES_PATH } from "../../circuits/h7-seed-stack/layout/drc-rules.ts"
import { MIN_DEPTH, MIN_WIDTH, partCourtyard, partPinBoardPoint } from "../../circuits/h7-seed-stack/layout/anchors.ts"
import { BUS_HEADER_PARTS } from "../../circuits/h7-seed-stack/bus.ts"
import { MODULE_SIZES } from "../../circuits/h7-seed-stack/layout/board-geometry.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { placedCourtyards } from "../../tools/pcb/board-outline.ts"
import { outlineBounds, type Bounds } from "../../tools/pcb/resolve-intent-zones.ts"
import { resolveToFile } from "../../tools/pcb/resolved-intent.ts"

const RULES: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8"))
const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)
const STEP = 0.25
/** The only block a stack intent may leave without a zone (the generator's HEADER_BLOCK: J38 J39, locked anchors). */
const ZONELESS_BLOCK = "bus_header"

function partGap(): number {
  const sep = isRecord(RULES) ? RULES["separation"] : undefined
  const p2p = isRecord(sep) ? sep["part_to_part"] : undefined
  const gap = isRecord(p2p) ? p2p["min_gap_mm"] : undefined
  if (typeof gap !== "number") throw new Error(`${RULES_PATH}: no separation.part_to_part.min_gap_mm`)
  return gap
}

function boardEdge(): number {
  const floor = fs.readFileSync(path.join(path.dirname(RULES_PATH), "route-fab-floor.txt"), "utf8")
  const m = /^board_edge\s*=\s*([0-9.]+)/m.exec(floor)
  if (m === null) throw new Error("route-fab-floor.txt: no board_edge")
  return Number(m[1])
}

const GAP = partGap()
/**
 * G315's 2.0, the part gap at which the drafter's search found each board's size and the zones were drawn
 * (placement-rules.json board_sizes.what). G369 replaced it as the rule and kept the sizes, so the size controls are held
 * at the figure the sizes were found at, not at the rules' gap. It is not a criterion: nothing placed is held to it.
 */
const SIZED_AT_GAP_MM = 2.0

/** The placer's required --clearance (placement-policy.json operations.place.required), its courtyard gap. */
function placerGap(): number {
  const policyPath = path.join(path.dirname(RULES_PATH), "placement-policy.json")
  const policy: unknown = JSON.parse(fs.readFileSync(policyPath, "utf8"))
  const ops = isRecord(policy) ? policy["operations"] : undefined
  const place = isRecord(ops) ? ops["place"] : undefined
  const required = isRecord(place) && Array.isArray(place["required"]) ? place["required"] : []
  const flag = required.find((r: unknown) => isRecord(r) && r["flag"] === "--clearance")
  const value = isRecord(flag) ? Number(flag["value"]) : Number.NaN
  if (!Number.isFinite(value)) throw new Error(`${policyPath}: no numeric --clearance in operations.place.required`)
  return value
}

/** The gap the zones are checked at: the placer's, when it is stricter than the rules' (G369: 0.25 against 0). */
const CHECK_GAP = Math.max(GAP, placerGap())
const EDGE = boardEdge()

interface Zone { readonly name: string; readonly rect: Bounds; readonly refs: readonly string[] }
interface Board { readonly zones: readonly Zone[]; readonly outline: Bounds; readonly obstacles: readonly Bounds[]; readonly holes: readonly { readonly x: number; readonly y: number; readonly r: number }[]; readonly courtyards: ReadonlyMap<string, Bounds> }

function asBounds(z: unknown, where: string): Bounds {
  if (Array.isArray(z) && z.length === 4 && z.every((v): v is number => typeof v === "number")) return { x0: z[0], y0: z[1], x1: z[2], y1: z[3] }
  throw new Error(`${where}: zone ${JSON.stringify(z)} is not [x0, y0, x1, y1]`)
}

const pcbOf = (board: LaidOutBoard): string => path.join(path.dirname(druPath(board)), `${boardBasename(board)}.kicad_pcb`)

/** Resolves `intentPath` against the board (the committed one unless `pcb` names a scratch copy) and reads what the packing needs. */
function loadBoard(board: LaidOutBoard, intentPath: string, pcb: string = pcbOf(board)): Board {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-fit-"))
  try {
    const out = resolveToFile(pcb, intentPath, path.join(tmp, "resolved.json"), RULES_PATH)
    const resolved: unknown = JSON.parse(fs.readFileSync(out, "utf8"))
    if (!isRecord(resolved) || !Array.isArray(resolved["blocks"]) || !Array.isArray(resolved["must_lock"])) throw new Error(`${out}: no blocks or must_lock`)
    const locked = new Set(resolved["must_lock"].filter((r): r is string => typeof r === "string"))
    const courtyards = new Map(placedCourtyards(fs.readFileSync(pcb, "utf8"), pcb).map((c) => [c.ref, c.box]))
    const zones: Zone[] = []
    for (const b of resolved["blocks"]) {
      if (!isRecord(b)) throw new Error(`${out}: a block that is not an object`)
      if (b["zone"] === undefined || b["zone"] === null) {
        // THE ONE BLOCK ALLOWED NO ZONE: the bus header, whose parts are locked anchors placed by the geometry step. Any
        // other zoneless block would hold parts this test never packs, so it refuses rather than skipping them.
        if (b["name"] === ZONELESS_BLOCK) continue
        throw new Error(`${board}: block ${JSON.stringify(b["name"])} has no zone; only ${ZONELESS_BLOCK} may (its parts are anchors), so its parts' fit cannot be checked`)
      }
      const refs = Array.isArray(b["refs"]) ? b["refs"].filter((r): r is string => typeof r === "string" && !locked.has(r)) : []
      zones.push({ name: String(b["name"]), rect: asBounds(b["zone"], `${board} ${String(b["name"])}`), refs })
    }
    const box = (ref: string): Bounds => {
      const c = courtyards.get(ref)
      if (c === undefined) throw new Error(`${board}: no courtyard for ${ref}`)
      return c
    }
    const holes = [...locked].filter((r) => r.startsWith("MH")).map((r) => {
      const c = box(r)
      return { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, r: (c.x1 - c.x0) / 2 }
    })
    // THE HEADER FROM THE ANCHORS MODULE, NOT THE BOARD (G360, G361): the committed boards still carry the 2 x 20 / 2 x 19
    // stand-in footprints of their old pages until the page redraws land, so their J38 / J39 courtyards are not the 2 x 14
    // / 2 x 32 sockets' and would let a zone pack where the real socket stands. Every other locked part is read off the board.
    const header = [1, 2].map((part) => {
      const [x0, y0, x1, y1] = partCourtyard(part)
      return { x0, y0, x1, y1 }
    })
    if (!locked.has("J38") || !locked.has("J39")) throw new Error(`${board}: J38 and J39 are not both locked in the resolved intent`)
    const obstacles = [...header, ...[...locked].filter((r) => !r.startsWith("MH") && r !== "J38" && r !== "J39").map(box)]
    return { zones, outline: outlineBounds(fs.readFileSync(pcb, "utf8"), pcb), obstacles, holes, courtyards }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

/** The zone drawn in by half the gap where it meets another zone, and to the board's edge clearance. */
function usable(z: Zone, b: Board, gap: number): Bounds {
  const meets = (edge: "x0" | "y0" | "x1" | "y1"): boolean => b.zones.some((o) => o !== z && (
    edge === "x0" ? Math.abs(o.rect.x1 - z.rect.x0) < 1e-6 && o.rect.y0 < z.rect.y1 && o.rect.y1 > z.rect.y0
      : edge === "x1" ? Math.abs(o.rect.x0 - z.rect.x1) < 1e-6 && o.rect.y0 < z.rect.y1 && o.rect.y1 > z.rect.y0
        : edge === "y0" ? Math.abs(o.rect.y1 - z.rect.y0) < 1e-6 && o.rect.x0 < z.rect.x1 && o.rect.x1 > z.rect.x0
          : Math.abs(o.rect.y0 - z.rect.y1) < 1e-6 && o.rect.x0 < z.rect.x1 && o.rect.x1 > z.rect.x0))
  const h = gap / 2
  return {
    x0: Math.max(z.rect.x0 + (meets("x0") ? h : 0), b.outline.x0 + EDGE),
    y0: Math.max(z.rect.y0 + (meets("y0") ? h : 0), b.outline.y0 + EDGE),
    x1: Math.min(z.rect.x1 - (meets("x1") ? h : 0), b.outline.x1 - EDGE),
    y1: Math.min(z.rect.y1 - (meets("y1") ? h : 0), b.outline.y1 - EDGE),
  }
}

const near = (a: Bounds, c: Bounds, gap: number): boolean => a.x0 < c.x1 + gap && c.x0 < a.x1 + gap && a.y0 < c.y1 + gap && c.y0 < a.y1 + gap

function clear(r: Bounds, placed: readonly Bounds[], b: Board, gap: number): boolean {
  if (placed.some((p) => near(r, p, gap)) || b.obstacles.some((o) => near(r, o, gap))) return false
  return b.holes.every((h) => Math.hypot(Math.min(Math.max(h.x, r.x0), r.x1) - h.x, Math.min(Math.max(h.y, r.y0), r.y1) - h.y) >= h.r + gap)
}

const size = (c: Bounds): readonly [number, number] => [c.x1 - c.x0, c.y1 - c.y0]

/** The refs the packing could not set. */
function pack(z: Zone, b: Board, gap: number): readonly string[] {
  const u = usable(z, b, gap)
  const placed: Bounds[] = []
  const missed: string[] = []
  const parts = z.refs.map((ref) => ({ ref, wh: size(courtyardOf(b, ref)) })).sort((p, q) => q.wh[0] * q.wh[1] - p.wh[0] * p.wh[1])
  for (const { ref, wh } of parts) {
    let done = false
    for (const [w, h] of [wh, [wh[1], wh[0]]]) {
      for (let y = u.y0; !done && y + h <= u.y1 + 1e-9; y += STEP) {
        for (let x = u.x0; x + w <= u.x1 + 1e-9; x += STEP) {
          const r = { x0: x, y0: y, x1: x + w, y1: y + h }
          if (clear(r, placed, b, gap)) { placed.push(r); done = true; break }
        }
      }
      if (done) break
    }
    if (!done) missed.push(ref)
  }
  return missed
}

/**
 * Each part's narrow and long courtyard dimensions against the zone's usable regions: its full width below the locked
 * parts' courtyards plus the gap, and each stretch of its width clear of them at its full height. A part that fits none,
 * in either quarter turn, is too big for the zone whatever else is in it. It ignores the standoff holes; the packing
 * below takes them, and is the check that binds.
 */
/** A part's courtyard, refused when the board has none: a part counted as zero-sized would always "fit". */
function courtyardOf(b: Board, ref: string): Bounds {
  const c = b.courtyards.get(ref)
  if (c === undefined) throw new Error(`zone-fit: ${ref} has no courtyard on the board, so its fit cannot be measured`)
  return c
}

function tooBig(z: Zone, b: Board, gap: number): readonly string[] {
  const u = usable(z, b, gap)
  const over = b.obstacles.filter((o) => o.x0 - gap < u.x1 && o.x1 + gap > u.x0 && o.y0 - gap < u.y1 && o.y1 + gap > u.y0)
  const below = over.reduce((t, o) => Math.max(t, o.y1 + gap), u.y0)
  const regions: (readonly [number, number])[] = [[u.x1 - u.x0, u.y1 - below]]
  let x = u.x0
  for (const o of [...over].sort((p, q) => p.x0 - q.x0)) {
    if (o.x0 - gap > x) regions.push([o.x0 - gap - x, u.y1 - u.y0])
    x = Math.max(x, o.x1 + gap)
  }
  if (u.x1 > x) regions.push([u.x1 - x, u.y1 - u.y0])
  return z.refs.filter((ref) => {
    const [w, h] = size(courtyardOf(b, ref))
    return !regions.some(([rw, rh]) => (w <= rw && h <= rh) || (h <= rw && w <= rh))
  })
}

const intentOf = (board: LaidOutBoard): string => path.join(path.dirname(druPath(board)), "floorplan-intent.json")

describe("every zone holds its parts at the placer's gap (G369's rule 0; the placer's --clearance 0.25), by shape", () => {
  for (const board of LAID_OUT_BOARDS) {
    test(board, () => {
      const b = loadBoard(board, intentOf(board))
      for (const z of b.zones) {
        const u = usable(z, b, CHECK_GAP)
        const grown = z.refs.reduce((s, ref) => { const [w, h] = size(courtyardOf(b, ref)); return s + (w + CHECK_GAP) * (h + CHECK_GAP) }, 0)
        console.log(`${board} ${z.name}: usable x ${u.x0.toFixed(2)}-${u.x1.toFixed(2)}, y ${u.y0.toFixed(2)}-${u.y1.toFixed(2)}; ${z.refs.length} parts, fill ${(100 * grown / ((u.x1 - u.x0) * (u.y1 - u.y0))).toFixed(0)} % (gross of the header and holes)`)
        expect({ zone: z.name, tooBig: tooBig(z, b, CHECK_GAP) }).toEqual({ zone: z.name, tooBig: [] })
        expect({ zone: z.name, unplaced: pack(z, b, CHECK_GAP) }).toEqual({ zone: z.name, unplaced: [] })
      }
    }, 120_000)
  }
})

/**
 * G374 (docs/known-gaps.md; diag372.md part B): io's C87 has its own exclusive block, usb_shield_cap, the pocket south of
 * J39, and the usb zone ends at the pocket's north edge, J39's courtyard's south edge (y 83.78). The generic check above
 * packs both zones; this one states the shape the decision depends on, and its negative control shows the pocket is the
 * only place in the old usb zone C87 fits: put back into the usb zone as it now stands, C87 is left unplaced.
 */
describe("G374: io's C87 alone in the pocket south of J39, and the usb zone without it", () => {
  test("usb_shield_cap holds C87 alone, at J39's courtyard's south edge, and packs; the usb zone packs the other USB parts", () => {
    const b = loadBoard("io", intentOf("io"))
    const pocket = b.zones.find((z) => z.name === "usb_shield_cap")
    const usb = b.zones.find((z) => z.name === "usb")
    if (pocket === undefined || usb === undefined) throw new Error("io has no usb_shield_cap or no usb zone")
    const [, , , j39South] = partCourtyard(J39)
    expect(j39South).toBe(83.78)
    expect(pocket.rect).toEqual({ x0: 42.32, y0: j39South, x1: 65, y1: 100 })
    expect(usb.rect).toEqual({ x0: 42.32, y0: 22, x1: 65, y1: j39South })
    expect(pocket.refs).toEqual(["C87"])
    expect(usb.refs).not.toContain("C87")
    expect(pack(pocket, b, CHECK_GAP)).toEqual([])
    expect(pack(usb, b, CHECK_GAP)).toEqual([])
  }, 120_000)

  test("NEGATIVE CONTROL: C87 moved back into the usb zone as it now stands (south edge 83.78) is left unplaced", () => {
    const b = loadBoard("io", intentOf("io"))
    const usb = b.zones.find((z) => z.name === "usb")
    if (usb === undefined) throw new Error("io has no usb zone")
    const without = b.zones.filter((z) => z.name !== "usb_shield_cap")
    const withC87: Zone = { ...usb, refs: [...usb.refs, "C87"] }
    expect(pack(withC87, { ...b, zones: without.map((z) => (z.name === "usb" ? withC87 : z)) }, CHECK_GAP)).toContain("C87")
  }, 120_000)
})

/**
 * G375 (docs/known-gaps.md; g374-scratch.md): io's U19 and C86 in a zone of their own, midi_in_opto, at the north end of
 * midi_in and at most 17.14 deep (G375: H - 7.14 <= 10, so C86 cannot stand more than 10 from U19 anywhere in it); D12,
 * R128 and R129 in the touching rest of midi_in. NEGATIVE CONTROL: the pair's zone cut to 11.0 deep, below the 11.37 the
 * two need (8.12 + 0.25 + 3.0), does not pack them.
 */
describe("G375: io's U19 and C86 alone in midi_in_opto, at most 17.14 deep; the rest of midi_in holds D12 R128 R129", () => {
  test("midi_in_opto is [0, 50.42, 10, 67.56] with U19 and C86 and packs; midi_in is [0, 67.56, 10, 100] and packs", () => {
    const b = loadBoard("io", intentOf("io"))
    const pair = b.zones.find((z) => z.name === "midi_in_opto")
    const rest = b.zones.find((z) => z.name === "midi_in")
    if (pair === undefined || rest === undefined) throw new Error("io has no midi_in_opto or no midi_in zone")
    expect(pair.rect).toEqual({ x0: 0, y0: 50.42, x1: 10, y1: 67.56 })
    expect(pair.rect.y1 - pair.rect.y0 - 7.14).toBeLessThanOrEqual(10 + 1e-9)
    expect(rest.rect).toEqual({ x0: 0, y0: 67.56, x1: 10, y1: 100 })
    expect([...pair.refs].sort()).toEqual(["C86", "U19"])
    expect([...rest.refs].sort()).toEqual(["D12", "R128", "R129"])
    expect(pack(pair, b, CHECK_GAP)).toEqual([])
    expect(pack(rest, b, CHECK_GAP)).toEqual([])
  }, 120_000)

  test("NEGATIVE CONTROL: midi_in_opto cut to 11.0 deep, below the pair's 11.37, does not pack U19 and C86", () => {
    const b = loadBoard("io", intentOf("io"))
    const pair = b.zones.find((z) => z.name === "midi_in_opto")
    if (pair === undefined) throw new Error("io has no midi_in_opto zone")
    const cut: Zone = { ...pair, rect: { ...pair.rect, y1: pair.rect.y0 + 11.0 } }
    expect(pack(cut, { ...b, zones: b.zones.map((z) => (z.name === "midi_in_opto" ? cut : z)) }, CHECK_GAP).length).toBeGreaterThan(0)
  }, 120_000)
})

/** Packs audio-out's seed_coupling strip with its south edge cut from 66 to 40 (J38's courtyard ends at 38.06) at `gap`: the refs left unplaced. */
function cutStripMissed(gap: number): readonly string[] {
  const text = fs.readFileSync(intentOf("audio_out"), "utf8")
  const cut = text.replace(/("seed_coupling": \{\s*"x0": 0\.0,\s*"y0": 0\.0,\s*"x1": \{\s*"from": "west",\s*"mm": 17\.56\s*\},\s*"y1": \{\s*"from": "north",\s*"mm": )66\.0/, "$140.0")
  expect(cut).not.toBe(text)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-fit-cut-"))
  try {
    const intent = path.join(tmp, "floorplan-intent.json")
    fs.writeFileSync(intent, cut)
    const b = loadBoard("audio_out", intent)
    const strip = b.zones.find((z) => z.name === "seed_coupling")
    if (strip === undefined) throw new Error("no seed_coupling zone")
    expect(strip.rect.y1).toBe(40)
    const missed = pack(strip, b, gap)
    console.log(`audio_out seed_coupling cut at y 40, at a ${gap} mm part gap: unplaced ${missed.join(", ")}`)
    return missed
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

test("NEGATIVE CONTROL: at G315's 2.0, audio-out's seed_coupling strip cut off at y 40, beside J38 only, cannot hold the 8.5 mm caps C23 C27", () => {
  // At 2.0, beside J38 the strip is x 9.58 (J38's courtyard and the gap) to 16.56 (half the gap short of the binding line
  // at 17.56): 6.98 wide, less than the 8.5 caps, which fit only below J38. With the strip's south edge moved to 40 the
  // packing must refuse them; if it does not, the shape check is not biting.
  const missed = cutStripMissed(SIZED_AT_GAP_MM)
  expect(missed).toContain("C23")
  expect(missed).toContain("C27")
}, 120_000)

test("NEGATIVE CONTROL: at the placer's gap the same cut strip still cannot hold all its parts (R29 R37 left over)", () => {
  // At CHECK_GAP the strip beside J38 is about 9.6 wide, so the 8.5 caps C23 C27 now fit there, and the cut strip's
  // remaining room is what runs out: its bleeders R29 R37 are left unplaced. The check at the gap the zones are judged at
  // therefore still bites on a strip that is too small.
  const missed = cutStripMissed(CHECK_GAP)
  expect(missed).toContain("R29")
  expect(missed).toContain("R37")
}, 120_000)

/**
 * G362 AS A CHECK (round 11): the owner's "~11 mm, 20 cols (Recommended)" holds every zone of the audio boards at least
 * placement-rules.json separation.audio_from_switching.audio_boards.min_zone_to_J39_pad_centres_mm (11.75, the binding line)
 * from the box of J39's pad centres (anchors.ts partPinBoardPoint, part 2), measured on the resolved committed intent.
 */
function audioBoardsRule(): { readonly boards: readonly LaidOutBoard[]; readonly min: number } {
  const sep = isRecord(RULES) ? RULES["separation"] : undefined
  const a2s = isRecord(sep) ? sep["audio_from_switching"] : undefined
  const ab = isRecord(a2s) ? a2s["audio_boards"] : undefined
  const named = isRecord(ab) && Array.isArray(ab["boards"]) ? ab["boards"] : []
  const boards = LAID_OUT_BOARDS.filter((b) => named.includes(b))
  const min = isRecord(ab) ? ab["min_zone_to_J39_pad_centres_mm"] : undefined
  if (boards.length === 0 || boards.length !== named.length || typeof min !== "number") {
    throw new Error(`${RULES_PATH}: separation.audio_from_switching.audio_boards needs boards (each a laid-out board) and min_zone_to_J39_pad_centres_mm`)
  }
  return { boards, min }
}

const J39 = 2
const J39_PADS: Bounds = (() => {
  const spec = BUS_HEADER_PARTS[J39 - 1]
  if (spec === undefined) throw new Error("bus.ts BUS_HEADER_PARTS has no J39")
  const pts = Array.from({ length: 2 * spec.columns }, (_, i) => partPinBoardPoint(J39, i + 1))
  return { x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y)) }
})()

const boxGap = (a: Bounds, c: Bounds): number => Math.hypot(Math.max(0, c.x0 - a.x1, a.x0 - c.x1), Math.max(0, c.y0 - a.y1, a.y0 - c.y1))

/** The zones of `board`'s intent nearer J39's pad centres than `min`, each with its distance. */
function pastJ39Line(board: LaidOutBoard, intentPath: string, min: number): readonly string[] {
  return loadBoard(board, intentPath).zones.filter((z) => boxGap(z.rect, J39_PADS) < min - 1e-6).map((z) => `${z.name} ${boxGap(z.rect, J39_PADS).toFixed(2)}`)
}

describe("G362: no audio-board zone comes nearer J39's pad centres than its binding line", () => {
  const rule = audioBoardsRule()
  test("the rule names both audio boards and the binding line's 11.75", () => {
    expect([...rule.boards].sort()).toEqual(["audio_in", "audio_out"])
    expect(rule.min).toBe(11.75)
    expect(J39_PADS.x0).toBe(54.07)
  })
  for (const board of rule.boards) {
    test(board, () => {
      expect({ board, nearer: pastJ39Line(board, intentOf(board), rule.min) }).toEqual({ board, nearer: [] })
    }, 120_000)
  }

  test("NEGATIVE CONTROL: audio in's input_stage moved east to x 45, past J39's binding line, is refused", () => {
    const text = fs.readFileSync(intentOf("audio_in"), "utf8")
    const moved = text.replace(/("input_stage": \{\s*"x0": \{[^}]*\},\s*"y0": [^,]*,\s*"x1": \{\s*"from": "west",\s*"mm": )42\.32/, "$145.0")
    expect(moved).not.toBe(text)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-j39-line-"))
    try {
      const intent = path.join(tmp, "floorplan-intent.json")
      fs.writeFileSync(intent, moved)
      // 54.07 - 45 = 9.07, nearer than the line; every other zone is unmoved and passes
      expect(pastJ39Line("audio_in", intent, rule.min)).toEqual(["input_stage 9.07"])
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true })
    }
  }, 120_000)
})

/**
 * A scratch copy of `board` one mm shallower or one mm narrower: its outline's south (or east) edge and its intent's
 * declared size moved together. Zones bound to the south or east edge move with it; zones bound to the header and the
 * holes (from the north or west edge) stay where they are.
 */
function smaller(board: LaidOutBoard, dir: string, by: "depth" | "width"): { readonly pcb: string; readonly intent: string } {
  const { width, depth } = MODULE_SIZES[board]
  const text = fs.readFileSync(pcbOf(board), "utf8")
  const [edge, moved] = by === "depth"
    ? [new RegExp(`\\(xy (0|${width}) ${depth}\\)`, "g"), (x: string) => `(xy ${x} ${depth - 1})`]
    : [new RegExp(`\\(xy ${width} (0|${depth})\\)`, "g"), (y: string) => `(xy ${width - 1} ${y})`]
  const out = text.replace(edge, (_m, v: string) => moved(v))
  expect(out.match(by === "depth" ? new RegExp(`\\(xy (0|${width}) ${depth - 1}\\)`, "g") : new RegExp(`\\(xy ${width - 1} (0|${depth})\\)`, "g"))?.length).toBe(2)
  const pcb = path.join(dir, path.basename(pcbOf(board)))
  fs.writeFileSync(pcb, out)
  const intent: unknown = JSON.parse(fs.readFileSync(intentOf(board), "utf8"))
  if (!isRecord(intent) || !isRecord(intent["envelope"])) throw new Error(`${board}: the intent has no envelope`)
  const file = path.join(dir, "floorplan-intent.json")
  const size = by === "depth" ? [width, depth - 1] : [width - 1, depth]
  fs.writeFileSync(file, JSON.stringify({ ...intent, envelope: { ...intent["envelope"], size_mm: size } }))
  return { pcb, intent: file }
}

/**
 * Some zone of `board` does not pack one mm smaller in `by` at `gap`: the size is the least, not merely enough. With
 * `expectFit`, the opposite: every zone packs one mm smaller (the room G369's gap gives back).
 */
function failsSmaller(board: LaidOutBoard, by: "depth" | "width", gap: number, expectFit = false): void {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `stack-fit-${by}-`))
  try {
    const copy = smaller(board, tmp, by)
    let b: Board
    try {
      b = loadBoard(board, copy.intent, copy.pcb)
    } catch (e) {
      // A zone fixed by an anchor (the Seed's plan, from its locked sockets) that no longer fits the smaller outline is
      // refused by the resolver, naming the bound: that is this board failing one mm smaller, for the anchor's reason.
      // Only the Seed board's seed zone is such a zone; any other error, or this one on another zone, is rethrown.
      const message = e instanceof Error ? e.message : String(e)
      // With expectFit the claim is that every zone PACKS one mm smaller; a refusal checks nothing, so it is never a pass.
      if (expectFit) throw new Error(`${board} one mm less in ${by}: expected every zone to pack at ${gap} mm, but the resolver refused the board, so nothing was packed: ${message}`)
      if (!(board === "seed" && /zones\.seed\.[xy][01]: [\d.]+ mm in from the \w+ edge is outside the outline/.test(message))) throw e
      console.log(`${board} one mm less in ${by}: refused, ${message}`)
      return
    }
    if (by === "depth") expect(b.outline.y1).toBe(MODULE_SIZES[board].depth - 1)
    else expect(b.outline.x1).toBe(MODULE_SIZES[board].width - 1)
    const missed = b.zones.flatMap((z) => [...tooBig(z, b, gap), ...pack(z, b, gap)].map((ref) => `${z.name} ${ref}`))
    console.log(`${board} one mm less in ${by} at a ${gap} mm part gap: unplaced ${missed.join(", ")}`)
    if (expectFit) expect(missed).toEqual([])
    else expect(missed.length).toBeGreaterThan(0)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

describe("each board's size is the least at which its zones pack at G315's 2.0, the gap it was found at (G358; G369 kept the sizes)", () => {
  const deeper = LAID_OUT_BOARDS.filter((b) => MODULE_SIZES[b].depth > Math.ceil(MIN_DEPTH))
  const wider = LAID_OUT_BOARDS.filter((b) => MODULE_SIZES[b].width > Math.ceil(MIN_WIDTH))
  // refuses to be empty: with every board at the least size this block would test nothing and still read as a pass
  test("at least one board is deeper than MIN_DEPTH and one wider than MIN_WIDTH, so the controls below run", () => {
    expect(deeper.length).toBeGreaterThan(0)
    expect(wider.length).toBeGreaterThan(0)
  })
  for (const board of deeper) {
    test(`${board}: at ${MODULE_SIZES[board].depth - 1} deep some zone does not pack`, () => failsSmaller(board, "depth", SIZED_AT_GAP_MM), 120_000)
  }
  for (const board of wider) {
    test(`${board}: at ${MODULE_SIZES[board].width - 1} wide some zone does not pack`, () => failsSmaller(board, "width", SIZED_AT_GAP_MM), 120_000)
  }
})

describe("G369: at the placer's gap the sizes are NOT the least - each board packs one mm smaller (kept by the owner's decision)", () => {
  test("the rules' gap is G369's 0 and the placer's 0.25, both below the 2.0 the sizes were found at", () => {
    expect(GAP).toBe(0)
    expect(CHECK_GAP).toBe(0.25)
    expect(CHECK_GAP).toBeLessThan(SIZED_AT_GAP_MM)
  })
  // The Seed board's depth is fixed by its seed zone (the Seed's plan from its locked sockets), which the resolver refuses
  // one mm shallower at any gap; it is not a packing result and is left to the control above.
  for (const board of LAID_OUT_BOARDS.filter((b) => b !== "seed" && MODULE_SIZES[b].depth > Math.ceil(MIN_DEPTH))) {
    test(`${board}: at ${MODULE_SIZES[board].depth - 1} deep every zone packs at the placer's gap`, () => failsSmaller(board, "depth", CHECK_GAP, true), 120_000)
  }
  for (const board of LAID_OUT_BOARDS.filter((b) => MODULE_SIZES[b].width > Math.ceil(MIN_WIDTH))) {
    test(`${board}: at ${MODULE_SIZES[board].width - 1} wide every zone packs at the placer's gap`, () => failsSmaller(board, "width", CHECK_GAP, true), 120_000)
  }
})
