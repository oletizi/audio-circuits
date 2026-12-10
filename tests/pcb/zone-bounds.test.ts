/**
 * ZONE BOUNDS IN MILLIMETRES FROM AN EDGE, AND AN ENVELOPE STATED AS SIZE BOUNDS (h7 Seed bench board plan, Task 9).
 *
 * The bench board's outline is searched (CR-BENCH-OUTLINE-SEARCH): 108 mm on the panel side, its depth stepped from a
 * lower bound up to 406.4 mm. Its approved intent is resolved against every candidate size, so it can declare neither a
 * fixed `size_mm` (the resolver would refuse every other candidate) nor a zone whose edge is a fixed fraction when the
 * thing it bounds is a fixed distance from an edge (the Seed's plan is 51 mm in from the right edge at every depth, and a
 * fraction of the depth is not). These tests hold the two forms the resolver takes for that:
 *
 * - a zone given as `{ x0, y0, x1, y1 }`, each bound either a fraction (as the four-number form) or
 *   `{ from: <edge>, mm: <distance in from that edge> }`, the edge on the bound's own axis;
 * - `envelope.size_bounds_mm`, a minimum and/or maximum per side, checked against the board's outline, with
 *   `envelope.panel_edge` naming the compass edge that faces the panel.
 *
 * Every refusal names what is wrong; nothing is clamped or defaulted.
 */
import { expect, test } from "bun:test"
import { declaredEnvelopeSize, resolveIntentZones, type Bounds } from "../../tools/pcb/resolve-intent-zones.ts"
import { declaredSizeBounds, requireDeclaredSizeBounds, resolveZone } from "../../tools/pcb/zone-bounds.ts"

const B80: Bounds = { x0: 0, y0: 0, x1: 80, y1: 108 }
const B200: Bounds = { x0: 0, y0: 0, x1: 200, y1: 108 }
const SEEDLIKE = { x0: { from: "east", mm: 52.5 }, y0: 0.4, x1: 1, y1: 0.6 }

test("an edge-millimetre bound stays the same distance from its edge at every outline size", () => {
  expect(resolveZone(SEEDLIKE, B80, "z")).toEqual([27.5, 43.2, 80, 64.8])
  expect(resolveZone(SEEDLIKE, B200, "z")).toEqual([147.5, 43.2, 200, 64.8])
  expect(resolveZone({ x0: { from: "west", mm: 0 }, y0: { from: "north", mm: 10 }, x1: { from: "west", mm: 12 }, y1: { from: "south", mm: 10 } }, { x0: 5, y0: 5, x1: 85, y1: 113 }, "z")).toEqual([5, 15, 17, 103])
})

test("the four-fraction form resolves as before", () => {
  expect(resolveZone([0.25, 0, 0.5, 1], B80, "z")).toEqual([20, 0, 40, 108])
  expect(() => resolveZone([0, 0, 26.25, 1], B80, "z")).toThrow(/expected a fraction of the outline between 0 and 1, got 26\.25/)
  expect(() => resolveZone([0, 0, 1], B80, "z")).toThrow(/has 3 entries, expected four/)
})

test("an edge on the wrong axis is refused", () => {
  expect(() => resolveZone({ ...SEEDLIKE, x0: { from: "north", mm: 5 } }, B80, "z")).toThrow(/x0[\s\S]*"north"[\s\S]*west or east/)
  expect(() => resolveZone({ ...SEEDLIKE, y1: { from: "east", mm: 5 } }, B80, "z")).toThrow(/y1[\s\S]*"east"[\s\S]*north or south/)
})

test("a distance that is negative, not a number, or past the far edge is refused", () => {
  expect(() => resolveZone({ ...SEEDLIKE, x0: { from: "east", mm: -1 } }, B80, "z")).toThrow(/x0[\s\S]*-1/)
  expect(() => resolveZone({ ...SEEDLIKE, x0: { from: "east", mm: "52" } }, B80, "z")).toThrow(/x0[\s\S]*not a number/)
  expect(() => resolveZone({ ...SEEDLIKE, x0: { from: "east", mm: 90 } }, B80, "z")).toThrow(/x0[\s\S]*90 mm[\s\S]*80/)
})

test("a zone object with a missing or unknown key is refused", () => {
  expect(() => resolveZone({ x0: 0, y0: 0, x1: 1 }, B80, "z")).toThrow(/y1/)
  expect(() => resolveZone({ ...SEEDLIKE, w: 3 }, B80, "z")).toThrow(/unknown key[\s\S]*w/)
  expect(() => resolveZone({ ...SEEDLIKE, x0: { from: "east", mm: 5, why: "x" } }, B80, "z")).toThrow(/x0[\s\S]*from[\s\S]*mm/)
})

test("a zone that resolves empty or inverted at a size is refused at that size, naming it", () => {
  const z = { x0: { from: "west", mm: 50 }, y0: 0, x1: { from: "east", mm: 40 }, y1: 1 }
  expect(resolveZone(z, B200, "z")).toEqual([50, 0, 160, 108])
  expect(() => resolveZone(z, B80, "z")).toThrow(/empty or inverted[\s\S]*80/)
})

test("resolveIntentZones takes the object form beside the four-fraction form", () => {
  const intent = {
    blocks: [{ name: "seed", refs: ["J1"] }, { name: "left", refs: ["R1"] }],
    edge_connectors: [],
    context: { outline_derivation: { zones: { seed: SEEDLIKE, left: [0, 0, 0.25, 1] } } },
  }
  const blocks = resolveIntentZones(intent, B200, "intent")["blocks"]
  expect(blocks).toEqual([
    { name: "seed", refs: ["J1"], zone: [147.5, 43.2, 200, 64.8] },
    { name: "left", refs: ["R1"], zone: [0, 0, 50, 108] },
  ])
})

const BOUNDED = { size_bounds_mm: { width: { max: 406.4 }, height: { min: 108, max: 108 } }, panel_edge: "west", why: "the reason" }

test("an envelope of size bounds declares no fixed size and holds the outline to its bounds", () => {
  const intent = { envelope: BOUNDED }
  expect(declaredEnvelopeSize(intent, "intent")).toBeUndefined()
  expect(declaredSizeBounds(intent, "intent")).toEqual({ width: { max: 406.4 }, height: { min: 108, max: 108 }, panelEdge: "west" })
  expect(requireDeclaredSizeBounds(intent, B80, "intent", "board")).toEqual({ width: { max: 406.4 }, height: { min: 108, max: 108 }, panelEdge: "west" })
  expect(requireDeclaredSizeBounds(intent, { x0: 0, y0: 0, x1: 406.4, y1: 108 }, "intent", "board")?.panelEdge).toBe("west")
  expect(() => requireDeclaredSizeBounds(intent, { x0: 0, y0: 0, x1: 410, y1: 108 }, "intent", "board")).toThrow(/width 410\.000[\s\S]*406\.4/)
  expect(() => requireDeclaredSizeBounds(intent, { x0: 0, y0: 0, x1: 80, y1: 110 }, "intent", "board")).toThrow(/height 110\.000[\s\S]*108/)
  expect(requireDeclaredSizeBounds({ envelope: { size_mm: [80, 108] } }, B80, "intent", "board")).toBeUndefined()
})

test("a malformed size-bounds envelope is refused", () => {
  expect(() => declaredEnvelopeSize({ envelope: { ...BOUNDED, size_mm: [80, 108] } }, "intent")).toThrow(/size_bounds_mm[\s\S]*size_mm/)
  expect(() => declaredSizeBounds({ envelope: { ...BOUNDED, size_bounds_mm: { width: {}, height: { max: 108 } } } }, "intent")).toThrow(/width[\s\S]*neither min nor max/)
  expect(() => declaredSizeBounds({ envelope: { ...BOUNDED, size_bounds_mm: { width: { max: -1 }, height: { max: 108 } } } }, "intent")).toThrow(/width\.max/)
  expect(() => declaredSizeBounds({ envelope: { ...BOUNDED, size_bounds_mm: { width: { min: 50, max: 40 }, height: { max: 108 } } } }, "intent")).toThrow(/min 50[\s\S]*max 40/)
  expect(() => declaredSizeBounds({ envelope: { ...BOUNDED, size_bounds_mm: { depth: { max: 1 }, height: { max: 108 } } } }, "intent")).toThrow(/depth/)
  expect(() => declaredSizeBounds({ envelope: { ...BOUNDED, panel_edge: "front" } }, "intent")).toThrow(/panel_edge[\s\S]*front/)
})
