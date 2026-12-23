/**
 * THE SIX ROUTED MODULE BOARDS STACK (plan 4 Task 7): the cross-board checks of `tools/stack/stack-check.ts` on the
 * approved routed candidates (each board's LAYOUT-APPROVAL.md `kicad-pcb` row, held to its sha256), and the plan's
 * Review Focus 1-4 negative controls, each made on a copy of one board in a temporary directory, each of which must fail.
 *
 * The controls board is set aside (G356): it has no layout, so its panel-pose check and Review Focus 3's control cannot
 * run. They are not skipped silently: the report names the check as not run, with the reason, and a test holds that.
 *
 * In the integration tier: it builds six boards' models for their heights (G352).
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { checkStack, controlsBoardStatus, type HeightSource, type StackReport } from "../../tools/stack/stack-check.ts"
import { approvedRoutedBoards, routedBoardFromFile, type RoutedBoard } from "../../tools/stack/routed-board.ts"
import { heightCensus } from "../../circuits/h7-seed-stack/layout/heights.ts"
import { BOARD_THICKNESS, heightLimit, pitch } from "../../circuits/h7-seed-stack/layout/frame.ts"
import { EURORACK_MAX_DEPTH_MM } from "../../circuits/h7-seed-bench/layout/outline-size.ts"
import type { LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"

const REPO = path.resolve(import.meta.dir, "../..")
const BOARDS = approvedRoutedBoards(REPO)
const CONTROLS = controlsBoardStatus(REPO)
const REPORT = checkStack(BOARDS, { heights: heightCensus, controls: CONTROLS })

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "h7-stack-check-"))
afterAll(() => fs.rmSync(TMP, { recursive: true, force: true }))

const boardOf = (b: LaidOutBoard): RoutedBoard => {
  const found = BOARDS.find((x) => x.board === b)
  if (found === undefined) throw new Error(`no approved ${b} board was read`)
  return found
}

/** A copy of `board`'s approved file with `edit` applied, read back; the original is never touched. */
function copied(board: LaidOutBoard, name: string, edit: (text: string) => string): RoutedBoard {
  const source = boardOf(board).path
  const text = fs.readFileSync(source, "utf8")
  const changed = edit(text)
  if (changed === text) throw new Error(`the ${name} control changed nothing on the ${board} copy, so it would test nothing`)
  const file = path.join(TMP, `${name}-${path.basename(source)}`)
  fs.writeFileSync(file, changed)
  return routedBoardFromFile(board, file)
}

/** The index where `ref`'s footprint block starts. */
function footprintStart(text: string, ref: string): number {
  const at = text.indexOf(`(property "Reference" "${ref}"`)
  if (at < 0) throw new Error(`no footprint ${ref} on the board`)
  return text.lastIndexOf("(footprint ", at)
}

/** `ref`'s footprint moved by (dx, dy): its own (at x y ...) line rewritten. */
function moved(text: string, ref: string, dx: number, dy: number): string {
  const start = footprintStart(text, ref)
  const atStart = text.indexOf("(at ", start)
  const atEnd = text.indexOf(")", atStart)
  const atoms = text.slice(atStart + 4, atEnd).split(" ")
  const x = Number(atoms[0]) + dx
  const y = Number(atoms[1]) + dy
  const rest = atoms.slice(2)
  return `${text.slice(0, atStart)}(at ${[String(Math.round(x * 1e4) / 1e4), String(Math.round(y * 1e4) / 1e4), ...rest].join(" ")}${text.slice(atEnd)}`
}

/** The span of the net string on `ref`'s pad `pad`. */
function padNetSpan(text: string, ref: string, pad: string): { readonly start: number; readonly end: number } {
  const fp = footprintStart(text, ref)
  const padAt = text.indexOf(`(pad "${pad}" `, fp)
  const netAt = text.indexOf("(net ", padAt)
  return { start: netAt, end: text.indexOf(")", netAt) + 1 }
}

/** `ref`'s pads `a` and `b` with their nets exchanged. */
function swapped(text: string, ref: string, a: string, b: string): string {
  const sa = padNetSpan(text, ref, a)
  const sb = padNetSpan(text, ref, b)
  const [first, second] = sa.start < sb.start ? [sa, sb] : [sb, sa]
  const one = text.slice(first.start, first.end)
  const two = text.slice(second.start, second.end)
  return text.slice(0, first.start) + two + text.slice(first.end, second.start) + one + text.slice(second.end)
}

const withBoard = (replacement: RoutedBoard): readonly RoutedBoard[] => BOARDS.map((b) => (b.board === replacement.board ? replacement : b))
const failing = (r: StackReport, check: string): readonly string[] => r.findings.filter((f) => f.check === check).map((f) => `${f.board}: ${f.detail}`)

describe("the six approved routed module boards", () => {
  test("every check that ran passes: no finding on any board", () => {
    expect(REPORT.findings.map((f) => `${f.board} ${f.check}: ${f.detail}`)).toEqual([])
    expect(REPORT.boards.map((b) => b.board)).toEqual(["power", "bypass", "audio_in", "audio_out", "io", "seed"])
  })

  test("every header pad is on BUS_PINS's net, and every pad and hole is on the frame's point to 0.01", () => {
    for (const b of REPORT.boards) {
      expect({ board: b.board, pads: b.header.pads, nets: b.header.netsChecked }).toEqual({ board: b.board, pads: 92, nets: 92 })
      expect(b.header.maxDelta).toBeLessThan(0.01)
      expect(b.holes.count).toBe(4)
      expect(b.holes.maxDelta).toBeLessThan(0.01)
    }
  })

  test("every board's tallest part on each face is within its limit; the Seed board, the rearmost, is held to none", () => {
    for (const b of REPORT.boards) {
      if (b.board === "seed") {
        expect(b.parts.held).toBeUndefined()
        expect(b.parts.tallest.height).toBe(15.454)
        // The exemption is reported by the check itself, with its reason and the figure, never skipped silently.
        expect(b.parts.exemption).toMatch(/rearmost/)
        expect(b.parts.exemption).toMatch(/REARMOST/)
        expect(b.parts.exemption).toMatch(/owner decision 3/)
        expect(b.parts.exemption).toMatch(/Seed at 15\.454, is 1\.854 over 13\.6/)
      } else {
        expect(b.parts.exemption).toBeUndefined()
        const held = b.parts.held
        expect({ board: b.board, held: held !== undefined }).toEqual({ board: b.board, held: true })
        if (held !== undefined) expect(held.height).toBeLessThanOrEqual(heightLimit())
      }
      expect(b.leads.tallest.height).toBeLessThanOrEqual(1.4)
    }
  })

  test("the controls board's panel-pose check did not run, named with its reason (G356)", () => {
    expect(CONTROLS.laidOut).toBe(false)
    const panel = REPORT.notRun.find((n) => n.check === "panel-poses")
    expect(panel?.reason).toMatch(/not laid out/)
    expect(panel?.reason).toMatch(/G356/)
  })

  test("the stack's depth behind the panel is computed for the six module boards, excluding the controls board, against the case", () => {
    const seedTop = 15.454
    expect(REPORT.depth.modules).toBeCloseTo(5 * pitch() + BOARD_THICKNESS.value + seedTop, 6)
    expect(REPORT.depth.caseDepth).toBe(EURORACK_MAX_DEPTH_MM)
    // The longest reach past B on any board: every board's ESQ tails (10.59) and trimmed leads, the largest of them.
    const reach = Math.max(...REPORT.boards.map((b) => Math.max(b.leads.tails, b.leads.tallest.height)))
    expect(reach).toBe(10.59)
    expect(REPORT.depth.withFrontReach).toBeCloseTo(REPORT.depth.modules + reach, 6)
    expect(REPORT.depth.withFrontReach).toBeLessThan(REPORT.depth.caseDepth)
    expect(REPORT.depth.working).toMatch(/longest reach past B on any board/)
    expect(REPORT.depth.excludes).toMatch(/controls board/)
    expect(REPORT.depth.excludes).toMatch(/G356/)
  })
})

describe("the negative controls: each on a copy of one board, each must fail", () => {
  test("Review Focus 1: the power board's J39 moved one pitch fails the header pose, though its nets all match", () => {
    const r = checkStack(withBoard(copied("power", "rf1-header", (t) => moved(t, "J39", 0, 2.54))), { heights: heightCensus, controls: CONTROLS })
    expect(failing(r, "header-pose").length).toBeGreaterThan(0)
    expect(failing(r, "header-pose").every((f) => f.startsWith("power: J39"))).toBe(true)
    expect(failing(r, "header-nets")).toEqual([])
  })

  test("Review Focus 1: the audio-out board's MH3 moved one pitch fails the standoff pose", () => {
    const r = checkStack(withBoard(copied("audio_out", "rf1-hole", (t) => moved(t, "MH3", 2.54, 0))), { heights: heightCensus, controls: CONTROLS })
    expect(failing(r, "standoff-pose")).toEqual([expect.stringMatching(/^audio_out: MH3/)])
  })

  test("Review Focus 2: an electrolytic 1 mm over the limit on the power board's copy fails the heights", () => {
    // A part's height is its record's, not anything in the board file, so the control raises the record of the copy's
    // C5 (CP_Radial_D8.0mm, 13.0) to the limit plus 1.0. The copy is read like any board.
    const over = heightLimit() + 1
    const raised: HeightSource = (b) => heightCensus(b).map((l) => (b === "power" && l.ref === "C5" && l.face === "back" ? { ...l, height: over } : l))
    expect(heightCensus("power").find((l) => l.ref === "C5" && l.face === "back")).toMatchObject({ footprint: "Capacitor_THT:CP_Radial_D8.0mm_P3.50mm", height: 13 })
    const r = checkStack(withBoard(copied("power", "rf2", (t) => `${t}\n`)), { heights: raised, controls: CONTROLS })
    expect(failing(r, "heights")).toEqual([expect.stringMatching(/^power: C5 .*14\.6.*13\.6/)])
  })

  test("Review Focus 3: cannot run, the controls board is not laid out (G356); the report says so rather than passing", () => {
    expect(REPORT.notRun.map((n) => n.check)).toContain("panel-poses")
    expect(REPORT.notRun.find((n) => n.check === "panel-poses")?.reason).toMatch(/pose check did not run/)
  })

  test("Review Focus 4: two header pins swapped on the bypass board's copy fail the header nets, though every pad is in place", () => {
    const r = checkStack(withBoard(copied("bypass", "rf4", (t) => swapped(t, "J38", "1", "2"))), { heights: heightCensus, controls: CONTROLS })
    expect(failing(r, "header-nets")).toEqual([expect.stringMatching(/^bypass: J38\.1 /), expect.stringMatching(/^bypass: J38\.2 /)])
    expect(failing(r, "header-pose")).toEqual([])
  })
})
