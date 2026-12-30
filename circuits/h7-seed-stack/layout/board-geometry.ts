/**
 * The h7 Seed stack module boards' fixed geometry, as `tools/pcb/pcb-geometry-cli.ts` takes it
 * (`make -C drafted/h7-seed-stack/h7-seed-stack-<board> pcb-geometry`; each directory's `pcb-board.json` names this
 * module as `geometry` and its board as `geometryBoard`). Plan 4 Task 4.
 *
 * Every board gets the same geometry, in its own KiCad frame (`./anchors.ts`):
 * - the board's own outline: its own width and depth (`MODULE_SIZES`; per-board sizes the owner's G358), a rectangle from
 *   (0, 0), every board sharing the west and top edges the header lies along (a controller ruling, decisions.md "Anchors
 *   on arrangement 3"; the owner's G361 places J38 on the west edge at the north);
 * - the bus header's two parts, J38 and J39, locked at `busHeaderPose`;
 * - MH1-MH4, the standoff holes, board-only footprints at `standoffHoles`, each with the 7.0 washer keep-out of owner
 *   decision G312 on both faces, as the bench board's;
 * - the other parts parked 10 below the board for the placer.
 *
 * The shape is the bench's `circuits/h7-seed-bench/layout/board-geometry.ts`, read, not imported.
 */
import type { BoardGeometry, GeometryPoint } from "../../../tools/pcb/board-geometry.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "./model-boards.ts"
import { benchSocketPoses, checkBenchSocketPair } from "../../h7-seed-bench/layout/seed.ts"
import type { AnchorPose } from "../../../tools/pcb/board-geometry.ts"
import { MIN_DEPTH, MIN_WIDTH, MOUNTING_HOLE_FOOTPRINT, WASHER_KEEPOUT_DIAMETER, busHeaderPose, stackEnvelope, standoffHoles } from "./anchors.ts"

const WHERE = "circuits/h7-seed-stack/layout/board-geometry.ts"

/** How far below the outline the unplaced parts are parked: clear of the edge, the holes and their washer keep-outs. */
const PARK_BELOW = 10

const HOLE_REASON = "a drilled M3 hole for a stack standoff (plan 4 decision 5, docs/h7-seed-stack/decisions.md \"Anchors\"): board hardware with no schematic symbol"

/** A circle as a 32-gon circumscribing it, so the polygon never cuts inside the circle; vertices rounded to 0.1 um. */
function circumscribed(cx: number, cy: number, r: number): readonly GeometryPoint[] {
  const n = 32
  const R = r / Math.cos(Math.PI / n)
  const r4 = (v: number): number => Math.round(v * 1e4) / 1e4
  const ring = Array.from({ length: n }, (_, k) => ({ x: r4(cx + R * Math.cos((2 * Math.PI * k) / n)), y: r4(cy + R * Math.sin((2 * Math.PI * k) / n)) }))
  const first = ring[0]
  if (first === undefined) throw new Error(`${WHERE}: a keep-out circle needs vertices`)
  return [...ring, first]
}

/**
 * The Seed board's sockets. The rotation is the owner's, G363 (docs/known-gaps.md): "Rotation 180, plug south
 * (Recommended)". J1's position is the drafter's: the least-area pose at rotation 180 on the anchors at
 * PART_SPACING_COLUMNS 20, found by the pose search (docs/h7-seed-stack/header-arrangement/round-8/seedposes.ts,
 * results/seed-poses.jsonl): the Seed between the two sockets, clear of the header by G315's 2.0 (derived at G315's 2.0,
 * kept under G369, whose touch-never-overlap rule it more than meets) and of the washers, its
 * USB plug's far end within 1.0 of the south edge. J2 follows by the bench's own `benchSocketPoses`, and the pair is held by
 * `checkBenchSocketPair` before anything is returned (placement-rules.json seed.pose). Round 8 to 10 had rotation 0, J1
 * (21, 38).
 */
export const SEED_J1 = { x: 36.0, y: 51.0, rotation: 180, side: "top" } as const

function seedSockets(): readonly AnchorPose[] {
  const pair = benchSocketPoses(SEED_J1)
  checkBenchSocketPair(pair, `${WHERE} seedSockets`)
  return (["J1", "J2"] as const).map((ref) => ({ ref, x: pair[ref].x, y: pair[ref].y, rotation: pair[ref].rotation, side: pair[ref].side }))
}

/**
 * Each board's width and depth (the owner's G358; per-board on arrangement 3 by controller ruling,
 * docs/h7-seed-stack/decisions.md "Anchors on arrangement 3"), PROPOSED by the Task 5 criteria drafter: the least whole-mm
 * area at which every zone of its floorplan-intent.json packs in integration/circuits/h7-seed-stack-zone-fit.test.ts, which
 * shows each board failing one mm smaller in depth (and in width where it is wider than MIN_WIDTH). ROUND 11, on the
 * owner's G362 (the sockets 20 columns apart, reading (b) binding the audio boards) and G363 (the I/O board 65 wide, the
 * Seed at rotation 180): the audio boards' zones and sizes are the search's under reading (b) at 20 columns, I/O's the
 * search's at 20 (docs/h7-seed-stack/header-arrangement/round-8/results/table.md); power, bypass and the Seed as round 8.
 */
export const MODULE_SIZES: Readonly<Record<LaidOutBoard, { readonly width: number; readonly depth: number }>> = {
  power: { width: 60, depth: 105 },
  bypass: { width: 60, depth: 86 },
  audio_in: { width: 60, depth: 95 },
  audio_out: { width: 60, depth: 101 },
  io: { width: 65, depth: 100 },
  seed: { width: 60, depth: 89 },
}

/** One module board's geometry. Every board's is the same but the Seed board's, which also locks the Seed's sockets. */
export function moduleGeometry(board: LaidOutBoard): BoardGeometry {
  const frame = stackEnvelope()
  const { width, depth: height } = MODULE_SIZES[board]
  if (height < MIN_DEPTH || height > frame.height) {
    throw new Error(`${WHERE}: the ${board} board's depth ${height} is outside ${MIN_DEPTH} (the header and the low holes, G358, G361) to ${frame.height} (the rails)`)
  }
  if (width < MIN_WIDTH || width > frame.width) {
    throw new Error(`${WHERE}: the ${board} board's width ${width} is outside ${MIN_WIDTH} (the header, G361) to ${frame.width} (the envelope)`)
  }
  const holes = standoffHoles().map((h) => {
    const p = h.at
    return { ref: h.ref, footprint: MOUNTING_HOLE_FOOTPRINT, x: p.x, y: p.y, reason: `the ${h.corner} hole (KiCad's view), ${board} board: ${HOLE_REASON}` }
  })
  return {
    outline: [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }, { x: 0, y: 0 }],
    cutouts: [],
    anchors: [...busHeaderPose(), ...(board === "seed" ? seedSockets() : [])],
    // As the bench's: pads allowed in the area and top-side footprints left to the hole's courtyard (`aroundHoleOn`), since a
    // rule area forbidding them rejects the hole it surrounds (tools/pcb/board-geometry.ts KeepoutSpec).
    keepouts: holes.map((m) => ({
      name: `${m.ref} washer keep-out`,
      polygon: circumscribed(m.x, m.y, WASHER_KEEPOUT_DIAMETER / 2),
      layers: ["F.Cu", "B.Cu", "F.Courtyard", "B.Courtyard"],
      forbids: ["copper", "vias", "footprints"],
      aroundHoleOn: "top",
    })),
    holes: [],
    boardOnlyFootprints: holes,
    parkFirst: [],
    // 10 below the outline, not on it (the bench's): parked against the edge, a part was found within G315's then 2 mm
    // courtyard rule of MH3 and MH4. Under G369 the rule is that courtyards never overlap, and a part parked
    // against the edge can still overlap a hole's courtyard or washer keep-out; parking clear of the board keeps every
    // such finding about the parking, not the layout, out of the graded board.
    parkOrigin: { x: 0, y: height + PARK_BELOW },
  }
}

export const BOARD_GEOMETRY_SOURCE: Readonly<Record<LaidOutBoard, BoardGeometry>> = {
  power: moduleGeometry("power"),
  bypass: moduleGeometry("bypass"),
  audio_in: moduleGeometry("audio_in"),
  audio_out: moduleGeometry("audio_out"),
  io: moduleGeometry("io"),
  seed: moduleGeometry("seed"),
}

/** Every board `model-boards.ts` lays out has a geometry here. */
export const GEOMETRY_BOARDS: readonly LaidOutBoard[] = LAID_OUT_BOARDS
