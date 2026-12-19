/**
 * THE I/O BOARD'S OWN ZONE-FIT CHECKS (the owner's G374 and G375), split out of
 * integration/circuits/h7-seed-stack-zone-fit.test.ts at 500 lines; the packing is ./h7-seed-stack-zone-fit-support.ts,
 * described in that file's header. The generic check there packs every io zone too; these state the shapes the two
 * decisions depend on, each with a negative control.
 */
import { describe, expect, test } from "bun:test"
import { partCourtyard } from "../../circuits/h7-seed-stack/layout/anchors.ts"
import { CHECK_GAP, intentOf, loadBoard, pack, type Zone } from "./h7-seed-stack-zone-fit-support.ts"

/** J39, the digital socket, is part 2 of the bus header (anchors.ts partCourtyard). */
const J39 = 2

/**
 * G374 (docs/known-gaps.md; diag372.md part B): io's C87 has its own exclusive block, usb_shield_cap, the pocket south of
 * J39, and the usb zone ends at the pocket's north edge, J39's courtyard's south edge (y 83.78). The generic check above
 * packs both zones; this one states the shape the decision depends on, and its negative control shows the pocket is the
 * only place in the old usb zone C87 fits: put back into the usb zone as it now stands, C87 is left unplaced.
 */
describe("G374: io's C87 alone in the pocket south of J39, and the usb zone without it", () => {
  test("usb_shield_cap holds C87 alone, at J39's courtyard's south edge, and packs; the usb zone packs the other USB parts", () => {
    const b = loadBoard("io", intentOf("io"))
    const pocket = b.zones.find((z) => z.name === "usb_shield_cap")
    const usb = b.zones.find((z) => z.name === "usb")
    if (pocket === undefined || usb === undefined) throw new Error("io has no usb_shield_cap or no usb zone")
    const [, , , j39South] = partCourtyard(J39)
    expect(j39South).toBe(83.78)
    expect(pocket.rect).toEqual({ x0: 42.32, y0: j39South, x1: 65, y1: 100 })
    expect(usb.rect).toEqual({ x0: 42.32, y0: 22, x1: 65, y1: j39South })
    expect(pocket.refs).toEqual(["C87"])
    expect(usb.refs).not.toContain("C87")
    expect(pack(pocket, b, CHECK_GAP)).toEqual([])
    expect(pack(usb, b, CHECK_GAP)).toEqual([])
  }, 120_000)

  test("NEGATIVE CONTROL: C87 moved back into the usb zone as it now stands (south edge 83.78) is left unplaced", () => {
    const b = loadBoard("io", intentOf("io"))
    const usb = b.zones.find((z) => z.name === "usb")
    if (usb === undefined) throw new Error("io has no usb zone")
    const without = b.zones.filter((z) => z.name !== "usb_shield_cap")
    const withC87: Zone = { ...usb, refs: [...usb.refs, "C87"] }
    expect(pack(withC87, { ...b, zones: without.map((z) => (z.name === "usb" ? withC87 : z)) }, CHECK_GAP)).toContain("C87")
  }, 120_000)
})

/**
 * G375 (docs/known-gaps.md; g374-scratch.md): io's U19 and C86 in a zone of their own, midi_in_opto, at the north end of
 * midi_in and at most 17.14 deep (G375: H - 7.14 <= 10, so C86 cannot stand more than 10 from U19 anywhere in it); D12,
 * R128 and R129 in the touching rest of midi_in. NEGATIVE CONTROL: the pair's zone cut to 11.0 deep, below the 11.37 the
 * two need (8.12 + 0.25 + 3.0), does not pack them.
 */
describe("G375: io's U19 and C86 alone in midi_in_opto, at most 17.14 deep; the rest of midi_in holds D12 R128 R129", () => {
  test("midi_in_opto is [0, 50.42, 10, 67.56] with U19 and C86 and packs; midi_in is [0, 67.56, 10, 100] and packs", () => {
    const b = loadBoard("io", intentOf("io"))
    const pair = b.zones.find((z) => z.name === "midi_in_opto")
    const rest = b.zones.find((z) => z.name === "midi_in")
    if (pair === undefined || rest === undefined) throw new Error("io has no midi_in_opto or no midi_in zone")
    expect(pair.rect).toEqual({ x0: 0, y0: 50.42, x1: 10, y1: 67.56 })
    expect(pair.rect.y1 - pair.rect.y0 - 7.14).toBeLessThanOrEqual(10 + 1e-9)
    expect(rest.rect).toEqual({ x0: 0, y0: 67.56, x1: 10, y1: 100 })
    expect([...pair.refs].sort()).toEqual(["C86", "U19"])
    expect([...rest.refs].sort()).toEqual(["D12", "R128", "R129"])
    expect(pack(pair, b, CHECK_GAP)).toEqual([])
    expect(pack(rest, b, CHECK_GAP)).toEqual([])
  }, 120_000)

  test("NEGATIVE CONTROL: midi_in_opto cut to 11.0 deep, below the pair's 11.37, does not pack U19 and C86", () => {
    const b = loadBoard("io", intentOf("io"))
    const pair = b.zones.find((z) => z.name === "midi_in_opto")
    if (pair === undefined) throw new Error("io has no midi_in_opto zone")
    const cut: Zone = { ...pair, rect: { ...pair.rect, y1: pair.rect.y0 + 11.0 } }
    expect(pack(cut, { ...b, zones: b.zones.map((z) => (z.name === "midi_in_opto" ? cut : z)) }, CHECK_GAP).length).toBeGreaterThan(0)
  }, 120_000)
})
