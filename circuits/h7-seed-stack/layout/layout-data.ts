/**
 * The h7 Seed stack module boards' layout data, as the shared layout tooling takes it (tools/pcb/layout-data.ts): the
 * bench profile's frame with the stack's face limits, the Seed's volumes and outline on the Seed board, the part heights
 * and the population manifest. Each board directory's `pcb-board.json` names this module (`layoutData`) and its board
 * (`geometryBoard`). Plan 4 Task 6's runner prerequisite: without it the run refuses the heights, volumes and faces checks.
 *
 * WHAT IT ENCODES, from the approved criteria (drafted/h7-seed-stack/layout-criteria/placement-rules.json, G364), with
 * no figure of its own:
 * - `bench`: the bench board's frame, carried over (`BENCH_FRAME`, CR-BENCH-FRAME: 1.6 thick, every room net of a 1.0
 *   tolerance, every fitted part on the top face), as the rules' `heights.enforced_by` names it ("the bench profile's
 *   frame"); the top face is KiCad F, where `faces.top_face` puts every part. Its thickness is held equal to the stack's
 *   own (`./frame.ts` BOARD_THICKNESS). Plus `faceLimits` (`stackFaceLimits`):
 *   - above: `./frame.ts` heightLimit() (13.6) where another module board can stand over the part, `heights.where_it_binds`:
 *     each OTHER module board's rectangle from the shared west-top corner, its width and depth read from
 *     `./board-geometry.ts` MODULE_SIZES (the rule says read, never copied); none on the rearmost board (`./heights.ts`
 *     REARMOST, the Seed board), which nothing stands behind;
 *   - leads: the lead trim, `./frame.ts` LEAD_PROTRUSION (1.4), on every board, except the bus header's stack-through
 *     tails (`./heights.ts` STACK_THROUGH_FOOTPRINTS); a re-read of the footprint records, which cannot fail for a
 *     placement (tools/pcb/face-limits.ts);
 *   - outline: the board's own (`./board-geometry.ts` moduleGeometry), so a part still parked off it is unchecked.
 * - `heights` (`stackHeights`): every footprint on the board with its height from `./heights.ts`. A footprint that carries
 *   parts of different heights (`MPN_HEIGHTS`) is given the TALLEST of its parts ON THIS BOARD, the census's own per-part
 *   figure (`heightCensus`), since the shared check keys heights by footprint; the census holds each part to the limit, so
 *   the tallest one standing for all of them is never less strict than it. The Seed record, on the Seed board only, is the
 *   bench's (`BENCH_HEIGHTS.seed`): the same module on the same sockets, judged through the same "Seed body" volume.
 * - `volumes` and `outlines`: on the Seed board, the bench's three Seed volumes and its outline at the stack's pose
 *   (`benchSeedVolumes(SEED_J1)`, `seed.access`); none elsewhere, and no USB receptacle volume (the stack boards have none).
 * - `population`: the bench's manifest (`MANIFEST`) restricted to the board's own components (`restrictManifest`):
 *   the stack's parts are the bench's under the bench's ids, so its not-fitted lists, alternatives and selectors are the
 *   bench's where they name a part on this board. The control fits are on the controls board (set aside, G356), so no
 *   alternative reaches these six.
 *
 * LAZY: each board's data is built when it is first read, since building a board's network takes about half a second,
 * and a run reads one board.
 */
import type { BenchFrame, BenchLayoutData, FaceLimits } from "../../../tools/pcb/layout-data.ts"
import { BENCH_HEIGHTS, LEAD_TRIM, type PartHeight } from "../../h7-seed-bench/layout/heights.ts"
import { BENCH_FRAME } from "../../h7-seed-bench/layout/layout-data.ts"
import { benchSeedOutline, benchSeedVolumes } from "../../h7-seed-bench/layout/volumes.ts"
import { MANIFEST } from "../../h7-seed-bench/manifest.ts"
import type { PopulationManifest } from "../../h7-seed-bench/population.ts"
import { drawnBoardNetwork } from "../drawing/networks.ts"
import { MODULE_SIZES, moduleGeometry, SEED_J1 } from "./board-geometry.ts"
import { BOARD_THICKNESS, heightLimit, LEAD_PROTRUSION } from "./frame.ts"
import { heightCensus, REARMOST, STACK_PART_HEIGHTS, STACK_THROUGH_FOOTPRINTS } from "./heights.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "./model-boards.ts"

const WHERE = "circuits/h7-seed-stack/layout/layout-data.ts"
const RULES = "drafted/h7-seed-stack/layout-criteria/placement-rules.json"

/** The room in front of `board`'s faces (see the module comment), with each board's size from `sizes` (MODULE_SIZES). */
export function stackFaceLimits(board: LaidOutBoard, sizes: Readonly<Record<LaidOutBoard, { readonly width: number; readonly depth: number }>>): FaceLimits {
  const others = LAID_OUT_BOARDS.filter((o) => o !== board)
  const where = board === REARMOST ? [] : others.map((o) => ({ name: `the ${o} board`, xMin: 0, xMax: sizes[o].width, yMin: 0, yMax: sizes[o].depth }))
  return {
    // The board's own outline, the one its geometry gives the run: a part off it is unchecked, never a fit.
    outline: moduleGeometry(board).outline,
    above: {
      limit: heightLimit(),
      where,
      source: board === REARMOST
        ? `${RULES} heights: the ${board} board is the rearmost (circuits/h7-seed-stack/layout/heights.ts REARMOST), so nothing stands behind its F face anywhere`
        : `${RULES} heights.where_it_binds (the owner's G359): ${heightLimit()} on F (circuits/h7-seed-stack/layout/frame.ts heightLimit()) wherever another module board can stand over the part, each board's rectangle from the shared west and top edges at its MODULE_SIZES width and depth (circuits/h7-seed-stack/layout/board-geometry.ts)`,
    },
    leads: {
      limit: LEAD_PROTRUSION.value,
      except: STACK_THROUGH_FOOTPRINTS,
      source: `${RULES} heights: no lead more than ${LEAD_PROTRUSION.value} past B (${LEAD_PROTRUSION.source}) except the ESQ tails, the stack-through contacts (circuits/h7-seed-stack/layout/heights.ts STACK_THROUGH_FOOTPRINTS)`,
    },
  }
}

/** The bench frame carried over (see the module comment), with `board`'s face limits. */
export function stackFrame(board: LaidOutBoard): BenchFrame {
  if (BENCH_FRAME.thickness !== BOARD_THICKNESS.value) {
    throw new Error(`${WHERE}: the bench frame's thickness ${BENCH_FRAME.thickness} is not the stack's ${BOARD_THICKNESS.value} (circuits/h7-seed-stack/layout/frame.ts BOARD_THICKNESS); the frame is carried over only while they agree`)
  }
  return {
    thickness: BENCH_FRAME.thickness,
    tolerance: BENCH_FRAME.tolerance,
    fittedFace: BENCH_FRAME.fittedFace,
    source: `the bench profile's frame, carried over as ${RULES} heights.enforced_by names it (${BENCH_FRAME.source}); the top face is KiCad F (faces.top_face)`,
    faceLimits: stackFaceLimits(board, MODULE_SIZES),
  }
}

/** Each footprint on `board` with its height: the tallest of its parts on this board where it has per-part figures. */
export function stackPartHeights(board: LaidOutBoard): Readonly<Record<string, PartHeight>> {
  const out: Record<string, PartHeight> = {}
  for (const line of heightCensus(board)) {
    if (line.face !== "back" || line.footprint === "") continue
    const record = STACK_PART_HEIGHTS[line.footprint]
    if (record === undefined) throw new Error(`${WHERE}: ${line.footprint} (${line.ref}, the ${board} board) has no height in circuits/h7-seed-stack/layout/heights.ts STACK_PART_HEIGHTS`)
    const held = out[line.footprint]
    if (held !== undefined && held.above >= line.height) continue
    const source = line.height === record.above ? record.source : `the tallest part on this footprint on the ${board} board, ${line.ref}: ${line.why}`
    out[line.footprint] = { above: line.height, below: record.below, source }
  }
  return out
}

/** `board`'s heights record, in the shape tools/pcb/height-rules.ts reads. */
export function stackHeights(board: LaidOutBoard) {
  return {
    partHeights: stackPartHeights(board),
    // heightsOf (./heights.ts) refuses a footprint with no record, so none is open.
    openHeights: {},
    leadTrim: LEAD_TRIM,
    potBodies: [],
    throughPanel: [],
    openFits: [],
    referenceFit: [],
    bodyBlocks: [],
    hungBoards: [],
    seed: board === "seed" ? BENCH_HEIGHTS.seed : null,
    leadOverBodyExemptions: [],
  } as const
}

/** `manifest` cut to the parts in `ids`: an alternative with no option part among them is dropped, with its choices. */
export function restrictManifest(manifest: PopulationManifest, ids: ReadonlySet<string>): PopulationManifest {
  const notFitted = { "seed-default": manifest.notFitted["seed-default"].filter((id) => ids.has(id)) }
  const alternatives = manifest.alternatives
    .map((a) => ({ id: a.id, options: Object.fromEntries(Object.entries(a.options).map(([o, members]) => [o, members.filter((id) => ids.has(id))])) }))
    .filter((a) => Object.values(a.options).some((members) => members.length > 0))
  const kept = new Set(alternatives.map((a) => a.id))
  const choices = { "seed-default": Object.fromEntries(Object.entries(manifest.choices["seed-default"]).filter(([alt]) => kept.has(alt))) }
  const selectors = { "seed-default": manifest.selectors["seed-default"].filter((s) => ids.has(s.header)) }
  return { notFitted, alternatives, choices, selectors, usbLinks: manifest.usbLinks }
}

/** One board's layout data. */
export function stackLayoutData(board: LaidOutBoard): BenchLayoutData {
  const ids = new Set(drawnBoardNetwork(board).components.map((c) => c.id))
  const seed = board === "seed"
  return {
    bench: stackFrame(board),
    volumes: seed ? benchSeedVolumes(SEED_J1) : [],
    outlines: seed ? [benchSeedOutline(SEED_J1)] : [],
    heights: stackHeights(board),
    population: restrictManifest(MANIFEST, ids),
  }
}

const BUILT = new Map<LaidOutBoard, BenchLayoutData>()

function built(board: LaidOutBoard): BenchLayoutData {
  const known = BUILT.get(board)
  if (known !== undefined) return known
  const data = stackLayoutData(board)
  BUILT.set(board, data)
  return data
}

/** Each module board's layout data, as `tools/pcb/layout-data.ts` loads it; built on first read (see the module comment). */
export const LAYOUT_DATA_SOURCE: Readonly<Record<LaidOutBoard, BenchLayoutData>> = {
  get power() { return built("power") },
  get bypass() { return built("bypass") },
  get audio_in() { return built("audio_in") },
  get audio_out() { return built("audio_out") },
  get io() { return built("io") },
  get seed() { return built("seed") },
}
