/**
 * The closing pass (tools/pcb/route-closing.ts, controller ruling R34f, CR-BENCH-ROUTE-CLOSING): its scope is the nets
 * the whole-board pass's own summary names open, and every other net on the board is a "!" pattern route.py never rips.
 * Throwaway boards and summaries only; ZZ_* footprints resemble nothing this repository designs.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { boardNets, closingPassNets, openNetsOf } from "../../tools/pcb/route-closing.ts"

const line = (o: Readonly<Record<string, unknown>>): string => `Routing...\nJSON_SUMMARY_MIN: ${JSON.stringify(o)}\n`
const SUMMARY = {
  failed_single: ["Net-(C67-Pad2)"], open_single: [], terminal_restores_broken: [],
  pad_pairs_open: { count: 2, nets: ["/GND", "Net-(C67-Pad2)"] },
}

test("the open nets are the union of the whole-board pass's own lists, from its last summary line", () => {
  const log = `${line({ ...SUMMARY, failed_single: ["/STALE"] })}${line(SUMMARY)}`
  expect(openNetsOf(log, "route.log")).toEqual(["/GND", "Net-(C67-Pad2)"])
  expect(openNetsOf(line({ ...SUMMARY, failed_single: [], pad_pairs_open: { count: 0, nets: [] } }), "route.log")).toEqual([])
})

test("a missing summary, a missing list or a capped list refuses the closing pass by name, never guesses", () => {
  expect(() => openNetsOf("Routing...\n", "route.log")).toThrow(/printed no JSON_SUMMARY_MIN/)
  expect(() => openNetsOf(line({ failed_single: [], open_single: [], terminal_restores_broken: [] }), "route.log")).toThrow(/pad_pairs_open.nets/)
  expect(() => openNetsOf(line({ ...SUMMARY, open_single: ["/A", "+3 more"] }), "route.log")).toThrow(/capped/)
})

test("the scope is the open nets by name; every other board net is hands-off", () => {
  expect(closingPassNets(["/GND", "/C[1]"], ["/A", "/C[1]", "/GND", "/X*"])).toEqual(["/GND", "/C[[]1]", "!/A", "!/X[*]"])
  expect(() => closingPassNets(["/ELSEWHERE"], ["/A"])).toThrow(/not on the board it routed/)
  expect(() => closingPassNets(["/A"], ["/A", "!RESET"])).toThrow(/starts with "!"/)
})

test("the board's nets are the nets of its pads", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "route-closing-"))
  try {
    const board = path.join(dir, "b.kicad_pcb")
    const pad = (n: string, x: number, net: string): string => `\t\t(pad "${n}" smd rect (at ${x} 0) (size 1 1) (layers "F.Cu") (net "${net}"))\n`
    fs.writeFileSync(board, `(kicad_pcb\n\t(version 20260206)\n\t(layers\n\t\t(0 "F.Cu" signal)\n\t\t(2 "B.Cu" signal)\n\t)\n` +
      `\t(footprint "ZZ_CLOSING"\n\t\t(layer "F.Cu")\n\t\t(at 10 10)\n\t\t(property "Reference" "U1" (at 0 0 0) (layer "F.SilkS"))\n` +
      `${pad("1", 0, "/B")}${pad("2", 2, "/A")}${pad("3", 4, "/B")}\t)\n)\n`)
    expect(boardNets(board)).toEqual(["/A", "/B"])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
