/**
 * The closing pass (tools/pcb/route-closing.ts, controller rulings R34f and R36, CR-BENCH-ROUTE-CLOSING and
 * CR-BENCH-ROUTE-CLOSING-SCOPE): its scope is the nets KiCad DRC finds unconnected on the whole-board pass's board
 * (tools/pcb/closing-scope.ts, tested in ./closing-scope.test.ts), and every other net on the board is a "!" pattern
 * route.py never rips. Throwaway boards only; ZZ_* footprints resemble nothing this repository designs.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { boardNets, closingPassNets } from "../../tools/pcb/route-closing.ts"

test("the scope is the open nets by name; every other board net is hands-off", () => {
  expect(closingPassNets(["/GND", "/C[1]"], ["/A", "/C[1]", "/GND", "/X*"])).toEqual(["/GND", "/C[[]1]", "!/A", "!/X[*]"])
  expect(() => closingPassNets(["/ELSEWHERE"], ["/A"])).toThrow(/not on the board the whole-board pass routed/)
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
