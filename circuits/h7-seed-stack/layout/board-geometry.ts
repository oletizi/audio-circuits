/**
 * The h7 Seed stack module boards' fixed geometry, as `tools/pcb/pcb-geometry-cli.ts` takes it
 * (`make -C drafted/h7-seed-stack/h7-seed-stack-<board> pcb-geometry`; each directory's `pcb-board.json` names this
 * module as `geometry` and its board as `geometryBoard`). Plan 4 Task 4.
 *
 * Every board gets the same geometry, in its own KiCad frame (`./anchors.ts`):
 * - the board's own outline (G358): MODULE_WIDTH wide and its own depth (`MODULE_DEPTHS`), a rectangle from (0, 0);
 * - the bus header's two parts, J38 and J39, locked at `busHeaderPose`;
 * - MH1-MH4, the standoff holes, board-only footprints at `standoffHoles`, each with the 7.0 washer keep-out of owner
 *   decision G312 on both faces, as the bench board's;
 * - the other parts parked 10 below the board for the placer.
 *
 * The shape is the bench's `circuits/h7-seed-bench/layout/board-geometry.ts`, read, not imported.
 */
import type { BoardGeometry, GeometryPoint } from "../../../tools/pcb/board-geometry.ts"
import { toBoardFrame } from "./frame.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "./model-boards.ts"
import { benchSocketPoses, checkBenchSocketPair } from "../../h7-seed-bench/layout/seed.ts"
import type { AnchorPose } from "../../../tools/pcb/board-geometry.ts"
import { MIN_DEPTH, MODULE_FACING, MOUNTING_HOLE_FOOTPRINT, WASHER_KEEPOUT_DIAMETER, busHeaderPose, stackOutline, standoffHoles } from "./anchors.ts"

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
 * Controller ruling (plan 4 Task 5, decisions.md "Task 5 rulings"): the Seed board's sockets. J1's pose is the Task 5
 * drafter's proposal, checked by the reviewer; J2 follows from it by the bench's own `benchSocketPoses`, and the pair is
 * held by `checkBenchSocketPair` before anything is returned. The Seed's USB end lies toward the board's west edge.
 * G358 narrowed the board to MODULE_WIDTH and moved the holes; the Task 5 drafter's round-5 pose puts the plug between
 * the two rows of washer keep-outs (1.43 clear of the top row, 4.72 of the low). The reviewer checks it before it is
 * ruled final.
 */
export const SEED_J1 = { x: 45.0, y: 33.0, rotation: 90, side: "top" } as const

function seedSockets(): readonly AnchorPose[] {
  const pair = benchSocketPoses(SEED_J1)
  checkBenchSocketPair(pair, `${WHERE} seedSockets`)
  return (["J1", "J2"] as const).map((ref) => ({ ref, x: pair[ref].x, y: pair[ref].y, rotation: pair[ref].rotation, side: pair[ref].side }))
}

/**
 * Each board's depth (G358: sized to its own parts): the least whole mm, never below MIN_DEPTH, at which the Task 5
 * zones pack (`integration/circuits/h7-seed-stack-zone-fit.test.ts`, which also shows each board one mm shallower
 * failing). Found by the Task 5 drafter in round 5; awaiting review.
 */
export const MODULE_DEPTHS: Readonly<Record<LaidOutBoard, number>> = {
  power: 49, bypass: 45, audio_in: 50, audio_out: 54, io: 58, seed: 45,
}

/** One module board's geometry. Every board's is the same but the Seed board's, which also locks the Seed's sockets. */
export function moduleGeometry(board: LaidOutBoard): BoardGeometry {
  const frame = stackOutline()
  const width = frame.width
  const height = MODULE_DEPTHS[board]
  if (height < MIN_DEPTH || height > frame.height) {
    throw new Error(`${WHERE}: the ${board} board's depth ${height} is outside ${MIN_DEPTH} (the low holes, G358) to ${frame.height} (the rails)`)
  }
  const holes = standoffHoles().map((h) => {
    const p = toBoardFrame(h.at, frame, MODULE_FACING)
    return { ref: h.ref, footprint: MOUNTING_HOLE_FOOTPRINT, x: p.x, y: p.y, reason: `the ${h.corner} hole (seen from the panel), ${board} board: ${HOLE_REASON}` }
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
    // 10 below the outline, not on it (the bench's): a part parked against the edge comes within the 2 mm courtyard rule
    // (G315) of MH3 and MH4, which is a finding about the parking, not the layout.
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
