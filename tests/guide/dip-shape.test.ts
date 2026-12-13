import { test, expect } from "bun:test"
import type { Part } from "../../tools/guide/dump.ts"
import { bodyFor, type PlacedPin } from "../../tools/guide/part-shapes.ts"

/**
 * `bodyFor` had no `DIP<n>` branch, so building the packet for the one board
 * the owner has had fabricated refused outright: `make -C boards/pt2399-core
 * guide` stopped with `no drawing for VeroRoute part type "DIP16" (part U1)`
 * and wrote no PDF. `SIP<n>` was there for the transistor-preamp headers, but
 * no board here carried a DIP until pt2399-core's PT2399.
 *
 * The pin layout below is U1's, read off `tests/fixtures/stripboard/pt2399-core.dump`
 * rather than invented: `PART U1 DIP16 PT2399 AT 7,19`, pins 1-8 along row 19 at
 * columns 7 to 14, pins 9-16 back along row 22. Three pitches between the rows
 * is the 0.3" DIP row spacing.
 */

const PITCH_PX = 10
const COL0 = 70
const ROW_TOP = 190
const ROW_BOTTOM = 220

/** U1's sixteen pins, in the dump's own order and positions. */
function dip16Pins(): readonly PlacedPin[] {
  const placed: PlacedPin[] = []
  for (let i = 0; i < 8; i++) {
    placed.push({ pin: { pin: String(i + 1), row: 19, col: 7 + i }, at: { x: COL0 + i * PITCH_PX, y: ROW_TOP } })
  }
  for (let i = 0; i < 8; i++) {
    placed.push({
      pin: { pin: String(9 + i), row: 22, col: 14 - i },
      at: { x: COL0 + (7 - i) * PITCH_PX, y: ROW_BOTTOM },
    })
  }
  return placed
}

function dipPart(type: string): Part {
  return { ref: "U1", type, value: "PT2399", placement: { row: 19, col: 7 }, span: 4, direction: undefined }
}

test("a DIP draws instead of refusing the whole packet", () => {
  expect(() => bodyFor(dipPart("DIP16"), dip16Pins())).not.toThrow()
})

test("the pin count in the type is the pin count the drawing requires", () => {
  // The number in DIP<n> is the pin count, not a lead span - importStringFor
  // emits no span digit for a DIP - so a dump placing a different number of
  // pins is a disagreement to refuse, naming both figures.
  expect(() => bodyFor(dipPart("DIP14"), dip16Pins())).toThrow(
    /part U1 \(DIP14\) should have 14 pins but the dump places 16/,
  )
  expect(() => bodyFor(dipPart("DIP16"), dip16Pins().slice(0, 15))).toThrow(
    /part U1 \(DIP16\) should have 16 pins but the dump places 15/,
  )
})

test("other DIP widths draw, so the branch is not pinned to the one part on one board", () => {
  const eight = dip16Pins()
    .filter((p) => Number(p.pin.pin) <= 4 || Number(p.pin.pin) >= 13)
    .map((p, i) => ({ pin: { ...p.pin, pin: String(i + 1) }, at: p.at }))
  expect(eight.length).toBe(8)
  expect(() => bodyFor(dipPart("DIP8"), eight)).not.toThrow()
})

test("a DIP is a box over both pin rows with pin 1 marked, and carries no polarity", () => {
  const body = bodyFor(dipPart("DIP16"), dip16Pins())
  expect(body.outline).toContain("<rect")
  // The one mark is pin 1's square. The package's keying notch is a feature of
  // the moulding, which this rectangle is not - see the branch's comment.
  expect(body.marks.length).toBe(1)
  expect(body.polarity).toBeUndefined()
  // Both rows are inside the body, so the box cannot be drawn around one row.
  expect(body.extent.minY).toBeLessThan(ROW_TOP)
  expect(body.extent.maxY).toBeGreaterThan(ROW_BOTTOM)
  expect(body.extent.minX).toBeLessThan(COL0)
  expect(body.extent.maxX).toBeGreaterThan(COL0 + 7 * PITCH_PX)
  // A 16-pin DIP is wider than it is tall; a box around one row or around a
  // transposed pin field would not be.
  expect(body.extent.maxX - body.extent.minX).toBeGreaterThan(body.extent.maxY - body.extent.minY)
})

test("an unknown package still refuses, so the new branch did not widen into a catch-all", () => {
  expect(() => bodyFor(dipPart("QFN16"), dip16Pins())).toThrow(/no drawing for VeroRoute part type "QFN16"/)
  // DIP with no pin count is not a DIP<n>, and must not fall through to the box.
  expect(() => bodyFor(dipPart("DIP"), dip16Pins())).toThrow(/no drawing for VeroRoute part type "DIP"/)
})
