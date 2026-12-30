/**
 * The h7 Seed bench board's fixed geometry, as `tools/pcb/pcb-geometry-cli.ts` takes it
 * (`make -C drafted/h7-seed-bench/h7-seed-bench pcb-geometry`; that directory's `pcb-board.json` names this module as
 * `geometry` and `bench` as `geometryBoard`). h7 Seed bench board plan, Task 8.
 *
 * EVERY SIZE-DEPENDENT INPUT COMES FROM ONE (width, height), through `candidateInputs`: the geometry written onto the
 * board and the layout data a run binds. Task 10's size search reads `CANDIDATE_INPUTS_FOR_SIZE` and stages each
 * candidate from it; the board directory reads `BOARD_GEOMETRY_SOURCE` here and `LAYOUT_DATA_SOURCE` in
 * `./layout-data.ts`, both at `OUTLINE_SIZE` (`./outline-size.ts`). `LAYOUT_DATA_SOURCE` lives there, not here,
 * because this module imports `benchLayoutData` from that one and the reverse import would be a cycle;
 * `integration/circuits/h7-seed-bench-geometry.test.ts` holds it equal to `candidateInputs(OUTLINE_SIZE...).layoutData`.
 *
 * - the outline: a rectangle, origin at the top-left corner, x right and y down (KiCad's frame). The panel faces the
 *   LEFT edge (controller ruling R2);
 * - the anchors: the Seed's socket pair J1 and J2 at `seedPose` (CR-BENCH-SEED-POSE, `./seed-pose.ts`), J2 derived
 *   from J1 (`benchSocketPoses`) and the pair checked (`checkBenchSocketPair`) before anything is returned;
 * - J19, the USB-C receptacle, a locked anchor at rotation 90 with its mouth on the east edge 17.0 below the Seed's
 *   centre line (CR-BENCH-USB-RECEPTACLE, `./usb-receptacle.ts`; Task 9 fix round 1);
 * - MH1-MH4: four drilled M3 holes for bench standoffs (CR-BENCH-MOUNTING), board-only footprints;
 * - round each hole, the 7.0 mm washer keep-out of owner decision G312 (docs/standards/pcbway-fab-rules.md, "Mounting
 *   holes"): no copper, via or footprint under the washer, on either face. These are the only rule areas;
 * - no routed holes, no cut-outs;
 * - the unanchored parts parked below the board (`parkOrigin` at the bottom-left corner), clear of the USB plug's
 *   volume past the right edge.
 */
import fs from "node:fs"
import path from "node:path"
import type { BoardGeometry } from "../../../tools/pcb/board-geometry.ts"
import { readBoardBodies } from "../../../tools/pcb/board-bodies.ts"
import { loadPcbBoardConfig, requireKey } from "../../../tools/pcb/board-config.ts"
import type { BenchLayoutData } from "../../../tools/pcb/layout-data.ts"
import { benchLayoutData } from "./layout-data.ts"
import { DEPTH_STEP_MM, EURORACK_MAX_DEPTH_MM, EURORACK_PANEL_SIDE_MM, OUTLINE_SIZE } from "./outline-size.ts"
import { firstFitDepth, withRequiredRotations } from "./zone-fit.ts"
import { partGapMm } from "./part-gap.ts"
import { seedPose } from "./seed-pose.ts"
import { benchSeedOutline } from "./volumes.ts"
import { benchSocketPoses, checkBenchSocketPair, SEED } from "./seed.ts"
import { usbReceptaclePose } from "./usb-receptacle.ts"

/**
 * CR-BENCH-MOUNTING: KiCad's `MountingHole:MountingHole_3.2mm_M3` (NPTH, 3.2 drill, no annulus; courtyard 3.45 in
 * radius, the M3 screw head), copied byte for byte into the bench's project library, since a board-only footprint is
 * written from a library the board declares (`tools/pcb/place-board-only.ts`).
 */
export const MOUNTING_HOLE_FOOTPRINT = "h7_seed_bench:MountingHole_3.2mm_M3"
/** CR-BENCH-MOUNTING: each hole's centre this far in from both edges at its corner. */
export const MOUNTING_HOLE_INSET = 5.0

/** G312: the washer's 7.0 mm outside diameter (DIN 125 A / ISO 7089 for M3), under which nothing may sit. */
export const WASHER_KEEPOUT_DIAMETER = 7.0

/**
 * A circle as a 32-gon circumscribing it, so the polygon never cuts inside the circle (the box version's
 * `circuits/h7-seed-prototype/layout/clearances.ts` writes its standoff keep-outs the same way; read, not imported),
 * vertices rounded to 0.1 um.
 */
function circumscribed(cx: number, cy: number, r: number): readonly { readonly x: number; readonly y: number }[] {
  const n = 32
  const R = r / Math.cos(Math.PI / n)
  const r4 = (v: number): number => Math.round(v * 1e4) / 1e4
  const ring = Array.from({ length: n }, (_, k) => ({ x: r4(cx + R * Math.cos((2 * Math.PI * k) / n)), y: r4(cy + R * Math.sin((2 * Math.PI * k) / n)) }))
  const first = ring[0]
  if (first === undefined) throw new Error(`${WHERE}: a keep-out circle needs vertices`)
  return [...ring, first]
}

const MOUNTING_REASON =
  "a drilled M3 hole for a bench standoff (CR-BENCH-MOUNTING, docs/h7-seed-bench/decisions.md): board hardware with no schematic symbol"

const WHERE = "circuits/h7-seed-bench/layout/board-geometry.ts"

/**
 * Refuses a size the Seed's plan does not fit inside. The Seed's USB end is flush with the right edge, so its board
 * reaches `SEED.board.length` in from it; a narrower board would put the Seed past the left edge.
 */
function requireSeedInside(width: number, height: number, outline: readonly { readonly x: number; readonly y: number }[]): void {
  const off = outline.filter((p) => p.x < -1e-6 || p.x > width + 1e-6 || p.y < -1e-6 || p.y > height + 1e-6)
  if (off.length > 0) {
    throw new Error(
      `${WHERE}: on a ${width} x ${height} board the Seed's board plan reaches (${off.map((p) => `${p.x}, ${p.y}`).join("; ")}), off the outline. ` +
        "The Seed's pose is fixed by the outline (CR-BENCH-SEED-POSE: USB end flush with the right edge, centred on the height), so the board " +
        `must be at least the Seed's ${SEED.board.length} x ${SEED.board.width}. Pass a larger size; the pose is not moved to make a small one fit.`,
    )
  }
}

/** The bench board's geometry on a `width` x `height` outline. */
export function benchGeometry(width: number, height: number): BoardGeometry {
  const j1 = seedPose(width, height)
  requireSeedInside(width, height, benchSeedOutline(j1).polygon)
  const pair = benchSocketPoses(j1)
  checkBenchSocketPair(pair, `${WHERE} benchGeometry(${width}, ${height})`)
  const i = MOUNTING_HOLE_INSET
  const corners: readonly (readonly [string, number, number, string])[] = [
    ["MH1", i, i, "top-left"],
    ["MH2", width - i, i, "top-right"],
    ["MH3", width - i, height - i, "bottom-right"],
    ["MH4", i, height - i, "bottom-left"],
  ]
  const holes = corners.map(([ref, x, y, corner]) => ({ ref, footprint: MOUNTING_HOLE_FOOTPRINT, x, y, reason: `the ${corner} hole: ${MOUNTING_REASON}` }))
  return {
    outline: [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }, { x: 0, y: 0 }],
    cutouts: [],
    anchors: [
      ...(["J1", "J2"] as const).map((ref) => ({ ref, x: pair[ref].x, y: pair[ref].y, rotation: pair[ref].rotation, side: pair[ref].side })),
      // CR-BENCH-USB-RECEPTACLE: J19 locked at rotation 90, its mouth on the east edge beside the Seed's USB port.
      { ref: "J19", ...usbReceptaclePose(j1) },
    ],
    // Pads are allowed in the area and top-side footprints are left to the hole's courtyard (`aroundHoleOn`): a rule area
    // forbidding pads or footprints rejects the hole it surrounds (tools/pcb/board-geometry.ts KeepoutSpec).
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
    parkOrigin: { x: 0, y: height },
  }
}

/** Every size-dependent input of one candidate size: the geometry and the layout data, from the same Seed pose. */
export function candidateInputs(width: number, height: number): { readonly geometry: BoardGeometry; readonly layoutData: BenchLayoutData } {
  return { geometry: benchGeometry(width, height), layoutData: benchLayoutData(seedPose(width, height)) }
}

/** Task 10's size search reads this: board name to the function of (width, height). */
export const CANDIDATE_INPUTS_FOR_SIZE = { bench: candidateInputs } as const

/**
 * Where Task 10's size search starts and what it may reach (`tools/pcb/size-search-cli.ts` reads this; controller
 * ruling R-a of its dispatch). The lower bound is an AREA, the approved intent's first fit (`firstFitDepth`,
 * `./zone-fit.ts`, ruling R18) times the panel side, computed from the committed intent and the committed board's
 * courtyards on every call, never typed. `outlineCandidates` (tools/pcb/outline-candidates.ts) rounds it.
 */
export const OUTLINE_SEARCH = {
  bench: {
    panelSide: EURORACK_PANEL_SIDE_MM,
    maxDepth: EURORACK_MAX_DEPTH_MM,
    stepMm: DEPTH_STEP_MM,
    lowerBound(board: string, intent: string): { readonly area: number; readonly source: string } {
      // the rules file pcb-board.json declares beside the board (its "rules" key), not a second statement of its name
      const rules = requireKey(loadPcbBoardConfig(path.dirname(board)), "rules", "the bench size search's lower bound (the part gap)")
      const parsedRules: unknown = JSON.parse(fs.readFileSync(rules, "utf8"))
      const gap = partGapMm(parsedRules, rules)
      // each junction's run at the rotation those rules require of it (G345), not one fixed rotation
      const fit = firstFitDepth(JSON.parse(fs.readFileSync(intent, "utf8")), withRequiredRotations(readBoardBodies(board), parsedRules, rules), gap)
      return {
        area: fit.depth * EURORACK_PANEL_SIDE_MM,
        source: `the approved intent's first fit, ${fit.depth.toFixed(1)} mm deep (circuits/h7-seed-bench/layout/zone-fit.ts firstFitDepth on ${intent} and ${board}'s courtyards; binding below it: ${fit.binding}), times the ${EURORACK_PANEL_SIDE_MM} mm panel side`,
      }
    },
  },
} as const

export const BOARD_GEOMETRY_SOURCE: Readonly<Record<"bench", BoardGeometry>> = {
  bench: candidateInputs(OUTLINE_SIZE.width, OUTLINE_SIZE.height).geometry,
}
