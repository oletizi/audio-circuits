/**
 * The ties pass (tools/pcb/route-order.ts tiesOf / finePasses, CR-BENCH-ROUTE-TIES): a fine-pitch net with two pads
 * of one part and another of that part's pads between them is routed in a pass of its own, first; the fine-pitch pass
 * after it has every fine-pitch net in scope. Throwaway boards only; ZZ_* footprints resemble nothing this repository
 * designs.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { finePasses, routeOrder } from "../../tools/pcb/route-order.ts"

type PadSpec = readonly [string, number, number, string]

function footprint(ref: string, at: readonly [number, number], pads: readonly PadSpec[]): string {
  const padText = pads
    .map(([n, x, y, net]) => `\t\t(pad "${n}" smd rect (at ${x} ${y}) (size 1.2 0.4) (layers "B.Cu" "B.Mask") (net "${net}"))`)
    .join("\n")
  return `\t(footprint "ZZ_ROUTE_TIES"\n\t\t(layer "B.Cu")\n\t\t(at ${at[0]} ${at[1]})\n\t\t(property "Reference" "${ref}" (at 0 0 0) (layer "B.SilkS"))\n${padText}\n\t)\n`
}

/**
 * U1, two rows at 0.65 mm pitch, 5 mm apart:
 *   left row  (x 0) y = 0, 0.65, 1.3, 1.95       : /T, /M, /T, /X     (/T ties pads 1 and 3 round /M's pad 2)
 *   right row (x 5) y = 0, 0.65, 1.3, 1.95, 2.6, 3.25 : /GND, /M2, /GND, /X, /ADJ2, /ADJ2
 * /GND ties round /M2's pad but is the pour net: not a tie. /ADJ2 is two neighbouring pads, none between: not a tie.
 * /X joins a left-row pad to a right-row pad straight across the body, where no pad lies: not a tie.
 * R1 gives /M, /M2 and /ADJ2 a pad elsewhere; every net has two pads or more, so each is routable.
 */
function boardText(): string {
  const u1 = footprint("U1", [10, 10], [
    ["1", 0, 0, "/T"], ["2", 0, 0.65, "/M"], ["3", 0, 1.3, "/T"], ["4", 0, 1.95, "/X"],
    ["5", 5, 0, "/GND"], ["6", 5, 0.65, "/M2"], ["7", 5, 1.3, "/GND"], ["8", 5, 1.95, "/X"],
    ["9", 5, 2.6, "/ADJ2"], ["10", 5, 3.25, "/ADJ2"],
  ])
  const r1 = footprint("R1", [30, 10], [["1", 0, 0, "/M"], ["2", 2, 0, "/M2"], ["3", 4, 0, "/ADJ2"]])
  return `(kicad_pcb\n\t(version 20260206)\n\t(layers\n\t\t(0 "F.Cu" signal)\n\t\t(2 "B.Cu" signal)\n\t)\n${u1}${r1})\n`
}

function withBoard(body: (board: string, floor: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "route-ties-"))
  try {
    const board = path.join(dir, "b.kicad_pcb")
    const floor = path.join(dir, "floor.txt")
    fs.writeFileSync(board, boardText())
    fs.writeFileSync(floor, "via_diameter = 0.8\n")
    body(board, floor)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

test("a net tying two pads of a fine-pitch part round another of its pads is a tie; neighbours, the pour and a cross-body pair are not", () => {
  withBoard((board, floor) => {
    const order = routeOrder(board, floor, "/GND")
    expect(order.fineParts).toEqual([{ ref: "U1", pitchMm: 0.65 }])
    expect(order.firstNets).toEqual(["/ADJ2", "/M", "/M2", "/T", "/X"])
    expect(order.tieNets).toEqual(["/T"])
  })
})

test("the ties go in a pass of their own, then every fine-pitch net, ties included; a board with no tie keeps one fine-pitch pass", () => {
  withBoard((board, floor) => {
    const order = routeOrder(board, floor, "/GND")
    // The second pass has the ties in scope, so its own summary accounts for a tie it rips and cannot restore (R33c).
    expect(finePasses(order)).toEqual([
      { name: "route-fine-pitch-ties", nets: ["/T"] },
      { name: "route-fine-pitch", nets: ["/ADJ2", "/M", "/M2", "/T", "/X"] },
    ])
    expect(finePasses({ ...order, tieNets: [] })).toEqual([{ name: "route-fine-pitch", nets: ["/ADJ2", "/M", "/M2", "/T", "/X"] }])
    expect(finePasses({ ...order, firstNets: [], tieNets: [] })).toEqual([])
  })
})
