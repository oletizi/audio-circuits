/**
 * The h7 Seed stack panel's board file, drilling template PDF and reference DXF (plan 3 Task 6 Step 1), on the committed
 * files and on a fresh export of the committed board, which must match them: a stale committed output fails. Every figure
 * the template must show is derived from the arrangement, the inventory, the part fronts and the case
 * (tools/stack/panel-template-check.ts) and measured from the exports' own vectors. Each negative control changes one
 * thing in the drawing and must fail.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { PANEL_ARRANGEMENT } from "../../circuits/h7-seed-stack/panel/arrangement.ts"
import { PANEL_INVENTORY } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import { PANEL_PART_FRONTS } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import { parseDxf, readDxf, toPage } from "../../tools/stack/dxf-geometry.ts"
import { LEGENDS, boardText, panelDrawing } from "../../tools/stack/panel-board.ts"
import type { DrawingItem, PanelDrawing } from "../../tools/stack/panel-board.ts"
import { exportDxf, exportPdf } from "../../tools/stack/panel-export.ts"
import { loadRules } from "../../tools/stack/panel-rules.ts"
import { checkDxf, checkTemplatePdf, expectedPanel, outlineOrigin, pdfFingerprint } from "../../tools/stack/panel-template-check.ts"
import { readPdf } from "../../tools/stack/pdf-geometry.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-stack/panel")
const BOARD = path.join(DIR, "h7-seed-stack-panel.kicad_pcb")
const PDF = path.join(DIR, "h7-seed-stack-panel-template.pdf")
const DXF = path.join(DIR, "h7-seed-stack-panel.dxf")
const EXPECTED = expectedPanel(PANEL_ARRANGEMENT, PANEL_INVENTORY, PANEL_PART_FRONTS, LEGENDS, loadRules().printableMargin.value)
const DRAWING = panelDrawing()
let tmp = ""

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "h7-panel-"))
})
afterAll(() => {
  fs.rmSync(tmp, { recursive: true, force: true })
})

/** A changed drawing, exported to a PDF and a DXF in the temp directory. */
function exported(name: string, d: PanelDrawing, scale = 1): { pdf: string; dxf: string } {
  const board = path.join(tmp, `${name}.kicad_pcb`)
  fs.writeFileSync(board, boardText(d))
  const pdf = path.join(tmp, `${name}.pdf`)
  const dxf = path.join(tmp, `${name}.dxf`)
  exportPdf(board, pdf, scale)
  exportDxf(board, dxf)
  return { pdf, dxf }
}
const withItems = (f: (items: readonly DrawingItem[]) => DrawingItem[]): PanelDrawing => ({ ...DRAWING, items: f(DRAWING.items) })
const pdfErrors = (pdf: string): string[] => checkTemplatePdf(readPdf(pdf), EXPECTED)

describe("the committed panel drawing", () => {
  test("the board file regenerates byte-identically from the arrangement and sets US Letter portrait", () => {
    expect(fs.readFileSync(BOARD, "utf8")).toBe(boardText(DRAWING))
    expect(fs.readFileSync(BOARD, "utf8")).toContain('(paper "USLetter" portrait)')
  })

  test("the committed PDF and DXF are what the committed board exports now", () => {
    const fresh = exported("fresh", DRAWING)
    expect(pdfFingerprint(readPdf(PDF))).toBe(pdfFingerprint(readPdf(fresh.pdf)))
    expect(fs.readFileSync(DXF, "utf8")).toBe(fs.readFileSync(fresh.dxf, "utf8"))
  }, 60_000)

  test("the template's vectors: outline, bars, every opening and both fits, slots, labels, note, all printable", () => {
    expect(pdfErrors(PDF)).toEqual([])
  }, 30_000)

  test("the DXF's frame: a page point (x, y) is written (x, -y), on a known point and on the outline's corner", () => {
    const known = parseDxf(["0", "SECTION", "2", "ENTITIES", "0", "CIRCLE", "8", "MARKS", "10", "10.0", "20", "-20.0", "30", "0", "40", "1.0", "0", "ENDSEC", "0", "EOF"].join("\n"))
    expect(known).toEqual([{ kind: "CIRCLE", layer: "MARKS", c: { x: 10, y: 20 }, r: 1 }])
    expect(toPage(toPage({ x: 3, y: 4 }))).toEqual({ x: 3, y: 4 })
    const corner = readDxf(DXF).some((x) => x.kind === "LINE" && x.layer === "Edge.Cuts" && [x.a, x.b].some((p) => Math.hypot(p.x - DRAWING.origin.x, p.y - DRAWING.origin.y) < 0.01))
    expect(corner).toBe(true)
  })

  test("the DXF: cuts on Edge.Cuts, each alternative on its fit layer, legends, labels, marks, bars and notes on theirs, nothing else", () => {
    expect(checkDxf(readDxf(DXF), EXPECTED, DRAWING.origin)).toEqual([])
  })
})

describe("the template's negative controls, each of which must fail", () => {
  test("one hole moved 0.5 mm, its label and the DXF untouched", () => {
    let moved = false
    const d = withItems((items) => items.map((it) => {
      if (!moved && it.kind === "circle" && it.layer === "Edge.Cuts") {
        moved = true
        return { ...it, c: { x: it.c.x + 0.5, y: it.c.y } }
      }
      return it
    }))
    expect(pdfErrors(exported("hole-moved", d).pdf).some((e) => /no circle of/.test(e))).toBe(true)
  }, 30_000)

  test("one scale tick moved", () => {
    const d = withItems((items) => {
      const k = items.findIndex((it) => it.kind === "line" && it.layer === "SCALE" && Math.abs(it.a.x - it.b.x) < 1e-9 && Math.abs(it.a.y - it.b.y) < 4)
      return items.map((it, i) => (i === k && it.kind === "line" ? { ...it, a: { x: it.a.x + 0.5, y: it.a.y }, b: { x: it.b.x + 0.5, y: it.b.y } } : it))
    })
    expect(pdfErrors(exported("tick-moved", d).pdf).some((e) => /bar measures/.test(e))).toBe(true)
  }, 30_000)

  test("the template exported at --scale 0.95", () => {
    expect(pdfErrors(exported("scaled", DRAWING, 0.95).pdf).length).toBeGreaterThan(0)
  }, 30_000)

  test("one button circle removed, its label kept", () => {
    let gone = false
    const d = withItems((items) => items.filter((it) => {
      if (!gone && it.kind === "circle" && it.layer === "BUTTON_FIT") {
        gone = true
        return false
      }
      return true
    }))
    expect(pdfErrors(exported("button-gone", d).pdf).some((e) => /BUTTON_FIT/.test(e))).toBe(true)
  }, 30_000)

  test("a drawing clipped by the page", () => {
    const shift = (p: { x: number; y: number }) => ({ x: p.x, y: p.y + 30 })
    const d = withItems((items) => items.map((it): DrawingItem => {
      if (it.kind === "circle") return { ...it, c: shift(it.c) }
      if (it.kind === "line") return { ...it, a: shift(it.a), b: shift(it.b) }
      if (it.kind === "arc") return { ...it, start: shift(it.start), mid: shift(it.mid), end: shift(it.end) }
      return { ...it, at: shift(it.at) }
    }))
    expect(pdfErrors(exported("clipped", d).pdf).some((e) => /outside the printable rectangle|outline|bar/.test(e))).toBe(true)
  }, 30_000)

  test("a DXF with both alternatives on one layer", () => {
    const d = withItems((items) => items.map((it) => (it.kind === "circle" && it.layer === "BUTTON_FIT" ? { ...it, layer: "POT_FIT" } : it)))
    expect(checkDxf(readDxf(exported("one-layer", d).dxf), EXPECTED, DRAWING.origin).some((e) => /POT_FIT has 12 circles|BUTTON_FIT has 0/.test(e))).toBe(true)
  }, 30_000)

  test("a committed PDF older than the board file differs from a fresh export", () => {
    let moved = false
    const older = withItems((items) => items.map((it) => {
      if (!moved && it.kind === "circle" && it.layer === "POT_FIT") {
        moved = true
        return { ...it, d: it.d - 0.5 }
      }
      return it
    }))
    const stale = exported("older", older)
    const fresh = exported("fresh2", DRAWING)
    expect(pdfFingerprint(readPdf(stale.pdf))).not.toBe(pdfFingerprint(readPdf(fresh.pdf)))
  }, 60_000)

  test("the generator refuses a drawing that leaves the printable rectangle, rather than scaling it", () => {
    expect(() => panelDrawing({ arrangement: PANEL_ARRANGEMENT, inventory: PANEL_INVENTORY, fronts: PANEL_PART_FRONTS, printableMargin: 40 })).toThrow(/printable rectangle|no place/)
  })

  test("outlineOrigin names a missing outline", () => {
    const d = withItems((items) => items.filter((it, i) => !(it.kind === "line" && it.layer === "Edge.Cuts" && i === 0)))
    expect(typeof outlineOrigin(readPdf(exported("no-outline", d).pdf), EXPECTED)).toBe("string")
  }, 30_000)
})
