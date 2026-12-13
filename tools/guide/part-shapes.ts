import { REBUILD_PINNED_FORK, type Part, type Pin } from "./dump.ts"
import { INK, PAPER, PITCH, WIRE_WIDTH, boxAround, circle, fmt, line, polygon, type Box, type Point } from "./svg.ts"

/**
 * Part outlines by VeroRoute part type, each at the centroid of the part's
 * actual pin holes (from the dump's PIN lines, never from SPAN). Every type
 * found on a board must be mapped here explicitly: an unmapped type refuses
 * rather than being drawn as some generic shape.
 */

const PIN1_MARK = 7

/** An electrolytic's VeroRoute type: CAP_ELECTRO_<diameter in mils>. */
const ELECTROLYTIC_TYPE = /^CAP_ELECTRO_(\d+)$/

/**
 * A ceramic disc capacitor's VeroRoute type, with or without the lead-span
 * digit a fresh import carries: `--dump-board` prints the bare `CAP_CERAMIC`
 * (see `tests/fixtures/pt2399-core-board.dump` and
 * `tests/fixtures/stripboard/pt2399-core.dump`), while
 * `lib/kicad/import-string.ts:247` emits `CAP_CERAMIC${gridSteps(...)}` -
 * e.g. `CAP_CERAMIC1` - the same `<name><span>` convention as `RESISTOR<n>`.
 * Both spellings draw, for the same reason `FILM_CAPACITOR_TYPE` below covers
 * two spellings of its own.
 */
const CERAMIC_CAPACITOR_TYPE = /^CAP_CERAMIC\d*$/

/**
 * A film capacitor's VeroRoute type, with or without the lead-span digit a
 * fresh import carries: `--dump-board` prints the bare `CAP_FILM` /
 * `CAP_FILM_WIDE` the fork's `CompTypes.h` aliases (see
 * `tests/fixtures/stripboard/pultec-low-boost-frozen.dump`), while
 * `lib/kicad/import-string.ts`'s `FILM_CAPACITOR_IMPORT_STRINGS` emits the
 * same two names suffixed with the span the import carried in, e.g.
 * `CAP_FILM2` and `CAP_FILM_WIDE2` - the same `<name><span>` convention as
 * `RESISTOR<n>` and `CAP_CERAMIC<n>` above. Both spellings get the same
 * drawing (see the comment at their use below), so one pattern covers both.
 */
const FILM_CAPACITOR_TYPE = /^CAP_FILM(_WIDE)?\d*$/

/**
 * The electrolytic polarity rule, in one place for the images and the
 * checklist: a CAP_ELECTRO_<n> part's pin 1 is its + lead.
 */
export const ELECTROLYTIC_PLUS_PIN = "1"
const ELECTROLYTIC_MINUS_PIN = "2"

export function isElectrolytic(type: string): boolean {
  return ELECTROLYTIC_TYPE.test(type)
}

export interface PlacedPin {
  readonly pin: Pin
  readonly at: Point
}

/** A drawn body: its outline, where a label could go on it, and what a label there must avoid. */
export interface Body {
  readonly outline: string
  readonly extent: Box
  readonly centre: Point
  /** Where a label may sit on the body; undefined when it never fits. */
  readonly labelArea: Box | undefined
  /** Marks drawn over the body (the pin 1 square). */
  readonly marks: readonly string[]
  /**
   * A polarised part's + lead: its hole, and the direction pointing away
   * from the body along that lead. The + mark is placed beside that hole by
   * `render-parts.ts`, where it can see what else is drawn nearby.
   */
  readonly polarity: { readonly hole: Point; readonly away: Point } | undefined
}

function centroid(points: readonly Point[]): Point {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 })
  return { x: sum.x / points.length, y: sum.y / points.length }
}

function pinNamed(part: Part, pins: readonly PlacedPin[], name: string): PlacedPin {
  const found = pins.find((p) => p.pin.pin === name)
  if (found === undefined) {
    throw new Error(
      `part ${part.ref} (${part.type}) has no pin ${name} in the dump; its pins are ` +
        `${pins.map((p) => p.pin.pin).join(", ")}. Its drawing needs pin ${name} to orient the body: ` +
        "give the part a footprint whose pins are numbered from 1 in VeroRoute, or if the type's numbering " +
        "really differs, teach its shape in tools/guide/part-shapes.ts that numbering.",
    )
  }
  return found
}

function expectPinCount(part: Part, pins: readonly PlacedPin[], count: number): void {
  if (pins.length !== count) {
    throw new Error(
      `part ${part.ref} (${part.type}) should have ${count} pins but the dump places ${pins.length}. ` +
        "Fix the part's footprint in the .vrt so it matches its type, or, if this type legitimately has " +
        "that many pins, give it its own shape in tools/guide/part-shapes.ts.",
    )
  }
}

function unit(from: Point, to: Point, part: Part): Point {
  const len = Math.hypot(to.x - from.x, to.y - from.y)
  if (len === 0) {
    throw new Error(
      `part ${part.ref} (${part.type}) has two pins on the same hole, so the dump's PIN lines are inconsistent. ` +
        `First ${REBUILD_PINNED_FORK}; if it persists, the fork's PIN reporting has a bug to fix there.`,
    )
  }
  return { x: (to.x - from.x) / len, y: (to.y - from.y) / len }
}

export function pin1Square(at: Point): string {
  const h = PIN1_MARK / 2
  return (
    `<rect class="pin1" x="${fmt(at.x - h)}" y="${fmt(at.y - h)}" width="${PIN1_MARK}" height="${PIN1_MARK}" ` +
    `fill="none" stroke="${INK}" stroke-width="1.2"/>`
  )
}

/**
 * A standing (upright) resistor, its pins one hole apart: the usual
 * stripboard mark, a circle over the hole its body stands on (pin 1 here),
 * with the folded-back lead running to the other hole. Deliberately round,
 * so it can never be read as a checkbox.
 */
function standingResistorBody(a: Point): Body {
  const r = PITCH * 0.42
  return {
    outline: circle(a, r, { fill: PAPER, stroke: INK, width: 1.6, cls: "part-body" }),
    extent: boxAround([a], r),
    centre: a,
    labelArea: undefined,
    marks: [],
    polarity: undefined,
  }
}

/**
 * An axial resistor: a rectangle between its pins, shorter than the pin gap
 * so the leads show. Pins one hole apart mean it stands upright; see
 * `standingResistorBody`.
 */
function resistorBody(part: Part, pins: readonly PlacedPin[]): Body {
  expectPinCount(part, pins, 2)
  const a = pinNamed(part, pins, "1").at
  const b = pinNamed(part, pins, "2").at
  const c = centroid([a, b])
  const dist = Math.hypot(b.x - a.x, b.y - a.y)
  const u = unit(a, b, part)
  if (dist < PITCH * 1.5) {
    return standingResistorBody(a)
  }
  const v = { x: -u.y, y: u.x }
  const halfL = Math.min(Math.max(dist - PITCH * 0.9, PITCH * 1.1), PITCH * 3.2) / 2
  const halfW = PITCH * 0.28
  const corner = (sl: number, sw: number): Point => ({ x: c.x + u.x * sl + v.x * sw, y: c.y + u.y * sl + v.y * sw })
  const corners = [corner(-halfL, -halfW), corner(halfL, -halfW), corner(halfL, halfW), corner(-halfL, halfW)]
  const horizontal = Math.abs(u.x) > 0.99
  return {
    outline: polygon(corners, { width: 1.4, cls: "part-body" }),
    extent: boxAround(corners, 0),
    centre: c,
    labelArea: horizontal ? { minX: c.x - halfL + 1, maxX: c.x + halfL - 1, minY: c.y - halfW, maxY: c.y + halfW } : undefined,
    marks: [],
    polarity: undefined,
  }
}

/**
 * An electrolytic: a circle of its type's diameter (CAP_ELECTRO_300 is 300
 * mil), with pin 1 as its + lead. The + is marked at pin 1's hole rather
 * than on the body, so it shows where the + lead goes however far that lead
 * is stretched.
 */
function electrolyticBody(part: Part, pins: readonly PlacedPin[], diameterMils: number): Body {
  expectPinCount(part, pins, 2)
  const plus = pinNamed(part, pins, ELECTROLYTIC_PLUS_PIN).at
  const minus = pinNamed(part, pins, ELECTROLYTIC_MINUS_PIN).at
  const c = centroid([plus, minus])
  const r = (diameterMils / 100) * (PITCH / 2)
  const inner = r * 0.72
  return {
    outline: circle(c, r, { fill: PAPER, stroke: INK, width: 1.4, cls: "part-body" }),
    extent: boxAround([c], r),
    centre: c,
    labelArea: { minX: c.x - inner, maxX: c.x + inner, minY: c.y - inner, maxY: c.y + inner },
    marks: [],
    polarity: { hole: plus, away: unit(c, plus, part) },
  }
}

/**
 * A TO-92 seen from above: a D whose flat face lies along the pin row. The
 * flat faces the side from which pin 1 is on the left (the usual TO-92
 * numbering, as on the 2N3904's datasheet). Pin 1 is also marked.
 */
function to92Body(part: Part, pins: readonly PlacedPin[]): Body {
  expectPinCount(part, pins, 3)
  const p1 = pinNamed(part, pins, "1").at
  const p3 = pinNamed(part, pins, "3").at
  const c = centroid(pins.map((p) => p.at))
  const d = unit(p1, p3, part)
  const n = { x: -d.y, y: d.x }
  // About 2 pitches (0.2") across, a TO-92's real width, with the outer
  // pins just inside the flat's ends.
  const R = PITCH * 1.1
  const base = { x: c.x + n.x * PITCH * 0.25, y: c.y + n.y * PITCH * 0.25 }
  const from = { x: base.x + d.x * R, y: base.y + d.y * R }
  const to = { x: base.x - d.x * R, y: base.y - d.y * R }
  const apex = { x: base.x - n.x * R, y: base.y - n.y * R }
  const path =
    `<path class="part-body" d="M ${fmt(from.x)} ${fmt(from.y)} A ${fmt(R)} ${fmt(R)} 0 0 0 ${fmt(to.x)} ${fmt(to.y)} Z" ` +
    `fill="${PAPER}" stroke="${INK}" stroke-width="1.4"/>`
  const bulge = { x: base.x - n.x * R * 0.55, y: base.y - n.y * R * 0.55 }
  const flatAcross = Math.abs(d.x) > 0.99
  const corners = [from, to, { x: apex.x + d.x * R, y: apex.y + d.y * R }, { x: apex.x - d.x * R, y: apex.y - d.y * R }]
  return {
    outline: path,
    extent: boxAround(corners, 0),
    centre: c,
    labelArea: flatAcross ? { minX: bulge.x - R * 0.8, maxX: bulge.x + R * 0.8, minY: bulge.y - 5, maxY: bulge.y + 5 } : undefined,
    marks: [pin1Square(p1)],
    polarity: undefined,
  }
}

/**
 * A LANDING PAD: a ring around the one hole an off-board wire is soldered to.
 *
 * **IT IS NOT DISPATCHED BY `bodyFor` AND THAT IS DELIBERATE.** A pad has no
 * VeroRoute part type - it is a `PAD` line, not a `PART` line - so there is no
 * type for `bodyFor` to branch on, and a branch for one would be a predicate
 * nothing can reach. `./render-parts.ts` calls this directly, from the pads
 * `./pads.ts` reads.
 *
 * **THE RING IS NOT A CLAIM ABOUT A BODY, because a pad has none.** The owner
 * settled what one is: *"yeah - a single pad has no orientation. It's just a
 * place to solder an off-board wire or a test point to."* So nothing is drawn
 * over the hole - it stays visible, since the hole IS the feature - and the ring
 * is a target around it, sized larger than the pin dot `./render-parts.ts` puts
 * in it so the two read as one mark rather than two. It is round for the reason
 * `standingResistorBody` is round: a square here could be read as a checkbox to
 * tick.
 */
export function padBody(at: Point): Body {
  const r = PITCH * 0.34
  return {
    outline: circle(at, r, { fill: "none", stroke: INK, width: 1.6, cls: "pad-body" }),
    extent: boxAround([at], r),
    centre: at,
    // NOTHING FITS INSIDE ONE HOLE'S RING, so the tag goes beside it - which is
    // what `labelArea: undefined` asks `./render-parts.ts` for.
    labelArea: undefined,
    marks: [],
    polarity: undefined,
  }
}

/**
 * A PART THAT IS A WIRE LINK: the line a builder actually solders between its
 * two holes, drawn exactly as `render-board.ts`'s `drawWires` draws a
 * W-numbered wire.
 *
 * **IT IS NOT DISPATCHED BY `bodyFor`, FOR `padBody`'s REASON.** Which parts
 * are wire links is a fact about the CIRCUIT - a pot section resolved to 0 Ω -
 * and `bodyFor` branches on the VeroRoute part type, which is `RESISTOR` here
 * and says nothing about the value. `./render-parts.ts` calls this directly for
 * the refs its caller names (`./wire-links.ts`), the same division as a pad's.
 *
 * **WHY THE RESISTOR OUTLINE HAD TO GO, in the owner's words (2026-10-18):**
 * *"I am likely to question the validity of a perfboard layout that specifies 0
 * ohm resistors ... in a perfboard context, they raise eyebrows."* A rectangle
 * with `0R` printed beside it is that layout specifying one, so fixing the
 * checklist row and leaving this picture alone would have fixed the half that
 * was easy to find (`docs/known-gaps.md`'s G55).
 *
 * **NO `labelArea`:** nothing may be printed ON this line, both because there is
 * no body to print it on and because a tag over the wire would hide the one mark
 * that says it is a wire. `render-parts.ts` puts the tag beside it, as it does
 * for a standing resistor and a pad.
 */
export function wireLinkBody(part: Part, pins: readonly PlacedPin[]): Body {
  expectPinCount(part, pins, 2)
  const a = pinNamed(part, pins, "1").at
  const b = pinNamed(part, pins, "2").at
  // Refuses two pins in one hole, exactly as `resistorBody` does through the
  // same helper: a zero-length wire cannot be drawn and would not be solderable.
  unit(a, b, part)
  return {
    outline: line(a, b, { width: WIRE_WIDTH, cls: "wire", data: { ref: part.ref } }),
    extent: boxAround([a, b], WIRE_WIDTH),
    centre: centroid([a, b]),
    labelArea: undefined,
    marks: [],
    polarity: undefined,
  }
}

/** A trim-pot or pin header: a box around its pins, pin 1 marked. */
function boxBody(part: Part, pins: readonly PlacedPin[]): Body {
  const p1 = pinNamed(part, pins, "1").at
  const extent = boxAround(
    pins.map((p) => p.at),
    PITCH * 0.45,
  )
  return {
    outline:
      `<rect class="part-body" x="${fmt(extent.minX)}" y="${fmt(extent.minY)}" width="${fmt(extent.maxX - extent.minX)}" ` +
      `height="${fmt(extent.maxY - extent.minY)}" fill="${PAPER}" stroke="${INK}" stroke-width="1.4"/>`,
    extent,
    centre: { x: (extent.minX + extent.maxX) / 2, y: (extent.minY + extent.maxY) / 2 },
    labelArea: extent,
    marks: [pin1Square(p1)],
    polarity: undefined,
  }
}

/** The body for a part of one of the VeroRoute types seen on real boards; any other type refuses. */
export function bodyFor(part: Part, pins: readonly PlacedPin[]): Body {
  if (/^RESISTOR\d*$/.test(part.type)) {
    return resistorBody(part, pins)
  }
  const electrolytic = ELECTROLYTIC_TYPE.exec(part.type)
  if (electrolytic !== null) {
    return electrolyticBody(part, pins, Number(electrolytic[1]))
  }
  if (part.type === "TO92") {
    return to92Body(part, pins)
  }
  const sip = /^SIP(\d+)$/.exec(part.type)
  if (sip !== null) {
    expectPinCount(part, pins, Number(sip[1]))
    return boxBody(part, pins)
  }
  // A DIP PACKAGE - two pin rows, a box around both. `lib/kicad/import-string.ts`
  // maps `DIP-<pins>_*` to `DIP<pins>` with no span digit, so unlike `RESISTOR<n>`
  // and `CAP_CERAMIC<n>` the pin count is the only number in the type and the
  // pattern reads it as the count rather than as a span.
  //
  // **THIS BRANCH WAS MISSING AND IT STOPPED THE ONE BOARD THE OWNER HAS HAD
  // FABRICATED.** `SIP<n>` was written for the transistor-preamp headers and the
  // Pultec branches below for those five boards; no board in this repository
  // carried a DIP until pt2399-core's PT2399, and `make -C boards/pt2399-core
  // guide` refused the whole packet with `no drawing for VeroRoute part type
  // "DIP16" (part U1)`. The type was already in the physical model - it is in
  // `tests/fixtures/stripboard/pt2399-core.dump` and
  // `tests/fixtures/pt2399-core-board.dump`, and `importStringFor` has emitted it
  // since it learned `DIP-` - so this was the rendering layer failing to draw a
  // shape the model already names, the same division the film-capacitor comment
  // below records.
  //
  // **A BOX AROUND THE PINS IS NOT A CLAIM ABOUT THE BODY'S DIMENSIONS**, for the
  // reason the ceramic and film branches give. A DIP-16's moulding is narrower
  // than its 0.3" row spacing, so this rectangle is wider than the real package;
  // it says where the holes are, not how big the part is.
  //
  // **AND THE NOTCH IS DELIBERATELY NOT DRAWN.** A real DIP is keyed by a notch
  // at the pin-1 end, and that is the feature a builder orients the chip or its
  // socket by - but it is a feature of the BODY, and the body is not what is
  // drawn here. `pin1Square` marks which hole is pin 1, which is the same fact
  // stated about the thing this drawing is actually about. Drawing a notch on a
  // rectangle that is not the moulding would be decorating a box into a body.
  const dip = /^DIP(\d+)$/.exec(part.type)
  if (dip !== null) {
    expectPinCount(part, pins, Number(dip[1]))
    return boxBody(part, pins)
  }
  if (part.type === "TRIM_FLAT") {
    expectPinCount(part, pins, 3)
    return boxBody(part, pins)
  }
  // A CERAMIC CAPACITOR: a box around its pins, same shape and same reasoning
  // as the film branch below. **A BOX AROUND THE PINS IS NOT A CLAIM ABOUT THE
  // BODY'S DIMENSIONS** - it says where the part's holes are and that something
  // non-polarised sits over them, nothing more.
  //
  // THIS COMMENT ARGUED THE OPPOSITE WAY UNTIL 2026-12-12 and the argument got
  // better, not worse. It said a disc's body is round, that no body dimension
  // for the part fitted was recorded anywhere, and that drawing a disc from
  // memory would be the guess `lib/kicad/lead-span.ts`'s `UNSOURCED` entry for
  // `Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm` refused. That entry is gone,
  // and what replaced it says the part fitted is not a disc at all: it is a
  // Vishay K-series radial-leaded MLCC, a rectangular dipped block (size 15, Wb
  // 4.0 x H 4.0 x T 2.6mm), and `lib/kicad/lead-span-mlcc.ts` has the reasoning.
  // So a box is now the closer shape rather than the agnostic one - and it is
  // still drawn around the PINS, because the pin field is what this renderer
  // knows per part and a body dimension would have to be looked up per value.
  if (CERAMIC_CAPACITOR_TYPE.test(part.type)) {
    expectPinCount(part, pins, 2)
    return boxBody(part, pins)
  }
  // THE PULTEC TYPES, AND THIS RENDERER HAD NEVER DRAWN A PULTEC BOARD. Its
  // shapes were written for the transistor-preamp boards - TO92, electrolytics,
  // trim pots, headers - and the five Pultec layouts carry CAP_FILM,
  // CAP_FILM_WIDE and BLOCK_200MIL3, three of the four types on
  // `tests/fixtures/stripboard/pultec-low-boost-frozen.dump`. So "look at the
  // output, not only the tests" was unavailable for exactly the boards this
  // repository is named for, and the gap surfaced only when someone asked to
  // SEE one.
  //
  // **A BOX AROUND THE PINS IS NOT A CLAIM ABOUT THE BODY'S DIMENSIONS.** A film
  // cap's real body is wider than its lead span and a WIDE one wider still, but
  // no body dimension for either is recorded anywhere in this repository, and
  // drawing one from memory is the guess `lib/kicad/lead-span.ts` refuses for
  // the same parts. The box is the honest drawing: it says where the part's
  // holes are and that something non-polarised sits over them. If a body
  // dimension is ever sourced, this is where it belongs.
  //
  // THE MATCH IS WIDER THAN THE BARE NAME FOR THE SAME REASON RESISTOR<n> IS A
  // PATTERN AND NOT A LIST: `lib/kicad/import-string.ts` maps the Pultec rect
  // capacitors to `CAP_FILM2` and `CAP_FILM_WIDE2` (its span-suffixed import
  // string, not the `--dump-board` spelling), and a renderer that only knew the
  // bare names refused those with "no drawing for VeroRoute part type
  // CAP_FILM2" - the rendering layer failing to read a shape the physical model
  // already names, rather than the physical model being wrong. Fixing that here
  // is the point: `importStringFor` in `lib/kicad/import-string.ts` is
  // untouched, because the import string IS part of the physical model and
  // changing it to suit the drawing would turn a presentation bug into an
  // electrical-model change.
  if (FILM_CAPACITOR_TYPE.test(part.type)) {
    expectPinCount(part, pins, 2)
    return boxBody(part, pins)
  }
  const block = /^BLOCK_(?:100|200)MIL(\d+)$/.exec(part.type)
  if (block !== null) {
    expectPinCount(part, pins, Number(block[1]))
    return boxBody(part, pins)
  }
  throw new Error(
    `no drawing for VeroRoute part type "${part.type}" (part ${part.ref}); ` +
      "add a shape for that type to tools/guide/part-shapes.ts",
  )
}
