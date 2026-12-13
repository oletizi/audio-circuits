/**
 * The rear-wall parts (plan 2 ruling 5, Task 4; CR-SEED-REAR-WALL in docs/h7-seed-prototype/decisions.md): the panel
 * USB-C receptacle J19 (GCT USB4085) and the two MIDI TRS jacks J17 (OUT) and J18 (IN) (Same Sky SJ1-3523N), on the
 * main board's top face, mouths at the rear wall, between the relays K2 and K1.
 *
 * ORDER. The full design's hint (LCF:69) puts the panel USB-C where its path to the module's USB pins is short. When
 * this was ruled the Seed sat at layout B's socket rows, where Seed pins 36/37 (USB D-/D+) land at x 42.21 / 39.67 and
 * pins 14/15 (MIDI TX/RX) at x 65.07 / 67.61; so USB-C is centred on x 40.94, their midpoint, and the two MIDI jacks
 * either side of x 66.34, MIDI OUT (pin 14, TX) on the left. Spacing: 2.0 between the jack bodies (the 1 mm tolerance
 * plus 1 for a hand on the plugs).
 *
 * THESE ARE NOW FIXED FIGURES, NOT A FUNCTION OF THE SEED. Plan 2's amendment (2026-12-02) gave the Seed's placement
 * to the owner and kept these three parts as enclosure anchors, so x 40.94 and x 66.34 stand as ruled
 * (CR-SEED-REAR-WALL) wherever they put the Seed. They are written here as the numbers, ruled before the owner's pose
 * existed; plan 2 Task 6b has since read that pose back (`./owner-placement.ts`), and these figures are not derived
 * from it.
 *
 * DEPTH. Each mouth is at the rear wall's OUTER face, y = -2.25 (the wall is 2.25 thick, BOX.walls): a plug must
 * seat fully, and the USB Type-C specification draws the receptacle at the product's exterior surface with the
 * overmold 0.05 min. clear of it (Release 2.0 Figure 3-80, p. 136). The SJ1-3523N's Ø6 nose is set 0.15 proud of the
 * outer face (y = -2.40) so its 11.0 body ends 1.04 clear of the J1 socket tails (y 12.94); the plug's shoulder then
 * seats on the nose outside the wall.
 *
 * POSE. Both footprints point their mouths to local +y; on the top face rotation 180 maps local (u, v) to
 * origin + (-u, -v) (`./pose.ts`), so the mouth faces the rear wall.
 */
import type { Anchor } from "./anchors.ts"
import { BOX } from "./box.ts"
import type { Rect } from "./pose.ts"
import { cite } from "./sources.ts"
import { RULE_MINIMUMS } from "../../../tools/pcb/fab-standard.ts"

const WALL_OUTER = -BOX.walls.value
const mm = (v: number): number => Math.round(v * 1e4) / 1e4

/** Footprint facts, read from the files on disk (KiCad 10 library). */
const USB_FP = "Connector_USB:USB_C_Receptacle_GCT_USB4085: F.Fab body x -1.5..7.45, y -0.56..8.61 (mouth at y 8.61; 'PCB Edge' mark at y 6.1); pads A1 at (0, 0)"
const SJ1_FP = "Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal: F.Fab body x -6..6, y -7.7..3.3 (body front at y 3.3), nose drawn to y 6.3; pad S at (0, 0)"

/** USB4085: the mouth is the F.Fab edge at local y 8.61 (Section A-A of the drawing puts the mouth at the 9.17 body's far end). */
const USB_MOUTH_LOCAL = 8.61
const USB_X_CENTRE_LOCAL = (-1.5 + 7.45) / 2
/** SJ1-3523N: body front at local y 3.3; the data sheet's nose is 3.30 ahead of it. */
const SJ1_FRONT_LOCAL = 3.3
const SJ1_NOSE = 3.3
const SJ1_BODY = 11.0
const SJ1_PROUD = 0.15

/** CR-SEED-REAR-WALL: the panel USB-C's centre, and the midpoint the two MIDI jacks straddle (see ORDER above). */
const usbX = 40.94
const midiMid = 66.34
const SJ1_WIDTH = 12.0
const MIDI_GAP = 2.0
const midiOutX = midiMid - (SJ1_WIDTH + MIDI_GAP) / 2
const midiInX = midiMid + (SJ1_WIDTH + MIDI_GAP) / 2

const usbOriginY = WALL_OUTER + USB_MOUTH_LOCAL
const sj1OriginY = WALL_OUTER - SJ1_PROUD + SJ1_FRONT_LOCAL + SJ1_NOSE

const usb: Anchor = {
  ref: "J19", x: mm(usbX + USB_X_CENTRE_LOCAL), y: mm(usbOriginY), rotation: 180, side: "top",
  source: `CR-SEED-REAR-WALL: centred on x ${usbX.toFixed(2)} (between Seed pins 36/37 as layout B placed the Seed, LCF:69's hint; a fixed figure since plan 2's amendment), mouth at the wall's outer face y -2.25; ${USB_FP}; ${cite("gct-usb4085", "sheet 1", "body 8.94 wide, 9.17 deep, 3.46 high")}`,
}
const sj1 = (ref: string, x: number, what: string): Anchor => ({
  ref, x: mm(x), y: mm(sj1OriginY), rotation: 180, side: "top",
  source: `CR-SEED-REAR-WALL: ${what}, nose 0.15 proud of the wall's outer face; ${SJ1_FP}; ${cite("samesky-sj1", "p. 2", "body 12.0 wide, 11.0 deep, 5.00 high; nose Ø6.00, 3.30 long; axis 2.50 above the board")}`,
})

export const REAR_WALL_ANCHORS: readonly Anchor[] = [
  usb,
  sj1("J17", midiOutX, "MIDI OUT, left of x 66.34 (Seed pin 14, TX)"),
  sj1("J18", midiInX, "MIDI IN, right of x 66.34 (Seed pin 15, RX)"),
]

/**
 * CR-SEED-REAR-EDGE-TABS: where the main board's rear edge steps toward the wall behind each rear-wall part, so the
 * part's pads and NPTH holes clear the edge by the fab standard's copper-to-edge project value (0.5,
 * docs/standards/pcbway-fab-rules.md:37). Elsewhere the rear edge stays at CR-SEED-REAR-EDGE's y 1.0.
 *
 * The extents are each footprint's pads and holes (pad size, NPTH drill) in its own frame, read from the files:
 * - USB4085: pads x -1.8..7.75 (the shell pads "SH" at x -1.35 and 7.3, 0.9 wide), y -0.35..5.21 (the rear "SH"
 *   pads at y 4.36, 1.7 long, reach 5.21);
 * - SJ1-3523N: pads and holes x -5.6..5.6 (Ø1.2 NPTH at x +/-5, R/T pads 1.2 wide at x -/+5), y up to 3.1 (the
 *   front NPTH at y 2.5, Ø1.2). The S pad, R/T pads and the rear NPTH lie further back.
 * The test re-reads every pad and hole from the files and checks the clearance on the placed outline.
 *
 * Each SJ1-3523N tab keeps a notch under the nose: the Ø6.00 nose (axis 2.50) dips below the top face within
 * +/-1.66 of the axis and ends at the body front, y 0.90 here, so the board must not run under it. The notch is the
 * footprint's own (its Edge.Cuts reference, x +/-2.2) and its floor is the untabbed edge, y 1.0.
 */
export interface RearEdgeTab {
  readonly ref: string
  readonly xMin: number
  readonly xMax: number
  readonly y: number
  readonly notch?: { readonly xMin: number; readonly xMax: number; readonly y: number }
}

const LOCAL_EXTENTS: Readonly<Record<string, { xMin: number; xMax: number; yMax: number }>> = {
  J19: { xMin: -1.8, xMax: 7.75, yMax: 5.21 },
  J17: { xMin: -5.6, xMax: 5.6, yMax: 3.1 },
  J18: { xMin: -5.6, xMax: 5.6, yMax: 3.1 },
}
const NOSE_NOTCH_HALF = 2.2
/** CR-SEED-REAR-EDGE's y 1.0; `outline.ts` holds the same figure as REAR_EDGE_CLEARANCE and checks they agree. */
const REAR_EDGE_UNTABBED = 1.0

function tabFor(a: Anchor): RearEdgeTab {
  const e = LOCAL_EXTENTS[a.ref]
  if (e === undefined) throw new Error(`rear-wall.ts: no pad and hole extents for ${a.ref}; read them from its footprint file`)
  if (a.rotation !== 180 || a.side !== "top") throw new Error(`rear-wall.ts: ${a.ref}'s tab assumes rotation 180 on the top face, where local (u, v) lands at origin + (-u, -v)`)
  const edge = RULE_MINIMUMS.min_copper_edge_clearance
  const tab = { ref: a.ref, xMin: mm(a.x - e.xMax - edge), xMax: mm(a.x - e.xMin + edge), y: mm(a.y - e.yMax - edge) }
  return a.ref === "J19" ? tab : { ...tab, notch: { xMin: mm(a.x - NOSE_NOTCH_HALF), xMax: mm(a.x + NOSE_NOTCH_HALF), y: REAR_EDGE_UNTABBED } }
}

export const REAR_EDGE_TABS: readonly RearEdgeTab[] = [usb, ...REAR_WALL_ANCHORS.filter((a) => a.ref !== "J19")].map(tabFor)

/**
 * Each part's body in plan, from its data sheet, placed by its anchor: the USB4085's 8.94 x 9.17 from its mouth; the
 * SJ1-3523N's 12.0 x 11.0 body behind its nose (the nose, Ø6.00 x 3.30, runs from the body front to the mouth and is
 * the part of it inside the wall). Box frame, the top face.
 */
export const REAR_WALL_BODIES: Readonly<Record<string, Rect>> = {
  J19: { xMin: mm(usbX - 8.94 / 2), xMax: mm(usbX + 8.94 / 2), yMin: WALL_OUTER, yMax: mm(WALL_OUTER + 9.17) },
  J17: { xMin: mm(midiOutX - SJ1_WIDTH / 2), xMax: mm(midiOutX + SJ1_WIDTH / 2), yMin: mm(WALL_OUTER - SJ1_PROUD + SJ1_NOSE), yMax: mm(WALL_OUTER - SJ1_PROUD + SJ1_NOSE + SJ1_BODY) },
  J18: { xMin: mm(midiInX - SJ1_WIDTH / 2), xMax: mm(midiInX + SJ1_WIDTH / 2), yMin: mm(WALL_OUTER - SJ1_PROUD + SJ1_NOSE), yMax: mm(WALL_OUTER - SJ1_PROUD + SJ1_NOSE + SJ1_BODY) },
}
