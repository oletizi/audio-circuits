/**
 * A PANEL BOARD'S INTENT RESOLVES AGAINST THAT BOARD, selected by name from the panel model (plan 2 Task 7, ruling
 * R22). `tools/pcb/panel-intent.ts` selects; `tools/pcb/resolved-intent.ts` resolves against the selection.
 *
 * Held here: the selection is by NAME and refuses a missing or repeated name; a model outline that is not on the
 * board's Edge.Cuts refuses; zones resolve against the selected board's bounding box and not the panel's; the
 * hardware keep-outs and locks come from the geometry, not from pt2399-core's corner rule; an intent that names a
 * panel board cannot be resolved without the selection; and the committed h7 board resolves against MAIN_OUTLINE.
 */
import { afterAll, test, expect } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import type { BoardGeometry } from "../../tools/pcb/board-geometry.ts"
import { declaredPanelBoard, loadPanelSelection, panelSelection, selectPanelBoard } from "../../tools/pcb/panel-intent.ts"
import { resolveToFile } from "../../tools/pcb/resolved-intent.ts"
import { outlinePolyForm } from "../../tools/pcb/board-outline.ts"
import { MAIN_OUTLINE } from "../../circuits/h7-seed-prototype/layout/outline.ts"

afterAll(cleanUpTempScratch)

const ring = (pts: readonly (readonly [number, number])[]) => [...pts, pts[0] ?? [0, 0]].map(([x, y]) => ({ x, y }))
/** A two-board panel: board "a" x 0..40, board "b" x 50..70, joined along y 0..10 by one ring with a bridge. */
const A = ring([[0, 0], [40, 0], [40, 10], [0, 10]])
const B = ring([[50, 0], [70, 0], [70, 10], [50, 10]])
const PANEL = ring([[0, 0], [40, 0], [40, 4], [50, 4], [50, 0], [70, 0], [70, 10], [50, 10], [50, 6], [40, 6], [40, 10], [0, 10]])
const keepoutCircle = (cx: number, cy: number, r: number) =>
  ring(Array.from({ length: 8 }, (_, k): readonly [number, number] => [cx + r * Math.cos((k * Math.PI) / 4), cy + r * Math.sin((k * Math.PI) / 4)]))

const GEOMETRY: BoardGeometry = {
  outline: PANEL,
  cutouts: [],
  anchors: [{ ref: "J9", x: 5, y: 5, rotation: 0, side: "top" }, { ref: "SW9", x: 60, y: 5, rotation: 0, side: "top" }],
  keepouts: [
    { name: "hole on a", polygon: keepoutCircle(30, 5, 2), layers: ["F.Cu", "B.Cu", "F.Courtyard", "B.Courtyard"], forbids: ["copper", "vias", "footprints"] },
    { name: "hole on b", polygon: keepoutCircle(65, 5, 2), layers: ["F.Cu", "B.Cu", "F.Courtyard", "B.Courtyard"], forbids: ["copper", "vias", "footprints"] },
    { name: "copper only on a", polygon: keepoutCircle(20, 5, 1), layers: ["F.Cu"], forbids: ["copper"] },
  ],
  holes: [],
  boardOnlyFootprints: [{ ref: "MH1", footprint: "MountingHole:MountingHole_3.2mm_M3", x: 30, y: 5, reason: "test" }],
  parkFirst: [],
  parkOrigin: { x: 80, y: 0 },
  crossBoard: { boards: [{ name: "a", outline: A }, { name: "b", outline: B }], nets: [] },
}

const board = (outline: readonly { x: number; y: number }[]) =>
  `(kicad_pcb\n\t(version 20260206)\n\t${outlinePolyForm(outline.slice(0, -1), "00000000-0000-0000-0000-000000000001")}\n)\n`

test("an intent names its panel board by envelope.panel_board, and naming it beside a size or polygon refuses", () => {
  expect(declaredPanelBoard({ envelope: { panel_board: "main" } }, "t")).toBe("main")
  expect(declaredPanelBoard({ envelope: { size_mm: [1, 2] } }, "t")).toBeUndefined()
  expect(declaredPanelBoard({}, "t")).toBeUndefined()
  expect(() => declaredPanelBoard({ envelope: { panel_board: "main", size_mm: [1, 2] } }, "t")).toThrow(/both panel_board and size_mm/)
  expect(() => declaredPanelBoard({ envelope: { panel_board: "main", polygon: [] } }, "t")).toThrow(/both panel_board and polygon/)
  expect(() => declaredPanelBoard({ envelope: { panel_board: "" } }, "t")).toThrow(/not the name of a board/)
})

test("the board is selected by name, and a missing or repeated name refuses rather than picking one", () => {
  expect(selectPanelBoard(GEOMETRY, "b", "t")).toEqual(B)
  expect(() => selectPanelBoard(GEOMETRY, "c", "t")).toThrow(/0 boards named "c"/)
  const twice: BoardGeometry = { ...GEOMETRY, crossBoard: { boards: [{ name: "a", outline: A }, { name: "a", outline: B }], nets: [] } }
  expect(() => selectPanelBoard(twice, "a", "t")).toThrow(/2 boards named "a"/)
  const { crossBoard: _dropped, ...noPanel } = GEOMETRY
  expect(() => selectPanelBoard(noPanel, "a", "t")).toThrow(/declares no crossBoard/)
})

test("a panel board whose outline is not on the board's Edge.Cuts refuses", () => {
  expect(() => panelSelection(GEOMETRY, "a", board(A.map((p) => ({ x: p.x + 1, y: p.y }))), "t.kicad_pcb")).toThrow(/not on the board's Edge.Cuts/)
})

test("a panel board whose vertices are split over two Edge.Cuts polygons refuses: one outline is one polygon", () => {
  const left = ring([[0, 0], [40, 0], [40, 10], [100, 100]])
  const right = ring([[0, 10], [200, 200], [210, 200]])
  const split = `(kicad_pcb\n\t(version 20260206)\n\t${outlinePolyForm(left.slice(0, -1), "00000000-0000-0000-0000-000000000002")}\n\t${outlinePolyForm(right.slice(0, -1), "00000000-0000-0000-0000-000000000003")}\n)\n`
  expect(() => panelSelection(GEOMETRY, "a", split, "t.kicad_pcb")).toThrow(/not on the board's Edge.Cuts/)
})

test("keep-outs and locks come from the geometry on the selected board only", () => {
  const sel = panelSelection(GEOMETRY, "a", board(PANEL), "t.kicad_pcb")
  expect(sel.keepouts.map((k) => k.name)).toEqual(["hole on a"])
  const [k] = sel.keepouts
  expect(k?.sides).toEqual(["F", "B"])
  expect(k?.allow).toEqual(["MH1"])
  expect(k?.circle[2]).toBeGreaterThanOrEqual(2)
  expect(sel.mustLock).toEqual(["J9", "MH1"])
  expect(panelSelection(GEOMETRY, "b", board(PANEL), "t.kicad_pcb").mustLock).toEqual(["SW9"])
})

const INTENT = {
  schema: 1, kind: "floorplan-intent", board: "t", units: "mm",
  envelope: { panel_board: "a" },
  blocks: [{ name: "left", refs: ["R1"] }],
  keepouts: [], edge_connectors: [], must_lock: [],
  context: { outline_derivation: { zones: { left: [0, 0, 0.5, 1] } } },
}
const RULES = { anchors: { mounting_holes: { source: "board-geometry" } } }

function files(intent: unknown, rules: unknown, boardText: string): { dir: string; board: string; intent: string; rules: string; out: string } {
  const dir = freshTempScratch("panel-intent-")
  const at = (n: string, body: string) => {
    fs.writeFileSync(path.join(dir, n), body)
    return path.join(dir, n)
  }
  return { dir, board: at("p.kicad_pcb", boardText), intent: at("i.json", JSON.stringify(intent)), rules: at("r.json", JSON.stringify(rules)), out: path.join(dir, "out", "resolved.json") }
}

test("zones resolve against the selected panel board's bounding box, not the panel's, with the geometry's keep-outs and locks", () => {
  const f = files(INTENT, RULES, board(PANEL))
  const sel = panelSelection(GEOMETRY, "a", board(PANEL), f.board)
  resolveToFile(f.board, f.intent, f.out, f.rules, sel)
  const out = JSON.parse(fs.readFileSync(f.out, "utf8"))
  expect(out.blocks[0].zone).toEqual([0, 0, 20, 10])
  expect(out.keepouts.map((k: { name: string }) => k.name)).toEqual(["hole on a"])
  expect(out.must_lock).toEqual(["J9", "MH1"])
  expect(out.context.resolved_against.panel_board).toBe("a")
  expect(out.context.resolved_against.outline).toEqual([0, 0, 40, 10])
})

test("an intent that names a panel board refuses without the selection, or with another board's", () => {
  const f = files(INTENT, RULES, board(PANEL))
  expect(() => resolveToFile(f.board, f.intent, f.out, f.rules)).toThrow(/names panel board "a"/)
  const other = panelSelection(GEOMETRY, "b", board(PANEL), f.board)
  expect(() => resolveToFile(f.board, f.intent, f.out, f.rules, other)).toThrow(/names panel board "a"/)
})

test("a panel board's mounting holes must be declared as the geometry's, not as a corner rule", () => {
  const corner = { anchors: { mounting_holes: { count: 4, hole_diameter_mm: 3.2, plated: false, envelope_diameter_mm: 7, centre_inset_mm: 4 } } }
  const f = files(INTENT, corner, board(PANEL))
  const sel = panelSelection(GEOMETRY, "a", board(PANEL), f.board)
  expect(() => resolveToFile(f.board, f.intent, f.out, f.rules, sel)).toThrow(/source "board-geometry"/)
})

test("a selection handed to an intent that names no panel board refuses", () => {
  const { envelope: _e, ...plain } = INTENT
  const f = files(plain, RULES, board(PANEL))
  const sel = panelSelection(GEOMETRY, "a", board(PANEL), f.board)
  expect(() => resolveToFile(f.board, f.intent, f.out, f.rules, sel)).toThrow(/names no panel board/)
})

const H7_DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-prototype/h7-seed-prototype")
const H7_BOARD = path.join(H7_DIR, "h7-seed-prototype.kicad_pcb")

test("the committed h7 board's main panel board is MAIN_OUTLINE, and its locks are the main board's anchors and holes", async () => {
  const text = fs.readFileSync(H7_BOARD, "utf8")
  const sel = await loadPanelSelection(H7_BOARD, { envelope: { panel_board: "main" } }, "t", text)
  expect(sel?.outline).toEqual(MAIN_OUTLINE)
  expect(sel?.mustLock).toContain("MH1")
  expect(sel?.mustLock).not.toContain("MH5")
  expect(sel?.mustLock).not.toContain("SW7")
  expect(sel?.mustLock).not.toContain("J1")
  expect(sel?.keepouts.every((k) => !k.name.includes("board)"))).toBe(true)
})
