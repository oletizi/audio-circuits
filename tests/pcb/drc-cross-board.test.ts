/**
 * THE CROSS-BOARD ALLOWANCE in `tools/pcb/drc-policy.ts` (plan 2 Task 6d, CR-SEED-PANEL-CROSS-NETS).
 *
 * On a snap-off panel a net that crosses between two of its boards through a soldered lead is, to DRC, an
 * unconnected item: the tab between the boards is bare FR4 and carries no copper. A routed panel therefore shows
 * those gaps and nothing else. The allowance expects EXACTLY the named nets' gaps between two different boards, at
 * most one fewer per net than the boards it is named over; every other unconnected item still fails a routed board.
 */
import { expect, test } from "bun:test"
import { parseReport } from "../../tools/pcb/drc-report.ts"
import { verdictOf } from "../../tools/pcb/drc-policy.ts"
import type { CrossBoardSpec } from "../../tools/pcb/board-geometry.ts"

const square = (x0: number, y0: number, s: number) => [
  { x: x0, y: y0 }, { x: x0 + s, y: y0 }, { x: x0 + s, y: y0 + s }, { x: x0, y: y0 + s }, { x: x0, y: y0 },
]
const PANEL: CrossBoardSpec = {
  boards: [{ name: "main", outline: square(0, 0, 10) }, { name: "fsw1", outline: square(0, 20, 10) }, { name: "fsw2", outline: square(20, 20, 10) }],
  nets: [{ net: "/GND", reason: "the soldered lead" }, { net: "Net-(J12-Pin_1)", reason: "the soldered lead" }],
}

const item = (net: string, ref: string, x: number, y: number) => ({ description: `PTH pad 1 [${net}] of ${ref}`, pos: { x, y }, uuid: "u" })
const gap = (net: string, a: readonly [number, number], b: readonly [number, number]) => ({
  type: "unconnected_items", severity: "error", description: "Missing connection between items",
  items: [item(net, "A1", a[0], a[1]), item(net, "B1", b[0], b[1])],
})
const reportOf = (unconnected: readonly unknown[]) => parseReport(JSON.stringify({
  kicad_version: "10.0.5", included_severities: ["error", "warning", "exclusion"], ignored_checks: [],
  schematic_parity: [], violations: [], unconnected_items: unconnected,
}), "test")

test("a named net's gap between two boards is expected, and the routed panel passes", () => {
  const verdict = verdictOf(reportOf([gap("/GND", [5, 5], [5, 25]), gap("/GND", [5, 25], [25, 25]), gap("Net-(J12-Pin_1)", [2, 2], [3, 23])]), { routed: true, crossBoard: PANEL })
  expect(verdict.failures).toEqual([])
  expect(verdict.pass).toBe(true)
  expect(verdict.counts.unconnectedItems).toBe(3)
  expect(verdict.expectedCrossBoard).toEqual([
    "/GND: main to fsw1 (the soldered lead)", "/GND: fsw1 to fsw2 (the soldered lead)", "Net-(J12-Pin_1): main to fsw1 (the soldered lead)",
  ])
})

test("any other unconnected item still fails a routed panel", () => {
  const cases = {
    "an unnamed net between boards": gap("/VIN_9V", [5, 5], [5, 25]),
    "a named net within one board": gap("/GND", [2, 2], [8, 8]),
    "a named net with an end on no board": gap("/GND", [5, 5], [50, 50]),
    "an item KiCad gave no positions": { type: "unconnected_items", severity: "error", description: "Missing connection between items" },
  }
  for (const [what, extra] of Object.entries(cases)) {
    const verdict = verdictOf(reportOf([gap("/GND", [5, 5], [5, 25]), extra]), { routed: true, crossBoard: PANEL })
    expect({ what, pass: verdict.pass }).toEqual({ what, pass: false })
    expect(verdict.failures.join("\n")).toContain("1 unconnected item(s) on a board declared routed")
  }
})

test("a named net may cross at most (boards - 1) times; one more gap fails", () => {
  const three = [gap("/GND", [5, 5], [5, 25]), gap("/GND", [5, 25], [25, 25]), gap("/GND", [6, 6], [26, 26])]
  const verdict = verdictOf(reportOf(three), { routed: true, crossBoard: PANEL })
  expect(verdict.pass).toBe(false)
  expect(verdict.failures.join("\n")).toContain("/GND")
})

test("without the allowance every gap fails, as before", () => {
  expect(verdictOf(reportOf([gap("/GND", [5, 5], [5, 25])]), { routed: true }).pass).toBe(false)
})
