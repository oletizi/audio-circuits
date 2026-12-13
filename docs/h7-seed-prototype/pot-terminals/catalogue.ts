/**
 * The Alpha RV16AF-41 figures pot-terminals.ts draws with, each with its source.
 *
 * THE CATALOGUE: Taiwan Alpha 16mm rotary type, metal shaft series, Rapid Electronics copy 571098_v1, p. 3, row
 * RV16AF-41 (https://static.rapidonline.com/pdf/571098_v1.pdf; `alpha-rv16` in
 * circuits/h7-seed-prototype/layout/sources.ts). Two kinds of figure come from it:
 *
 * - DIMENSIONED: a number printed on the drawing. Typed here because the catalogue is a PDF, and named by the
 *   dimension it is.
 * - SCALED: a position the drawing shows but does not dimension (the leg's depth behind the mounting face, how far
 *   the metal frame tab reaches, the leg strip's width). Each is a pixel reading of the page-3 drawing rendered at
 *   2400 x 950 px, divided by a pixel scale that the drawing's own dimensions give. The drawing is not exactly to
 *   scale: its dimensions give scales from 15.6 to 16.8 px per mm (`SCALES`), so a scaled figure carries that spread.
 *
 * The pixel columns and rows were read by a scan of dark-pixel runs along chosen rows and columns of that render
 * (side view: the mounting face is the line at column 409, the shaft axis row 399; front view: the pins' centre lines
 * at columns 1109 and 1193, the axis row 399). The render and scan were made for this drawing and are not committed.
 */

export interface Figure {
  readonly value: number
  readonly source: string
}

const PAGE = "Alpha RV16AF-41 catalogue (Rapid 571098_v1) p. 3"

export const DIMENSIONED = {
  canDiameter: { value: 16.5, source: `${PAGE}, side view, Ø16.5 (the body can)` },
  canDepth: { value: 9.1, source: `${PAGE}, side view, 9.1 (the can's rear face behind the mounting face)` },
  bushingDiameter: { value: 7, source: `${PAGE}, side view, M7X0.75 (the threaded bushing)` },
  bushingLength: { value: 6.5, source: `${PAGE}, side view, 6.5 (the bushing in front of the mounting face)` },
  shaftDiameter: { value: 6, source: `${PAGE}, side view, Ø6 (the shaft)` },
  legToBoard: { value: 10.7, source: `${PAGE}, side view, 10.7 (mounting face to where the pin meets the board)` },
  pinPastBoard: { value: 5, source: `${PAGE}, side view, 5 (the pin beyond that)` },
  legThickness: { value: 0.5, source: `${PAGE}, side view, 0.5 (the leg's metal thickness)` },
} as const

/** Pixel readings of the render, each a coordinate in px. */
const PX = {
  axisRow: 399, // both views: the shaft axis
  mountingFace: 409, // side view: the mounting-face line
  pinEnd: 151, // side view: the tick ending the 5 dimension
  frameFront: 375, // side view: the frame plate's front face
  frameBack: 355, // side view: the frame plate's rear face, which is also the leg's front face
  legBack: 347, // side view: the leg's rear face
  legStart: 502, // side view: the row where the leg's line starts (it runs behind the frame from here)
  legRow: 649, // side view: the leg's parallel run, at the 16 dimension
  frameTabEnd: 591, // both views: the frame tab's lower edge
  pin1Line: 1109, // front view: pin 1's centre line
  pin2Line: 1193, // front view: pin 2's centre line, the shaft's
  frameTabSide: 1067, // front view: the frame tab's left edge
  stripRight: 1139, // front view: pin 1's leg strip, right edge
  stripNextLeft: 1163, // front view: pin 2's leg strip, left edge
} as const

/** Pixel scales the drawing's own dimensions give, px per mm. */
export const SCALES = {
  radial: (PX.legRow - PX.axisRow) / 16, // the 16 from the shaft axis to the leg
  depth: (PX.mountingFace - PX.pinEnd) / (DIMENSIONED.legToBoard.value + DIMENSIONED.pinPastBoard.value), // 10.7 + 5
  across: (PX.pin2Line - PX.pin1Line) / 5, // the 5 between pins
} as const

const scaled = (px: number, per: number, what: string): Figure => ({
  value: Math.round((px / per) * 100) / 100,
  source: `scaled from ${PAGE}, ${what}`,
})

export const SCALED = {
  frameFrontDepth: scaled(PX.mountingFace - PX.frameFront, SCALES.depth, "side view, the frame plate's front face behind the mounting face"),
  frameBackDepth: scaled(PX.mountingFace - PX.frameBack, SCALES.depth, "side view, the frame plate's rear face (the leg's front face) behind the mounting face"),
  legBackDepth: scaled(PX.mountingFace - PX.legBack, SCALES.depth, "side view, the leg's rear face behind the mounting face"),
  legStartRadius: scaled(PX.legStart - PX.axisRow, SCALES.radial, "side view, where the leg's line starts, from the shaft axis"),
  frameTabRadius: scaled(PX.frameTabEnd - PX.axisRow, SCALES.radial, "front and side views, the frame tab's lower edge from the shaft axis"),
  frameTabHalfWidth: scaled(PX.pin2Line - PX.frameTabSide, SCALES.across, "front view, the frame tab's edge from the shaft's centre line"),
  legWidth: scaled(PX.pin2Line - PX.pin1Line - (PX.stripNextLeft - PX.stripRight), SCALES.across, "front view, one leg strip's width (pin pitch less the gap between strips)"),
} as const

for (const [k, f] of Object.entries(SCALED)) {
  if (!Number.isFinite(f.value) || f.value <= 0) throw new Error(`catalogue.ts: scaled figure ${k} is not a positive number; the pixel readings are inconsistent`)
}
