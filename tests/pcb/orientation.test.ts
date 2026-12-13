/**
 * A PART'S ROTATION AS A CRITERION (h7 Seed bench board plan, Task 9 fix round 1, review C-1 and I-2): the engine has
 * no rotation rule and its seeder keeps a part's input rotation when it fits, so a rotation the criteria require is set
 * on the seed input before seeding (`setOrientations`) and checked on every candidate (`orientationFindings`).
 *
 * The fixture is a scratch copy of the bench board: J27 (a junction) is unlocked at rotation 0, J1 is a locked anchor.
 * Measured on it with pcbnew before this was written: at rotation 270 a junction's pin names are drawn at 90, not 270,
 * because KiCad keeps footprint text upright; with keep-upright off they are drawn at 270.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { declaredOrientations, orientationFindings, setOrientations } from "../../tools/pcb/orientation.ts"
import { writtenPoses } from "../../tools/pcb/place-anchors.ts"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { prepareSeedInput } from "../../tools/pcb/run-stage.ts"

const BENCH = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb")

function onCopy<T>(body: (board: string) => T): T {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orientation-"))
  try {
    const board = path.join(dir, "board.kicad_pcb")
    fs.copyFileSync(BENCH, board)
    return body(board)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const RULES = { orientations: { required: [{ refs: ["J27"], rotation: 270, silkscreen_text_angle: 270, why: "reads from the west edge" }] } }

test("declaredOrientations reads each required rotation and refuses a malformed one", () => {
  expect(declaredOrientations(RULES, "rules")).toEqual([{ ref: "J27", rotation: 270, textAngle: 270 }])
  expect(declaredOrientations({ orientations: { required: [{ refs: ["J19"], rotation: 90, why: "mouth east" }] } }, "rules")).toEqual([{ ref: "J19", rotation: 90 }])
  expect(declaredOrientations({}, "rules")).toEqual([])
  expect(() => declaredOrientations({ orientations: { required: [{ refs: ["J27"], rotation: 45, why: "x" }] } }, "rules")).toThrow(/rotation 45[\s\S]*0, 90, 180 or 270/)
  expect(() => declaredOrientations({ orientations: { required: [{ refs: ["J27"], rotation: 270 }] } }, "rules")).toThrow(/why/)
  expect(() => declaredOrientations({ orientations: { required: [{ refs: ["J27"], rotation: 270, why: "a" }, { refs: ["J27"], rotation: 90, why: "b" }] } }, "rules")).toThrow(/J27[\s\S]*twice/)
})

test("on the committed board a junction at rotation 0 is a finding naming its rotation and its text angle", () => {
  const findings = orientationFindings(BENCH, declaredOrientations(RULES, "rules"))
  expect(findings.join("\n")).toMatch(/J27: rotation 0, required 270/)
  expect(findings.join("\n")).toMatch(/J27: silkscreen text "GND" drawn at 0, required 270/)
})

test("setOrientations turns the part and its silkscreen so the check holds, and moves nothing else", () => {
  onCopy((board) => {
    const before = writtenPoses(fs.readFileSync(board, "utf8"), board)
    setOrientations(board, declaredOrientations(RULES, "rules"))
    expect(orientationFindings(board, declaredOrientations(RULES, "rules"))).toEqual([])
    const after = writtenPoses(fs.readFileSync(board, "utf8"), board)
    const changed = after.filter((p) => {
      const was = before.find((b) => b.ref === p.ref)
      return was === undefined || was.x !== p.x || was.y !== p.y || was.rotation !== p.rotation || was.side !== p.side || was.locked !== p.locked
    })
    expect(changed.map((p) => `${p.ref} ${p.rotation}`)).toEqual(["J27 270"])
  })
})

test("a rotation alone, with KiCad's keep-upright left on, draws the text at 90 and is a finding", () => {
  onCopy((board) => {
    setOrientations(board, [{ ref: "J27", rotation: 270 }])
    expect(orientationFindings(board, declaredOrientations(RULES, "rules")).join("\n")).toMatch(/J27: silkscreen text "GND" drawn at 90, required 270/)
  })
})

test("a part required at a rotation whose text KiCad would draw elsewhere leaves with that rotation and its text at the required angle (G345)", () => {
  // J27 at rotation 0 draws its text at 0 (the committed board, above); the proposal's five west-edge junctions are
  // required at rotation 0 with text 270, so the runner sets the text angle and does not only clear keep-upright.
  const required = declaredOrientations({ orientations: { required: [{ refs: ["J27"], rotation: 0, silkscreen_text_angle: 270, why: "pads along the west edge" }] } }, "rules")
  onCopy((board) => {
    setOrientations(board, required)
    expect(orientationFindings(board, required)).toEqual([])
    const j27 = writtenPoses(fs.readFileSync(board, "utf8"), board).find((p) => p.ref === "J27")
    expect(j27?.rotation ?? NaN).toBe(0)
  })
})

test("the runner's seed input carries every rotation the rules require, before seeding", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orientation-run-"))
  try {
    const config = loadPcbBoardConfig(path.dirname(BENCH))
    const rules = path.join(dir, "rules.json")
    fs.writeFileSync(rules, JSON.stringify({ ...JSON.parse(fs.readFileSync(config.rules ?? "", "utf8")), ...RULES }))
    const prepared = await prepareSeedInput({ ...config, rules }, path.join(dir, "work"), path.resolve(import.meta.dir, "../.."))
    expect(prepared.turned).toEqual(["J27"])
    expect(orientationFindings(prepared.board, declaredOrientations(RULES, "rules"))).toEqual([])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}, 120_000)

test("a locked part is never turned: equal is a no-op, different refuses before writing", () => {
  onCopy((board) => {
    const text = fs.readFileSync(board, "utf8")
    const j1 = writtenPoses(text, board).find((p) => p.ref === "J1")
    expect(j1?.locked).toBe(true)
    setOrientations(board, [{ ref: "J1", rotation: j1?.rotation ?? -1 }])
    expect(fs.readFileSync(board, "utf8")).toBe(text)
    expect(() => setOrientations(board, [{ ref: "J1", rotation: ((j1?.rotation ?? 0) + 90) % 360 }])).toThrow(/J1[\s\S]*locked/)
    expect(fs.readFileSync(board, "utf8")).toBe(text)
  })
})
