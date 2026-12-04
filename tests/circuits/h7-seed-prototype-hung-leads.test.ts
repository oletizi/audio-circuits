/**
 * THE HUNG BOARDS' LEAD PADS J13 AND J15 (controller ruling R26, plan 2 Task 7 fix round 3): each solder-wire pad pair
 * on its hung board's underside (R14), pads in a row along x centred on the footswitch axis, at y 83.5.
 *
 * Held here, from the footprint files on disk and the layout data, never from typed figures: the anchors' poses give
 * pads at axis -/+ 2.1, y 83.5; every pad stays clear of the standoff's ISO 7092 washer, its hex and the screw head;
 * clear of the B3F switch's pads; and its copper stays at least the fab standard's copper-to-edge inside the hung
 * board's outline.
 */
import { test, expect } from "bun:test"
import { FSW1_OUTLINE, FSW2_OUTLINE } from "../../circuits/h7-seed-prototype/layout/outline.ts"
import {
  HUNG_BOARD_ANCHORS, HUNG_LEAD_ANCHORS, SCREW, SHIM_WASHER, STANDOFF, STANDOFF_POSITIONS,
} from "../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { readFootprintGeometry } from "../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { placeLocal, type Pose } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { RULE_MINIMUMS } from "../../tools/pcb/fab-standard.ts"

const FP_DIR = defaultFootprintDir(defaultKicadCli())
const geometry = (fpid: string) => readFootprintGeometry(footprintFilePath(fpid, FP_DIR, PROJECT_FOOTPRINT_LIBRARIES))
const WIRE = geometry("Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm")
const B3F = geometry("Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x")
const AXIS = { fsw1: 25.5, fsw2: 87.16 } as const
const OUTLINE = { fsw1: FSW1_OUTLINE, fsw2: FSW2_OUTLINE } as const
const BOARDS = ["fsw1", "fsw2"] as const

/** Each pad of a footprint at `pose` as a circle that contains it (centre, radius). */
const padCircles = (pose: Pose, pads: typeof WIRE.pads) =>
  pads.map((p) => ({ ...placeLocal(pose, { x: p.x, y: p.y }), r: Math.hypot(p.width, p.height) / 2, round: Math.max(p.width, p.height) / 2 }))

const lead = (b: (typeof BOARDS)[number]): Pose & { readonly ref: string } => {
  const found = HUNG_LEAD_ANCHORS[b]
  if (found === undefined) throw new Error(`no lead anchor on ${b}`)
  return found
}

test("J13 and J15 sit on their hung boards' undersides, pads at axis -/+ 2.1, y 83.5 (R26)", () => {
  expect(lead("fsw1").ref).toBe("J13")
  expect(lead("fsw2").ref).toBe("J15")
  for (const b of BOARDS) {
    const a = lead(b)
    expect(a.side).toBe("bottom")
    const pads = padCircles(a, WIRE.pads).map((p) => [Math.round(p.x * 1e4) / 1e4, Math.round(p.y * 1e4) / 1e4])
    expect(pads.sort()).toEqual([[AXIS[b] - 2.1, 83.5], [AXIS[b] + 2.1, 83.5]].map(([x, y]) => [Math.round((x ?? NaN) * 1e4) / 1e4, y]).sort())
    expect(HUNG_BOARD_ANCHORS[b].map((x) => x.ref)).toContain(a.ref)
  }
})

test("the washer's outside diameter is ISO 7092's, and the lead pads clear every washer, hex and screw head", () => {
  expect(SHIM_WASHER.outsideDiameter).toBe(6.0)
  const reach = Math.max(SHIM_WASHER.outsideDiameter / 2, STANDOFF.acrossFlats / Math.sqrt(3), SCREW.headDiameter / 2)
  for (const b of BOARDS) {
    for (const pad of padCircles(lead(b), WIRE.pads)) {
      for (const s of STANDOFF_POSITIONS[b]) {
        const gap = Math.hypot(pad.x - s.x, pad.y - s.y) - pad.r - reach
        expect(gap).toBeGreaterThan(0)
      }
    }
  }
})

test("the lead pads clear the switch's pads and keep the copper-to-edge floor inside the hung board", () => {
  const edge = RULE_MINIMUMS["min_copper_edge_clearance"] ?? NaN
  for (const b of BOARDS) {
    const sw = HUNG_BOARD_ANCHORS[b].find((a) => a.ref.startsWith("SW"))
    if (sw === undefined) throw new Error(`no switch on ${b}`)
    const swPads = padCircles(sw, B3F.pads)
    const xs = OUTLINE[b].map((p) => p.x)
    const ys = OUTLINE[b].map((p) => p.y)
    for (const pad of padCircles(lead(b), WIRE.pads)) {
      for (const q of swPads) expect(Math.hypot(pad.x - q.x, pad.y - q.y) - pad.r - q.r).toBeGreaterThan(0)
      expect(Math.min(pad.x - Math.min(...xs), Math.max(...xs) - pad.x, pad.y - Math.min(...ys), Math.max(...ys) - pad.y) - pad.round).toBeGreaterThanOrEqual(edge)
    }
  }
})
