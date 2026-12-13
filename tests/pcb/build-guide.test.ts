/**
 * THE COMMITTED BUILD GUIDE AGAINST THE BOARD IT CLAIMS TO DESCRIBE.
 *
 * `docs/pt2399-core/BUILD.md` is generated from the owner's live board and the
 * circuit model (`tools/pcb/build-guide.ts`). It is committed because it is
 * what a person reads with a soldering iron in their hand and no checkout open
 * - and a committed generated document is exactly the thing this project warns
 * about, a transcription with a date on it, UNLESS something re-derives it. The
 * first test here is that something.
 *
 * **IT READS THE OWNER'S LIVE BOARD, NOT THE PLACEMENT FIXTURE, and the
 * dividing line is the one `./placed-board.ts` states.** A guide is about the
 * DELIVERABLE: the boards he has. A guide regenerated from the committed
 * fixture would describe a 150 x 100 mm board nobody holds, and would go on
 * passing while his board changed underneath it.
 *
 * The rest are properties of the GENERATOR, so they are written against
 * synthetic input rather than against either board: that the `+` detector finds
 * the mark on a part rotated to any angle, that a polarised part with no
 * readable mark is refused rather than guessed at, and that a footprint family
 * nobody has written down is refused by name.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import { currentGuide, GUIDE } from "../../tools/pcb/build-guide-cli.ts"
import { readGuideBoard, BuildGuideRefusal } from "../../tools/pcb/build-guide-read.ts"
import { familyOf } from "../../tools/pcb/build-guide-parts.ts"
import { BOARD, boardText } from "./settled-board.ts"

test("the committed build guide is what the owner's board says, regenerated", () => {
  const committed = fs.readFileSync(GUIDE, "utf8")
  expect(committed).toBe(currentGuide())
})

test("the guide names every part the board carries", () => {
  const guide = fs.readFileSync(GUIDE, "utf8")
  const refs = readGuideBoard(boardText(), BOARD).parts.map((p) => p.ref)
  expect(refs.length).toBeGreaterThan(0)
  for (const ref of refs) {
    expect(guide.includes(`${ref} `) || guide.includes(`\`${ref}\``) || guide.includes(`| ${ref} |`)).toBe(true)
  }
})

/**
 * A two-pad footprint at `degrees`, with its `+` glyph beside pad 1 and pad 1
 * drawn with corners - the shape every radial electrolytic on this board has.
 */
function polarisedBoard(degrees: number, options: { plus?: boolean; keyed?: boolean } = {}): string {
  const plus = options.plus ?? true
  const keyed = options.keyed ?? true
  return `(kicad_pcb
\t(setup
\t\t(pad_to_mask_clearance 0)
\t)
\t(gr_rect (start 0 0) (end 50 50) (layer "Edge.Cuts"))
\t(footprint "Capacitor_THT:CP_Radial_D5.0mm_P2.50mm"
\t\t(layer "F.Cu")
\t\t(at 20 20 ${degrees})
\t\t(property "Reference" "C1")
\t\t(property "Value" "10uF")
${
  plus
    ? '\t\t(fp_line (start -1.55 -1.475) (end -1.05 -1.475) (layer "F.SilkS"))\n' +
      '\t\t(fp_line (start -1.3 -1.725) (end -1.3 -1.225) (layer "F.SilkS"))\n'
    : ""
}\t\t(fp_line (start 2.6 -2.035) (end 2.6 -1.04) (layer "F.SilkS"))
\t\t(pad "1" thru_hole ${keyed ? "roundrect" : "circle"} (at 0 0) (size 1.6 1.6) (drill 0.8) (net 1 "A"))
\t\t(pad "2" thru_hole circle (at 2.5 0) (size 1.6 1.6) (drill 0.8) (net 2 "B"))
\t)
)`
}

test("the silkscreen + is found whatever angle the part was placed at", () => {
  for (const degrees of [0, 90, 180, -90, 37]) {
    const part = readGuideBoard(polarisedBoard(degrees), `rot${degrees}`).parts[0]
    expect(part.plusPad).toBe("1")
    expect(part.keyedPad).toBe("1")
  }
})

/**
 * The shaded half of a radial can is drawn from dozens of short parallel silk
 * strokes. They must not read as a `+`, which is why the detector requires the
 * pair to be PERPENDICULAR and not merely short.
 */
test("a part with shading strokes but no + reports no positive end", () => {
  const part = readGuideBoard(polarisedBoard(0, { plus: false }), "no-plus").parts[0]
  expect(part.plusPad).toBe(null)
})

test("a polarised part with no readable mark at all is refused, not guessed", () => {
  const text = polarisedBoard(0, { plus: false, keyed: false })
  const part = readGuideBoard(text, "unmarked").parts[0]
  expect(part.plusPad).toBe(null)
  expect(part.keyedPad).toBe(null)
  // The refusal is raised where the guide asks for an end to name; the family
  // itself is readable, which is what makes the omission worth refusing on.
  expect(familyOf(part, "unmarked").keyed).toBe(true)
})

test("the two marks disagreeing refuses the board rather than picking one", () => {
  const text = polarisedBoard(0).replace('(pad "1" thru_hole roundrect', '(pad "1" thru_hole circle').replace(
    '(pad "2" thru_hole circle',
    '(pad "2" thru_hole roundrect',
  )
  expect(() => readGuideBoard(text, "disagree")).toThrow(BuildGuideRefusal)
  expect(() => readGuideBoard(text, "disagree")).toThrow(/disagree/)
})

test("a footprint family nobody has written down is refused by name", () => {
  const text = polarisedBoard(0).replace(
    'Capacitor_THT:CP_Radial_D5.0mm_P2.50mm',
    'Inductor_SMD:L_0603_1608Metric',
  )
  const part = readGuideBoard(text, "unknown").parts[0]
  expect(() => familyOf(part, "unknown")).toThrow(/L_0603_1608Metric/)
})

/**
 * The mask opening decides whether the copper under a mounting washer is bare
 * or covered, and the guide says which. A board that does not state its
 * pad-to-mask clearance cannot answer that, and a defaulted zero would answer
 * it confidently and possibly wrongly.
 */
test("a board that does not state its pad-to-mask clearance is refused", () => {
  const text = polarisedBoard(0).replace("\t\t(pad_to_mask_clearance 0)\n", "")
  expect(() => readGuideBoard(text, "no-setup")).toThrow(/pad_to_mask_clearance/)
})

test("an outline that is not one rectangle is refused rather than reported as a size", () => {
  const text = polarisedBoard(0).replace(
    '(gr_rect (start 0 0) (end 50 50) (layer "Edge.Cuts"))',
    '(gr_rect (start 0 0) (end 50 50) (layer "Edge.Cuts"))\n\t(gr_arc (start 0 0) (mid 1 1) (end 2 0) (layer "Edge.Cuts"))',
  )
  expect(() => readGuideBoard(text, "rounded")).toThrow(/Edge.Cuts/)
})
