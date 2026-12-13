/**
 * `draughting/pages/root-flags.ts`'s third placement rule (h7 Seed stack plan 2, Task 7 fix round 1; ruling
 * CR-STACK-ROOT-FLAG-RULE-3, docs/h7-seed-stack/decisions.md): a root-homed net that rule 2 cannot seat gets its flag on a
 * local label of its own, at the slot one pitch below an edge's bottom pin, rotation 180.
 *
 * On the h7 Seed stack's io board the root holds two sheets, io and bus, each with one west edge; GND, VREF_A and V_MIDI
 * are middle pins of both. Rule 2 seats GND (io's top slot) and VREF_A (bus's); before rule 3 the tool refused V_MIDI by
 * name. Positive case: V_MIDI's flag in the slot below io's bottom pin. Refusal case: with two more nets homed on the
 * root for the control only, both below-slots are taken and the tool refuses the fifth net by name.
 */
import { expect, test } from "bun:test"
import path from "node:path"
import { REPO_ROOT, loadBoard } from "../../draughting/pages/board.ts"
import { flagHomes } from "../../draughting/pages/flag-homes.ts"
import { rootFlagPlacements, slotObstruction } from "../../draughting/pages/root-flags.ts"
import { arrangeRoot, ROOT_PIN_PITCH_MIL, ROOT_STUB_MIL } from "../../tools/draught/root-arrangement.ts"

const io = await loadBoard(path.join(REPO_ROOT, "drafted", "h7-seed-stack", "h7-seed-stack-io"))
const ioHomes = await flagHomes(io)

test("the io root's homes are the case rule 3 is for: three root nets, two edges, each net a middle pin of both", () => {
  expect(Object.entries(ioHomes.shared).filter(([, home]) => home === ioHomes.rootSheet).map(([net]) => net).sort())
    .toEqual(["GND", "VREF_A", "V_MIDI"])
  const sheets = arrangeRoot(io.network, io.name)
  expect(sheets.map((s) => s.block)).toEqual(["io", "bus"])
  for (const s of sheets) {
    expect(s.right).toEqual([])
    for (const net of ["GND", "VREF_A", "V_MIDI"]) {
      const k = s.left.findIndex((p) => p.parent === net)
      expect(k).toBeGreaterThan(0)
      expect(k).toBeLessThan(s.left.length - 1)
    }
  }
})

test("rule 3 seats V_MIDI below io's bottom pin; rule 2 still seats GND and VREF_A above the two edges", () => {
  const byNet = new Map(rootFlagPlacements(io.network, io.name, ioHomes).map((p) => [p.net, p]))
  const ioSheet = arrangeRoot(io.network, io.name).find((s) => s.block === "io")
  if (ioSheet === undefined) throw new Error("the io root has no io sheet")
  // The slot: io's stub label column, one pitch below its last west pin, which is level with the box's bottom edge here.
  const below: [number, number] = [ioSheet.x - ROOT_STUB_MIL, ioSheet.y + (ioSheet.left.length + 1) * ROOT_PIN_PITCH_MIL]
  expect(below).toEqual([3800, 3900])
  expect(ioSheet.y + ioSheet.height).toBe(below[1])
  expect(byNet.get("V_MIDI")).toEqual({ net: "V_MIDI", at: below, rotation: 180, labelRotation: 180 })
  expect(byNet.get("GND")).toEqual({ net: "GND", at: [3800, 700], rotation: 0, labelRotation: 180 })
  expect(byNet.get("VREF_A")).toEqual({ net: "VREF_A", at: [1550, 700], rotation: 0, labelRotation: 180 })
  expect(slotObstruction(below, arrangeRoot(io.network, io.name))).toBeUndefined()
})

test("control: when both edges' below-slots are taken too, rule 3 refuses by name", () => {
  // HW_REV and MIDI_UART_RX, homed on the root for this control only, are middle pins of both edges and sort before
  // V_MIDI (same candidate count, then name): GND and HW_REV take the two above-slots, MIDI_UART_RX and VREF_A the two
  // below-slots, and V_MIDI has none.
  const shared = { ...ioHomes.shared, HW_REV: ioHomes.rootSheet, MIDI_UART_RX: ioHomes.rootSheet }
  expect(() => rootFlagPlacements(io.network, io.name, { ...ioHomes, shared })).toThrow(
    "no stub label of V_MIDI is the top or bottom pin of its sheet edge, and every edge carrying V_MIDI already has a flag at its " +
      "top pin or in its slot above it (rule 2), and at its bottom pin or in its slot below it (rule 3)",
  )
})
