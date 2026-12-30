/**
 * The stack panel's inventory (h7 Seed stack plan 3, Task 2): exactly the controls board's panel items, derived from the
 * model; each control position an exclusive pot/button group; the USB-C bulkhead a feedthrough to J19, never a board part.
 */
import { describe, expect, test } from "bun:test"
import { OFF_BOARD } from "../../circuits/h7-seed-bench/off-board.ts"
import type { OffBoardFit } from "../../circuits/h7-seed-bench/off-board.ts"
import { directItems, PANEL_INVENTORY, panelInventory, stackInventoryInputs } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import type { InventoryInputs, PanelPosition } from "../../circuits/h7-seed-stack/panel/inventory.ts"

const INPUTS = stackInventoryInputs()

/** The spec's demands on the inventory, as one assertion so a negative control can run it on a changed inventory. */
function specDemands(inv: readonly PanelPosition[], inputs: InventoryInputs): void {
  // Every controls-board part whose MPN is a panel part is held by exactly one position.
  const held = inv.flatMap((p) => directItems(p).map((d) => d.componentId))
  const panelParts = [...inputs.controls.values()].filter((c) => inputs.panelMpns.has(c.part?.mpn ?? "")).map((c) => c.id)
  expect([...held].sort()).toEqual([...panelParts].sort())
  // Each control position of the bench (OFF_BOARD's pot/button items) is one exclusive group with both fits.
  const groups = inv.filter((p) => p.kind === "fits")
  const controlItems = OFF_BOARD.filter((i) => "pot" in i.fits)
  expect(groups.length).toBe(controlItems.length)
  // Spec decision 4: "the panel USB-C stays". It is the bulkhead, reaching the board's receptacle by its lead.
  const usb = inv.find((p) => p.kind === "fixed" && p.item.kind === "feedthrough")
  if (usb === undefined || usb.kind !== "fixed" || usb.item.kind !== "feedthrough") throw new Error("no USB-C feedthrough on the panel (spec decision 4)")
  expect({ mpn: usb.item.mpn, board: usb.item.boardRef, boardMpn: usb.item.boardMpn }).toEqual({ mpn: "NAUSBC-5G-FL10", board: "J19", boardMpn: "USB4085-GF-A" })
}

describe("the stack panel's inventory", () => {
  test("it holds exactly the controls board's panel items, the six control positions as pot/button groups, and the USB-C feedthrough", () => {
    specDemands(PANEL_INVENTORY, INPUTS)
    for (const p of PANEL_INVENTORY.filter((x) => x.kind === "fits")) {
      if (p.kind !== "fits") continue
      expect({ id: p.id, pot: p.fits.pot.mpn, button: p.fits.button.mpn }).toEqual({ id: p.id, pot: "PTV09A-6 B10K", button: "MB2011SS1G03" })
    }
    const ids = PANEL_INVENTORY.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test("each direct item carries its controls-board part's ref, MPN and footprint", () => {
    for (const d of PANEL_INVENTORY.flatMap(directItems)) {
      const c = INPUTS.controls.get(d.componentId)
      expect({ id: d.componentId, mpn: c?.part?.mpn, footprint: c?.part?.footprint, ref: INPUTS.designators[d.componentId] })
        .toEqual({ id: d.componentId, mpn: d.mpn, footprint: d.footprint, ref: d.ref })
    }
  })

  test("the feedthrough's lead length is the one its source states", () => {
    const usb = PANEL_INVENTORY.find((p) => p.id === "usb")
    if (usb?.kind !== "fixed" || usb.item.kind !== "feedthrough") throw new Error("no usb position")
    expect(usb.item.leadLength.value).toBe(100)
  })

  describe("negative controls", () => {
    test("removing the bulkhead fails the spec's demands", () => {
      const inputs = { ...INPUTS, feedthroughs: [] }
      expect(() => specDemands(panelInventory(inputs), inputs)).toThrow(/USB-C/)
    })

    test("giving the USB position the board's MPN is refused", () => {
      const f = INPUTS.feedthroughs[0]
      if (f === undefined) throw new Error("no feedthrough")
      expect(() => panelInventory({ ...INPUTS, feedthroughs: [{ ...f, mpn: f.benchMpn }] })).toThrow(/board part's MPN/)
    })

    test("a seventh control position whose parts the board does not carry is refused", () => {
      const pos = OFF_BOARD.find((i) => i.junction === "panel_jn_pos6")
      if (pos === undefined) throw new Error("no pos6")
      const rename = (f: OffBoardFit): OffBoardFit => ({ ...f, component: { ...f.component, id: f.component.id.replace("6", "7") } })
      const seventh = { junction: "panel_jn_pos7", fits: Object.fromEntries(Object.entries(pos.fits).map(([k, v]) => [k, rename(v)])) }
      expect(() => panelInventory({ ...INPUTS, offBoard: [...OFF_BOARD, seventh] })).toThrow(/in no fit/)
    })

    test("a part held by two positions is refused", () => {
      const dc = OFF_BOARD[0]
      if (dc === undefined) throw new Error("no off-board item")
      expect(() => panelInventory({ ...INPUTS, offBoard: [...OFF_BOARD, { ...dc, junction: "power_jn_9v_again" }] })).toThrow(/on two positions/)
    })

    test("a control position with one fit is refused", () => {
      const pos = OFF_BOARD.find((i) => i.junction === "panel_jn_pos1")
      const pot = pos?.fits["pot"]
      if (pos === undefined || pot === undefined) throw new Error("no pos1")
      const offBoard = OFF_BOARD.map((i) => (i === pos ? { ...pos, fits: { pot } } : i))
      expect(() => panelInventory({ ...INPUTS, offBoard })).toThrow(/exactly a pot and a button/)
    })
  })
})
