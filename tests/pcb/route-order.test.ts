/**
 * The runner's routing order (tools/pcb/route-order.ts, ruling R33 step 5): which parts are fine-pitch is measured
 * from the board's own pads against the fab floor's via diameter, and the first pass's nets are theirs, less the pour
 * net and single-pad nets. Throwaway boards only; ZZ_* footprints resemble nothing this repository designs.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { finePitchThresholdMm, literalNetPattern, routeOrder } from "../../tools/pcb/route-order.ts"

function footprint(ref: string, at: readonly [number, number], pads: readonly (readonly [string, number, number, string])[]): string {
  const padText = pads
    .map(([n, x, y, net]) => `\t\t(pad "${n}" smd rect (at ${x} ${y}) (size 0.4 1.2) (layers "F.Cu" "F.Mask") (net "${net}"))`)
    .join("\n")
  return `\t(footprint "ZZ_ROUTE_ORDER"\n\t\t(layer "F.Cu")\n\t\t(at ${at[0]} ${at[1]})\n\t\t(property "Reference" "${ref}" (at 0 0 0) (layer "F.SilkS"))\n${padText}\n\t)\n`
}

function boardText(): string {
  // U1: four pads at 0.65 mm pitch (fine). U2: four pads at 1.27 mm pitch (not). R1 joins U1's and U2's signal nets.
  const u1 = footprint("U1", [10, 10], [["1", -0.975, 0, "/A{slash}B"], ["2", -0.325, 0, "/GND"], ["3", 0.325, 0, "/LONE"], ["4", 0.975, 0, "/C[1]"]])
  const u2 = footprint("U2", [20, 10], [["1", -1.905, 0, "/A{slash}B"], ["2", -0.635, 0, "/GND"], ["3", 0.635, 0, "/D"], ["4", 1.905, 0, "/C[1]"]])
  const r1 = footprint("R1", [30, 10], [["1", -1, 0, "/D"], ["2", 1, 0, "/GND"]])
  return `(kicad_pcb\n\t(version 20260206)\n\t(layers\n\t\t(0 "F.Cu" signal)\n\t\t(2 "B.Cu" signal)\n\t)\n${u1}${u2}${r1})\n`
}

function withFiles(floor: string, body: (board: string, floorFile: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "route-order-"))
  try {
    const board = path.join(dir, "b.kicad_pcb")
    const floorFile = path.join(dir, "floor.txt")
    fs.writeFileSync(board, boardText())
    fs.writeFileSync(floorFile, floor)
    body(board, floorFile)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

test("a part whose pad pitch is below the floor's via diameter is fine-pitch, and its routable nets go first", () => {
  withFiles("track_width = 0.25\nvia_diameter = 0.8 # the floor\n", (board, floor) => {
    const order = routeOrder(board, floor, "/GND")
    expect(order.thresholdMm).toBe(0.8)
    expect(order.fineParts).toEqual([{ ref: "U1", pitchMm: 0.65 }])
    // /GND is the pour net; /LONE has one pad on the board.
    expect(order.firstNets).toEqual(["/A{slash}B", "/C[1]"])
  })
})

test("the threshold moves with the floor file: a 0.6 mm via makes no part on this board fine-pitch", () => {
  withFiles("via_diameter = 0.6\n", (board, floor) => {
    expect(routeOrder(board, floor, "/GND")).toEqual({ thresholdMm: 0.6, fineParts: [], firstNets: [] })
  })
})

test("a floor file with no via_diameter is refused by name, never defaulted", () => {
  withFiles("track_width = 0.25\n", (board, floor) => {
    expect(() => finePitchThresholdMm(floor)).toThrow(/declares no positive via_diameter/)
    expect(() => routeOrder(board, floor, "/GND")).toThrow(/does not default it/)
  })
})

test("net names reach route.py's fnmatch literally", () => {
  expect(literalNetPattern("/C[1]")).toBe("/C[[]1]")
  expect(literalNetPattern("Net-(U8-V_{COM})")).toBe("Net-(U8-V_{COM})")
  expect(literalNetPattern("/A*?")).toBe("/A[*][?]")
  expect(literalNetPattern("!RESET")).toBe("\\!RESET")
})
