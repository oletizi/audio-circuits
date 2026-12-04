/**
 * Layout B's panel-mating parts as anchors (plan 2, Task 3): each a footprint-origin pose in the box frame
 * (`./box.ts`), in KiCad's convention (`./pose.ts`). Placement and routing never move an anchor.
 *
 * THE POSITIONS ARE THE OWNER'S (O-18, layout B): MC §4.1, `docs/h7-platform/mechanical-and-controls.md` lines
 * 269-277, cross-checked against `docs/h7-platform/layout-B.svg` lines 114-162. What is derived here is the pose: each row states the footprint feature that mates with the panel
 * or box, read from the footprint file on disk (KiCad 10 library, `(version 20260206)`, or the project library
 * `../footprints.pretty`), and the arithmetic that puts that feature on layout B's figure.
 * tests/circuits/h7-seed-prototype-layout-data.test.ts re-reads each footprint and re-derives every mating point.
 *
 * Faces: pots, buttons and LEDs on the top face (EC-BUTTON MC:118; the pot's mounting face on the panel, MC:50);
 * jacks, the DC jack and the relays on the underside (FIG-HEIGHTS-UNDER-BOARD MC:164-166). Rotations are not stated by layout B; each is the one quarter-turn that points the
 * part's mating feature where layout B puts it (the survey's reading, docs/superpowers/plans/
 * 2026-12-02-h7-seed-prototype-layout-inputs/geometry-survey.md §3, re-derived here).
 *
 * ONE DEPARTURE FROM MC, BY THE OWNER'S DIRECTIVE (docs/known-gaps.md G324): RV5, RV6, RV9 and RV10 are turned a
 * quarter turn counter-clockwise about their shafts. Their shafts are still MC's; their pin rows no longer point where
 * MC §4.1 says (16 forward for the rear row, 16 rearward for the front row) but 16 right (RV5, RV6) and 16 left (RV9,
 * RV10). Layout B put each column's front and rear pin rows on the same three x columns, where the two pots' terminals
 * collided (docs/h7-seed-prototype/decisions.md, the Task 6d findings); the turn takes them apart.
 *
 * Task 4 appends the three rear-wall anchors (USB4085, two SJ1-3523N) to `ANCHORS` from `./rear-wall.ts`; the Task 3
 * test checks `LAYOUT_B_ANCHORS` against MC's table and every plan-check rule over `ANCHORS`.
 *
 * THE ANCHORS ARE THE ENCLOSURE-INTERFACE PARTS ONLY (plan 2's amendment, 2026-12-02): the jacks, pots and buttons,
 * LEDs, relays, the rear-wall USB-C and MIDI jacks, and the footswitch axes. The Seed sockets J1 and J2 are NOT
 * anchors: layout B's socket rows (MC:253) were "based on nothing but what seemed easiest" (the owner), and he places
 * the Seed by hand. Their poses are owner-placed, `OWNER_SOCKETS` in `./owner-placement.ts`, read back by plan 2 Task 6b.
 */
import type { Pose } from "./pose.ts"
import { REAR_WALL_ANCHORS } from "./rear-wall.ts"

export interface Anchor extends Pose {
  /** A designator from `../designators.ts`, or a footswitch axis (`FOOTSWITCH_AXES`). */
  readonly ref: string
  readonly source: string
}

/** The footswitch actuator axes: panel features, not board parts. Each hung board is centred near its axis. */
export const FOOTSWITCH_AXES: readonly string[] = ["FSW1_AXIS", "FSW2_AXIS"]

const POT_FP = "h7_seed_prototype:Potentiometer_Alpha_RV16AF-41_Vertical (footprints.pretty): pads 1-2-3 at (0,0), (5,0), (10,0) (lines 109-125); F.Fab circle, the shaft axis, at (5,-16) (line 99)"
const BTN_FP = "Button_Switch_THT:SW_PUSH_6mm: pads at (0,0), (6.5,0), (0,4.5), (6.5,4.5); F.Fab circle, the stem axis, at (3.25,2.25) (line 269)"
const LED_FP = "LED_THT:LED_D5.0mm: pad 1 at (0,0), pad 2 at (2.54,0); F.Fab circle, the body axis, at (1.27,0) (line 109)"
const JACK_FP = "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal: F.Fab body -3.91..16.70 x -0.985..17.215, its front face at x 16.70 (line 339); the bushing 16.70..19.70 x 2.415..13.815, 11.4 across (lines 349-369), so the axis is y 8.115; pad T at (0,0) (line 421)"
const DC_FP = "h7_seed_prototype:BarrelJack_CUI_PJ-057AH_Horizontal (footprints.pretty): pad 1 at the origin (line 145); F.Fab body -13.75..0.55 x -4.5..4.5 (lines 99-129), front face x -13.75, plug axis y 0 (on the peg axis, the footprint's descr)"
const RELAY_FP = "Relay_THT:Relay_DPDT_Omron_G6K-2P-Y: pads 1-4 at x 0, 5-8 at x 5.08, y 0..7.6 (line 299 on); F.Fab body -0.7..5.8 x -1.2..8.8 (lines 249-269), centre (2.55, 3.8)"

/** Poses are rounded to 0.1 um so each is an exact decimal: an anchor check compares poses exactly. */
const mm = (v: number): number => Math.round(v * 1e4) / 1e4

const rearPot = (ref: string, pos: string, x: number): Anchor => ({
  ref, x: mm(x - 5), y: 38, rotation: 0, side: "top",
  source: `MC:269 (${pos} shaft at (${x}, 22); rear-row pot pin rows 16 forward); ${POT_FP}. Rotation 0 puts the pins 16 forward of the shaft (y 38, SVG lead field y 36.8..39.2); origin = shaft - (5, -16)`,
})
const frontPot = (ref: string, pos: string, x: number): Anchor => ({
  ref, x: mm(x + 5), y: 33, rotation: 180, side: "top",
  source: `MC:270 (${pos} shaft at (${x}, 49); front-row pot pin rows 16 rearward); ${POT_FP}. Rotation 180 turns (5,-16) to (-5,16), putting the pins 16 behind the shaft (y 33, SVG lead field y 31.8..34.2); origin = shaft + (5, -16)`,
})
/**
 * A pot the owner turned (docs/known-gaps.md G324): its shaft stays on layout B's figure (MC:269/270), and it is turned
 * 90 degrees counter-clockwise seen from above (KiCad +90, `./pose.ts`) about that shaft, departing from MC §4.1's pin-row
 * direction by the owner's directive. The rear row goes from rotation 0 to 90, the front row from 180 to 270.
 */
const turnedRearPot = (ref: string, pos: string, x: number): Anchor => ({
  ref, x: mm(x + 16), y: 27, rotation: 90, side: "top",
  source: `MC:269 (${pos} shaft at (${x}, 22)); G324 (the owner's quarter turn counter-clockwise about the shaft, KiCad +90: MC's rotation 0, pin rows 16 forward, becomes 90, pin row 16 to the right); ${POT_FP}. Rotation 90 turns (5,-16) to (-16,-5) and pad (u,0) to (0,-u): pads 1-2-3 at x ${mm(x + 16)}, y 27, 22, 17, pad 2 16 right of the shaft; origin = shaft - (-16, -5)`,
})
const turnedFrontPot = (ref: string, pos: string, x: number): Anchor => ({
  ref, x: mm(x - 16), y: 44, rotation: 270, side: "top",
  source: `MC:270 (${pos} shaft at (${x}, 49)); G324 (the owner's quarter turn counter-clockwise about the shaft, KiCad +90: MC's rotation 180, pin rows 16 rearward, becomes 270, pin row 16 to the left); ${POT_FP}. Rotation 270 turns (5,-16) to (16,5) and pad (u,0) to (0,u): pads 1-2-3 at x ${mm(x - 16)}, y 44, 49, 54, pad 2 16 left of the shaft; origin = shaft - (16, 5)`,
})
const button = (ref: string, pos: string, x: number, y: number, line: number): Anchor => ({
  ref, x: mm(x - 3.25), y: mm(y - 2.25), rotation: 0, side: "top",
  source: `MC:${line} (${pos} axis at (${x}, ${y}); the button fit on the same axis, MC §4.2); ${BTN_FP}. Rotation 0 lays the 6.5 pad span along x (SVG lead field 8.3 x 6.5); origin = axis - (3.25, 2.25)`,
})
const led = (ref: string, name: string, x: number): Anchor => ({
  ref, x: mm(x - 1.27), y: 77, rotation: 0, side: "top",
  source: `MC:272 (${name} at (${x}, 77)); ${LED_FP}. Rotation 0, leads along x (SVG lead field 6.4 square, centred); origin = axis - (1.27, 0)`,
})
/** Underside, bushing to the left wall: bottom mirrors (u, v) to (u, -v); 180 turns it to (-u, v). */
const leftJack = (ref: string, name: string, axisY: number): Anchor => ({
  ref, x: 16.7, y: mm(axisY - 8.115), rotation: 180, side: "bottom",
  source: `MC:273 (${name}, left wall, body x 0..20.86, axis y ${axisY}); ${JACK_FP}. Underside at rotation 180 the front face (16.70, 8.115) lands at origin + (-16.70, 8.115): front face on the wall's inner face x 0, bushing through the wall; origin = (16.70, ${axisY} - 8.115)`,
})
/** Underside, bushing to the right wall: bottom at rotation 0 maps (u, v) to (u, -v). */
const rightJack = (ref: string, name: string, axisY: number): Anchor => ({
  ref, x: 95.96, y: mm(axisY + 8.115), rotation: 0, side: "bottom",
  source: `MC:274 (${name}, right wall, body x 91.80..112.66, axis y ${axisY}); ${JACK_FP}. Underside at rotation 0 the front face lands at origin + (16.70, -8.115): front face on the wall's inner face x 112.66 (MC:141); origin = (112.66 - 16.70, ${axisY} + 8.115)`,
})
/** Underside, long axis along x: bottom at rotation 90 maps a local (u, v) to origin + (-v, -u). */
const relay = (ref: string, name: string, xMin: number, xMax: number): Anchor => {
  const cx = (xMin + xMax) / 2
  return {
    ref, x: mm(cx + 3.8), y: 7.55, rotation: 90, side: "bottom",
    source: `MC:275 (${name}, x ${xMin}..${xMax}, y 1.5..8.5, centre (${cx}, 5.0)); ${RELAY_FP}. Underside at rotation 90 a local (u, v) lands at origin + (-v, -u): the 10.0 body length runs along x as layout B's 10.5 allotment does, and the centre (2.55, 3.8) lands at origin - (3.8, 2.55). Rotation 270 fits equally; 90 is the controller's choice, recorded in docs/h7-seed-prototype/decisions.md (CR-SEED-LAYOUT-ANCHORS)`,
  }
}

/** Layout B's own parts (MC §4.1), each checked against MC's table by the Task 3 test. */
export const LAYOUT_B_ANCHORS: readonly Anchor[] = [
  // the jacks (MC:273-274)
  leftJack("J6", "J_OUT_L", 20.4),
  leftJack("J7", "J_OUT_R", 40.2),
  leftJack("J16", "J_EXP", 60.0),
  rightJack("J4", "J_IN_L", 20.4),
  rightJack("J5", "J_IN_R", 40.2),
  {
    ref: "J3", x: 98.91, y: 57.0, rotation: 180, side: "bottom",
    source: `MC:274 (J_DC, right wall, body x 98.11..112.66, centre y 57.0); ${DC_FP}. Underside at rotation 180 a local (u, v) lands at origin + (-u, v): the front face (-13.75, 0) lands on the right wall's inner face, x 112.66, the plug axis at y 57.0; origin = (112.66 - 13.75, 57.0), pin 1 at x 98.91 (geometry survey §3)`,
  },
  // the relays (MC:275)
  relay("K2", "K_BYP_OUT", 12.25, 22.75),
  relay("K1", "K_BYP_IN", 89.91, 100.41),
  // the control positions (MC:269-270): each position carries a pot and a button on one axis (MC §4.2). RV5, RV6, RV9
  // and RV10 are turned a quarter turn by the owner (G324); RV7 and RV8 keep MC's pin-row directions.
  turnedRearPot("RV5", "POS1", 28.5), turnedRearPot("RV6", "POS2", 56.33), rearPot("RV7", "POS3", 84.16),
  frontPot("RV8", "POS4", 28.5), turnedFrontPot("RV9", "POS5", 56.33), turnedFrontPot("RV10", "POS6", 84.16),
  button("SW1", "POS1", 28.5, 22, 269), button("SW2", "POS2", 56.33, 22, 269), button("SW3", "POS3", 84.16, 22, 269),
  button("SW4", "POS4", 28.5, 49, 270), button("SW5", "POS5", 56.33, 49, 270), button("SW6", "POS6", 84.16, 49, 270),
  // the LEDs (MC:272)
  led("D8", "LED1", 42.0), led("D9", "LED2", 70.66),
  // the footswitch actuator axes (MC:271): panel features; the Ø7.0 board holes and the hung boards sit on them
  { ref: "FSW1_AXIS", x: 25.5, y: 77, rotation: 0, side: "top", source: "MC:271 (FSW1 actuator axis (25.50, 77); collar 14.05 square); the audio board's Ø7.0 hole on the axis, MC:394" },
  { ref: "FSW2_AXIS", x: 87.16, y: 77, rotation: 0, side: "top", source: "MC:271 (FSW2 actuator axis (87.16, 77); collar 14.05 square); the audio board's Ø7.0 hole on the axis, MC:394" },
]

/** Every anchor: layout B's, then the rear-wall parts ruled in Task 4 (`./rear-wall.ts`, CR-SEED-REAR-WALL). */
export const ANCHORS: readonly Anchor[] = [...LAYOUT_B_ANCHORS, ...REAR_WALL_ANCHORS]
