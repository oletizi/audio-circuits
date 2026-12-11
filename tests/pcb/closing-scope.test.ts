/**
 * THE CLOSING PASS'S SCOPE FROM KICAD DRC (tools/pcb/closing-scope.ts; h7 Seed bench board plan, Task 10, ruling R36,
 * docs/h7-seed-bench/decisions.md CR-BENCH-ROUTE-CLOSING-SCOPE). route.py caps every name list in JSON_SUMMARY_MIN at
 * 20 ("+N more"), so the closing pass was refused on every candidate with more open nets than that, which is exactly
 * when it is needed. The scope is now the nets of KiCad DRC's unconnected_items on the whole-board pass's board after a
 * refill, a list with no cap; anything that keeps that list from naming every open net is still refused by name.
 * Reports here are throwaway JSON; the invoker is injected so no kicad-cli runs.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { drcOpenNets, openNetsOfReport } from "../../tools/pcb/closing-scope.ts"
import { parseReport } from "../../tools/pcb/drc-report.ts"
import type { KicadInvoker } from "../../tools/pcb/drc.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const ALL = ["/A", "/C[1]", "/GND", "Net-(U8-V_{COM})", ...Array.from({ length: 25 }, (_, i) => `/N${i}`)]

const pad = (n: string, net: string, ref: string): { description: string; pos: { x: number; y: number } } =>
  ({ description: `Pad ${n} [${net}] of ${ref} on B.Cu`, pos: { x: 1, y: 2 } })
const item = (ends: readonly { description: string }[]): Readonly<Record<string, unknown>> =>
  ({ description: "Missing connection between items", severity: "error", type: "unconnected_items", items: ends })
const report = (unconnected: readonly Readonly<Record<string, unknown>>[], version = "10.0.5", ignored: readonly string[] = []): string => JSON.stringify({
  kicad_version: version, schematic_parity: [], violations: [], unconnected_items: unconnected,
  included_severities: ["error", "warning", "exclusion"], ignored_checks: ignored.map((key) => ({ key, description: key })),
})
const parsed = (unconnected: readonly Readonly<Record<string, unknown>>[]) => parseReport(report(unconnected), "drc.json")

test("MORE THAN route.py's 20-NAME CAP: every one of 25 open nets is named, none capped (R36)", () => {
  const items = Array.from({ length: 25 }, (_, i) => item([pad("1", `/N${i}`, `R${i}`), pad("2", `/N${i}`, `C${i}`)]))
  const open = openNetsOfReport(parsed(items), ALL, "drc.json")
  expect(open).toHaveLength(25)
  expect(open).toEqual(Array.from({ length: 25 }, (_, i) => `/N${i}`).sort())
  expect(open.some((n) => /more$/.test(n))).toBe(false)
})

test("each net once, sorted; zones, tracks and vias name their net as pads do; brackets and braces in a name are read whole", () => {
  const open = openNetsOfReport(parsed([
    item([{ description: "Zone [/GND] on B.Cu, priority 0" }, { description: "Zone [/GND] on B.Cu, priority 0" }]),
    item([{ description: "Zone [/GND] on B.Cu, priority 0" }, pad("2", "/GND", "C44")]),
    item([{ description: "Track [/C[1]] on B.Cu, length 1.4142 mm" }, { description: "Via [/C[1]] on F.Cu - B.Cu" }]),
    item([pad("3", "Net-(U8-V_{COM})", "U8"), pad("4", "Net-(U8-V_{COM})", "U8")]),
  ]), ALL, "drc.json")
  expect(open).toEqual(["/C[1]", "/GND", "Net-(U8-V_{COM})"])
  expect(openNetsOfReport(parsed([]), ALL, "drc.json")).toEqual([])
})

test("a board net written with KiCad's {slash} escape is matched to the '/' KiCad DRC prints, and returned as the board names it", () => {
  // MEASURED on the 405 x 108 runs: the board file and route.py say "Net-(U15-NR{slash}SS)", KiCad DRC's item
  // descriptions say "Pad 6 [Net-(U15-NR/SS)] of U15"; the closing pass's --nets must carry the board's form.
  const all = [...ALL, "Net-(U15-NR{slash}SS)"]
  expect(openNetsOfReport(parsed([item([pad("6", "Net-(U15-NR/SS)", "U15"), pad("1", "Net-(U15-NR/SS)", "C48")])]), all, "drc.json"))
    .toEqual(["Net-(U15-NR{slash}SS)"])
})

test("an item whose net cannot be read is REFUSED, never skipped: the list would not name every open net", () => {
  expect(() => openNetsOfReport(parsed([item([])]), ALL, "drc.json")).toThrow(/names no item/)
  expect(() => openNetsOfReport(parsed([item([pad("1", "/ELSEWHERE", "R1"), pad("2", "/ELSEWHERE", "R2")])]), ALL, "drc.json")).toThrow(/names no net on the board/)
  expect(() => openNetsOfReport(parsed([item([pad("1", "/A", "R1"), pad("2", "/GND", "R2")])]), ALL, "drc.json")).toThrow(/two different nets/)
  // A description that matches two board nets is refused.
  expect(() => openNetsOfReport(parsed([item([{ description: "Pad 1 [/A] of R1 [/GND]" }])]), ALL, "drc.json")).toThrow(/more than one board net/)
})

test("names that contain one another are kept apart by their brackets (review m-6)", () => {
  // "/C" is a prefix of "/C[1]", and "/N1" of "/N10" .. "/N19": each end still matches exactly one board net.
  const all = [...ALL, "/C"]
  expect(openNetsOfReport(parsed([item([{ description: "Track [/C[1]] on B.Cu, length 1 mm" }, pad("1", "/C[1]", "R1")])]), all, "drc.json")).toEqual(["/C[1]"])
  expect(openNetsOfReport(parsed([item([pad("1", "/C", "R1"), pad("2", "/C", "R2")])]), all, "drc.json")).toEqual(["/C"])
  expect(openNetsOfReport(parsed([item([pad("1", "/N1", "R1"), pad("2", "/N1", "R2")]), item([pad("1", "/N10", "R3"), pad("2", "/N10", "R4")])]), ALL, "drc.json"))
    .toEqual(["/N1", "/N10"])
})

test("THE ONE COLLISION {slash} TRANSLATION MAKES: '/X{slash}Y' and '/X/Y' both print as '/X/Y', and are REFUSED, not guessed (m-6)", () => {
  const all = [...ALL, "/X{slash}Y", "/X/Y"]
  expect(() => openNetsOfReport(parsed([item([pad("1", "/X/Y", "R1"), pad("2", "/X/Y", "R2")])]), all, "drc.json"))
    .toThrow(/more than one board net \(\/X\{slash\}Y, \/X\/Y\)|more than one board net \(\/X\/Y, \/X\{slash\}Y\)/)
})

test("an item with no ends is refused with where to look: the report, and drc-report.ts itemRefs (review m-2)", () => {
  expect(() => openNetsOfReport(parsed([item([])]), ALL, "drc.json")).toThrow(/itemRefs/)
})

function invoker(text: string | null, status = 0): { invoke: KicadInvoker; calls: (readonly string[])[] } {
  const calls: (readonly string[])[] = []
  const invoke: KicadInvoker = (args) => {
    calls.push(args)
    const out = args[args.indexOf("-o") + 1]
    if (text !== null && out !== undefined) fs.writeFileSync(out, text)
    return { status, stderr: status === 0 ? "" : "boom" }
  }
  return { invoke, calls }
}

test("the DRC is a refill run over every severity on the staged board, its report kept beside it", () => {
  const dir = freshTempScratch("closing-scope-")
  const board = path.join(dir, "b.kicad_pcb")
  fs.writeFileSync(board, "(kicad_pcb)")
  const { invoke, calls } = invoker(report([item([pad("1", "/A", "R1"), pad("2", "/A", "R2")])]))
  const scope = drcOpenNets(board, ALL, invoke)
  expect(scope.nets).toEqual(["/A"])
  expect(scope.reportPath).toBe(path.join(dir, "closing-scope-drc.json"))
  expect(calls).toEqual([["pcb", "drc", "--format", "json", "--severity-all", "--refill-zones", "-o", scope.reportPath, board]])
})

test("a DRC that fails, writes nothing, or comes from another KiCad is REFUSED by name", () => {
  const dir = freshTempScratch("closing-scope-")
  const board = path.join(dir, "b.kicad_pcb")
  fs.writeFileSync(board, "(kicad_pcb)")
  expect(() => drcOpenNets(board, ALL, invoker(report([]), 3).invoke)).toThrow(/exited 3/)
  expect(() => drcOpenNets(board, ALL, invoker(null).invoke)).toThrow(/wrote no report/)
  expect(() => drcOpenNets(board, ALL, invoker(report([], "9.0.1")).invoke)).toThrow(/kicad-version/)
  // Review m-1: the version is pinned HERE for the item-description format the scope reads, not for parity wording.
  expect(() => drcOpenNets(board, ALL, invoker(report([], "9.0.1")).invoke)).toThrow(/item descriptions/)
  expect(() => drcOpenNets(path.join(dir, "absent.kicad_pcb"), ALL, invoker(report([])).invoke)).toThrow(/no board/)
})

test("A PROJECT THAT IGNORES unconnected_items makes an empty list that is not a complete one: REFUSED, never read as nothing open (review I-1)", () => {
  const dir = freshTempScratch("closing-scope-")
  const board = path.join(dir, "b.kicad_pcb")
  fs.writeFileSync(board, "(kicad_pcb)")
  expect(() => drcOpenNets(board, ALL, invoker(report([], "10.0.5", ["unconnected_items"])).invoke)).toThrow(/ignored-checks.*unconnected_items/s)
  // Another ignored check that is not one the scope reads does not refuse it.
  expect(drcOpenNets(board, ALL, invoker(report([], "10.0.5", ["silk_overlap"])).invoke).nets).toEqual([])
})

test("the scope DRC's invocation is returned for the run's record: its argv and exit (review m-7)", () => {
  const dir = freshTempScratch("closing-scope-")
  const board = path.join(dir, "b.kicad_pcb")
  fs.writeFileSync(board, "(kicad_pcb)")
  const scope = drcOpenNets(board, ALL, invoker(report([])).invoke)
  expect(scope.argv).toEqual(["pcb", "drc", "--format", "json", "--severity-all", "--refill-zones", "-o", scope.reportPath, board])
  expect(scope.exit).toBe(0)
})
