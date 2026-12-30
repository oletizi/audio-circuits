/**
 * `tools/pcb/place-anchors.ts` (plan 2, Task 6): anchored footprints to their poses through KiCad's own pcbnew,
 * locked, verified off the written file. The board is a scratch copy of `tests/fixtures/pcb/two-part-board/`, the bytes of
 * the h7 Seed prototype's former hung-board fsw1 board (deleted in plan 2 Task 6d; review M6 of Task 6 asked for a
 * fixture so this tooling test no longer rides on a deliverable)
 * (two footprints: the B3F-1000 SW7 and J13, the footswitch lead's solder-wire pads, CR-SEED-FSW-WIRE-PADS), so every run here is KiCad's real flip and save.
 *
 * Each pad is checked against `circuits/h7-seed-prototype/layout/pose.ts`'s `placeLocal` from the footprint FILE on
 * disk, so a pose that KiCad writes differently from how the layout data reads it fails here and not on a board.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { child, parseSexpr } from "../../lib/kicad/sexpr.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { readFootprintGeometry } from "../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"
import { placeLocal } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import type { AnchorPose } from "../../tools/pcb/board-geometry.ts"
import { anchorMismatches, footprintGeometry, ownerPlacedMismatches, parkFootprints, placeAnchors, writtenPoses } from "../../tools/pcb/place-anchors.ts"

const FSW1 = path.resolve(import.meta.dir, "../../tests/fixtures/pcb/two-part-board/two-part-board.kicad_pcb")
const FP_DIR = defaultFootprintDir(defaultKicadCli())
const FOOTPRINTS: Readonly<Record<string, string>> = {
  SW7: "Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x",
  J13: "Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm",
}

/** Runs `body` on a scratch copy of the fsw1 board, removed afterwards. */
function onCopy<T>(body: (board: string) => T): T {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pcb-place-anchors-"))
  try {
    const board = path.join(dir, "board.kicad_pcb")
    fs.copyFileSync(FSW1, board)
    return body(board)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

/** Each pad's board position, read from the written file: the footprint's (at) and angle, the pad's own (at). */
function padsOnBoard(text: string, ref: string): readonly { number: string; x: number; y: number }[] {
  const fp = parseSexpr(text).nodes.find((n) => n.name === "footprint" && n.nodes.some((p) => p.name === "property" && p.atoms[0] === "Reference" && p.atoms[1] === ref))
  if (fp === undefined) throw new Error(`no footprint ${ref}`)
  const at = child(fp, "at")
  const [x0, y0, a] = [Number(at?.atoms[0]), Number(at?.atoms[1]), Number(at?.atoms[2] ?? 0)]
  const t = (-a * Math.PI) / 180
  return fp.nodes.filter((n) => n.name === "pad").map((pad) => {
    const pa = child(pad, "at")
    const [u, v] = [Number(pa?.atoms[0]), Number(pa?.atoms[1])]
    return { number: pad.atoms[0] ?? "", x: x0 + u * Math.cos(t) - v * Math.sin(t), y: y0 + u * Math.sin(t) + v * Math.cos(t) }
  })
}

const ANCHORS: readonly AnchorPose[] = [
  { ref: "SW7", x: 23.25, y: 80.25, rotation: 90, side: "top" },
  { ref: "J13", x: 30.1234, y: 72.5, rotation: 270, side: "bottom" },
]

test("every anchor lands exactly, locked, with every pad where the layout data's pose convention puts it", () => {
  onCopy((board) => {
    placeAnchors(board, ANCHORS)
    const text = fs.readFileSync(board, "utf8")
    expect(anchorMismatches(text, board, ANCHORS)).toEqual([])
    expect(writtenPoses(text, board).map((p) => p.ref).sort()).toEqual(["J13", "SW7"])
    for (const a of ANCHORS) {
      const fpid = FOOTPRINTS[a.ref]
      if (fpid === undefined) throw new Error(`no footprint for ${a.ref}`)
      const lib = readFootprintGeometry(footprintFilePath(fpid, FP_DIR, PROJECT_FOOTPRINT_LIBRARIES)).pads
      const onBoard = padsOnBoard(text, a.ref)
      expect(onBoard.length).toBe(lib.length)
      lib.forEach((pad, i) => {
        const want = placeLocal(a, pad)
        const got = onBoard[i]
        expect({ ref: a.ref, pad: pad.number, x: got !== undefined && Math.abs(got.x - want.x) < 1e-6, y: got !== undefined && Math.abs(got.y - want.y) < 1e-6 })
          .toEqual({ ref: a.ref, pad: pad.number, x: true, y: true })
      })
    }
  })
}, 60000)

// pcbnew.FromMM is int(mm * 1e6), a truncation: 263.9 * 1e6 is 263899999.99999997 in binary floating point, and the
// bench board's J19 anchor at 270 x 108 landed at 263.899999 (h7 Seed bench Task 10, CR-BENCH-ANCHOR-NANOMETRE). A
// millimetre figure is written as its NEAREST nanometre, KiCad's board unit, and read back exactly.
test("a millimetre figure whose product with 1e6 falls just short of its nanometre count lands on that count", () => {
  expect(263.9 * 1e6).toBeLessThan(263900000)
  onCopy((board) => {
    const anchors = ANCHORS.map((a) => (a.ref === "SW7" ? { ...a, x: 263.9 } : a))
    placeAnchors(board, anchors)
    expect(anchorMismatches(fs.readFileSync(board, "utf8"), board, anchors)).toEqual([])
  })
}, 60000)

test("placing is idempotent, and a changed anchor moves only that part", () => {
  onCopy((board) => {
    placeAnchors(board, ANCHORS)
    const first = fs.readFileSync(board, "utf8")
    placeAnchors(board, ANCHORS)
    expect(fs.readFileSync(board, "utf8")).toBe(first)
    const moved = ANCHORS.map((a) => (a.ref === "J13" ? { ...a, x: a.x + 0.01 } : a))
    placeAnchors(board, moved)
    const after = fs.readFileSync(board, "utf8")
    const pose = (text: string, ref: string) => writtenPoses(text, board).find((p) => p.ref === ref)
    expect(pose(after, "SW7")).toEqual(pose(first, "SW7"))
    expect(pose(after, "J13")?.x).toBe(30.1334)
    // the SW7 footprint's form is byte-for-byte what it was
    const form = (text: string, ref: string): string => {
      const start = text.indexOf(`(property "Reference" "${ref}"`)
      return text.slice(text.lastIndexOf("(footprint", start), text.indexOf("(embedded_fonts", start))
    }
    expect(form(after, "SW7")).toBe(form(first, "SW7"))
    expect(form(after, "J13")).not.toBe(form(first, "J13"))
  })
}, 60000)

test("a missing ref refuses, and the board is left as it was", () => {
  onCopy((board) => {
    const before = fs.readFileSync(board, "utf8")
    expect(() => placeAnchors(board, [...ANCHORS, { ref: "SW99", x: 0, y: 0, rotation: 0, side: "top" }])).toThrow(/SW99 is on the board 0 times/)
    expect(() => placeAnchors(board, [ANCHORS[0] ?? ANCHORS[1] ?? { ref: "", x: 0, y: 0, rotation: 0, side: "top" }, ...ANCHORS])).toThrow(/named twice/)
    expect(fs.readFileSync(board, "utf8")).toBe(before)
  })
}, 60000)

test("parked footprints are unlocked and off the board's right edge, the first group first and intact", () => {
  onCopy((board) => {
    placeAnchors(board, ANCHORS)
    const order = parkFootprints(board, ["SW7"], {
      parkFirst: [{ members: [{ ref: "J13", x: 0, y: 0, rotation: 90, side: "bottom" }] }],
      outlineRight: 37.5, outlineTop: 70.5, margin: 10, width: 100, gap: 2,
    })
    expect(order).toEqual(["J13"])
    const poses = writtenPoses(fs.readFileSync(board, "utf8"), board)
    const j13 = poses.find((p) => p.ref === "J13")
    expect(j13?.locked).toBe(false)
    expect(j13?.side).toBe("bottom")
    expect(j13?.rotation).toBe(90)
    expect(j13 !== undefined && j13.x > 47.5).toBe(true)
    // the anchored part is untouched by parking
    expect(anchorMismatches(fs.readFileSync(board, "utf8"), board, ANCHORS.filter((a) => a.ref === "SW7"))).toEqual([])
  })
}, 60000)

/**
 * An OWNER-PLACED footprint (a person's hand placement, recorded as a pose: the h7 Seed prototype's J1/J2, plan 2
 * Task 6b) is neither moved, locked nor parked by the geometry step; it is checked, and a board where it has moved
 * since it was recorded is refused before anything is written.
 */
test("an owner-placed footprint is left exactly where it is, not parked, and a moved one refuses", () => {
  onCopy((board) => {
    placeAnchors(board, ANCHORS.filter((a) => a.ref === "SW7"))
    const j13 = writtenPoses(fs.readFileSync(board, "utf8"), board).find((p) => p.ref === "J13")
    if (j13 === undefined) throw new Error("no J13 on the fixture")
    const rotation = j13.rotation === 0 || j13.rotation === 90 || j13.rotation === 180 || j13.rotation === 270 ? j13.rotation : undefined
    if (rotation === undefined) throw new Error(`J13 is at ${j13.rotation}, not a quarter turn`)
    const owner: readonly AnchorPose[] = [{ ref: "J13", x: j13.x, y: j13.y, rotation, side: j13.side }]
    const layout = { parkFirst: [], outlineRight: 37.5, outlineTop: 70.5, margin: 10, width: 100, gap: 2 }
    expect(ownerPlacedMismatches(fs.readFileSync(board, "utf8"), board, owner)).toEqual([])
    const done = footprintGeometry(board, ANCHORS.filter((a) => a.ref === "SW7"), layout, owner)
    expect(done.parked).toEqual([])
    const after = writtenPoses(fs.readFileSync(board, "utf8"), board).find((p) => p.ref === "J13")
    expect(after).toEqual(j13)
    // negative control: the recorded pose no longer matches the board, so the step refuses and writes nothing
    const moved = [{ ...owner[0] ?? { ref: "", x: 0, y: 0, rotation: 0, side: "top" }, x: j13.x + 0.01 }]
    expect(ownerPlacedMismatches(fs.readFileSync(board, "utf8"), board, moved)).toEqual([`J13: at (${j13.x}, ${j13.y}) ${j13.rotation} ${j13.side}, not where it was placed by hand, (${j13.x + 0.01}, ${j13.y}) ${rotation} ${j13.side}`])
    const before = fs.readFileSync(board, "utf8")
    expect(() => footprintGeometry(board, ANCHORS.filter((a) => a.ref === "SW7"), layout, moved)).toThrow(/placed by hand/)
    expect(fs.readFileSync(board, "utf8")).toBe(before)
    // a part cannot be both anchored and owner-placed
    expect(() => footprintGeometry(board, ANCHORS, layout, owner)).toThrow(/both anchored and owner-placed/)
  })
}, 60000)
