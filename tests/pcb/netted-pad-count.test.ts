/**
 * R7 of the schematic route (`tools/pcb/update-from-schematic.ts`) counts PADS, not nodes, since the
 * `pcbnew` half nets every pad of a repeated number (plan 2, Task 5). A 6 mm push button repeats 1 and 2,
 * so two nodes reach four pads; comparing the board's netted pads against the node count would refuse
 * every correct board holding one.
 */
import { expect, test } from "bun:test"
import path from "node:path"
import { defaultFootprintDir } from "../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../lib/kicad/netlist.ts"
import { nettedPadCount, padCountsOf } from "../../tools/pcb/update-instructions.ts"

const BUTTON = path.join(defaultFootprintDir(KICAD_CLI), "Button_Switch_THT.pretty", "SW_PUSH_6mm.kicad_mod")
const DIP8 = path.join(defaultFootprintDir(KICAD_CLI), "Package_DIP.pretty", "DIP-8_W7.62mm.kicad_mod")

test("a repeated pad number counts once per pad", () => {
  expect([...padCountsOf(BUTTON)]).toEqual([["1", 2], ["2", 2]])
})

test("the netted-pad count is the pads the members reach, repeats counted", () => {
  const counts = new Map([["SW1", padCountsOf(BUTTON)], ["U1", padCountsOf(DIP8)]])
  const nets = [
    { code: 1, name: "A", members: [{ ref: "SW1", pin: "1" }, { ref: "U1", pin: "3" }] },
    { code: 2, name: "GND", members: [{ ref: "SW1", pin: "2" }] },
  ]
  expect(nettedPadCount(nets, counts)).toBe(5)
})

test("a member with no pad count is refused, not counted as zero", () => {
  const counts = new Map([["SW1", padCountsOf(BUTTON)]])
  expect(() => nettedPadCount([{ code: 1, name: "A", members: [{ ref: "SW1", pin: "9" }] }], counts)).toThrow(/SW1 pad "9"/)
})
