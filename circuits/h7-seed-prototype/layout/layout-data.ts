/**
 * The h7 Seed prototype's layout data as the PCB tooling's layout runner and box view take it (plan 2 Task 8):
 * `drafted/h7-seed-prototype/h7-seed-prototype/pcb-board.json` names this module as `layoutData`, and
 * `tools/pcb/layout-data.ts` reads `LAYOUT_DATA_SOURCE` from it.
 *
 * Nothing here is a new figure: every value is an export of the module that owns it, gathered so one board key reaches
 * them all.
 * - `volumes`: the footswitch collars (`FIXED_VOLUMES`, `./clearances.ts`) and the Seed's own volumes at the owner's
 *   pose (`OWNER_SEED_VOLUMES`, `./owner-placement.ts`). NOT the USB plug's (`OWNER_USB_PLUG_OPTIONS`): since G325
 *   (docs/known-gaps.md, "you should stop worrying about the usb plug.") nothing refuses or reports a layout for the
 *   plug, so it is not a constraint and the box view does not draw it as one.
 * - `outlines`: the Seed's board plan at the owner's pose (SM:64, 18.00 x 51.15, placed with `seedToBox` as
 *   `seedVolumes` places it).
 * - `heights`: `PART_HEIGHTS`, `OPEN_HEIGHTS` and `LEAD_TRIM` (`./heights.ts`), and what plan 2 Task 9's height check
 *   (tools/pcb/height-check.ts, its fields in tools/pcb/height-rules.ts) reads beside them, each transcribed from the
 *   ruling or document its source names (`HEIGHT_CHECK_DATA` below).
 * - `box`: `BOX` (`./box.ts`), its inside plan, and the boss centres and corner allowances derived from it.
 * - `population`: the population manifest (`MANIFEST`, `../manifest.ts`).
 */
import { BOX, bossCentres, cornerAllowances } from "./box.ts"
import { FIXED_VOLUMES } from "./clearances.ts"
import { LEAD_TRIM, OPEN_HEIGHTS, PART_HEIGHTS } from "./heights.ts"
import { OWNER_SEED_VOLUMES, ownerSocketPose } from "./owner-placement.ts"
import { SEED, seedToBox } from "./seed.ts"
import { MANIFEST } from "../manifest.ts"
import type { LayoutData } from "../../../tools/pcb/layout-data.ts"

const seedPlan = (): LayoutData["outlines"][number] => {
  const j1 = ownerSocketPose()
  const { width, length } = SEED.board
  const corners = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: length }, { x: 0, y: length }, { x: 0, y: 0 }]
  return {
    name: "Daisy Seed",
    polygon: corners.map((c) => {
      const p = seedToBox(j1, { ...c, z: 0 })
      return { x: Math.round(p.x * 1e4) / 1e4, y: Math.round(p.y * 1e4) / 1e4 }
    }),
    source: `SM:64 (the Seed's board, ${width} x ${length}) at the owner's J1 pose (${j1.x}, ${j1.y}, ${j1.rotation}, ${j1.side}), owner-placement.ts`,
  }
}

const POT = "h7_seed_prototype:Potentiometer_Alpha_RV16AF-41_Vertical"

/**
 * The height check's data beyond the part heights (plan 2 Task 9; controller ruling R38 for the two owner decisions).
 * - `potBodies`: the RV16AF-41's can, suspended above the board. Plan: the footprint's F.Fab circle, centre (5, -16),
 *   radius 8.5 (footprints.pretty/Potentiometer_Alpha_RV16AF-41_Vertical.kicad_mod line 99), which is the Ø17 plan
 *   CR-SEED-LEAD-TRIM already trims under (the catalogue's can is Ø16.5). Its start above the top face and the margin
 *   under it are R27's (CR-SEED-UNDER-POT-ROOM): the can clears the top face by 1.6, less a 0.5 margin.
 * - `throughPanel`: the button fit, which passes the top panel by design.
 * - `seed`: the Seed's body volume (`seedVolumes`, `./clearances.ts`) and its bottom-side parts' reach (`SEED`).
 * - `leadOverBodyExemptions`: G319 and G322 with the owner's words, applied by the footprint names they bind (R38).
 */
const HEIGHT_CHECK_DATA = {
  potBodies: [{
    footprint: POT, centre: { x: 5, y: -16 }, diameter: 17, zBottom: 1.6, margin: 0.5,
    source: "CR-SEED-UNDER-POT-ROOM (R27): the can clears the top face by 1.6 (pot-terminals/catalogue.ts canDepth 9.1 against legToBoard 10.7), less the controller's 0.5 margin; plan the footprint's F.Fab circle (5, -16) r 8.5, CR-SEED-LEAD-TRIM's Ø17",
  }],
  throughPanel: [{
    footprint: "Button_Switch_THT:SW_PUSH_6mm",
    source: "EC-BUTTON (docs/h7-platform/mechanical-and-controls.md, §EC-BUTTON): the TC-6610-17-100G on the top face with no extension, through a Ø4.0 drilled panel hole",
  }],
  seed: {
    bodyVolume: "Seed body",
    bottomSideDepth: -SEED.bottomSide.envelope.zMin,
    source: `${SEED.bottomSide.envelope.source}; the Seed seated face-down under SEED_SEATED (./seed.ts)`,
  },
  leadOverBodyExemptions: [
    {
      decision: "G319", leadFootprint: "Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical", bodyFootprint: POT,
      words: "there's a reported collision between the headers and the courtyard for the second row of pots. That's not actually a physical collision, since the pots are suspended above the board, so parts *will* fit under them, plus the pots are mounted to the front and the daisy/module will be mounted to the back.",
      source: "docs/known-gaps.md G319; the socket tails trimmed to 0.6 above the board (EC-LEAD-TRIM)",
    },
    {
      decision: "G322", leadFootprint: POT, bodyFootprint: "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal",
      words: "RV7's interference with the input jack seems like a similar courtyard issue. The part of the input jack's courtyard that rv7 interferes with is a) on the other side of the board from the pot legs and b) represents the overhang of the barrel bushing that is suspended above the board. I doubt they actually collide in real light.",
      source: "docs/known-gaps.md G322: a pot leg over an underside jack is not a defect where the lead's trimmed end is above the jack body in z",
    },
  ],
}

export const LAYOUT_DATA_SOURCE: Readonly<Record<"panel", LayoutData>> = {
  panel: {
    volumes: [...FIXED_VOLUMES, ...OWNER_SEED_VOLUMES],
    outlines: [seedPlan()],
    box: {
      inside: { xMin: 0, xMax: BOX.insideX.value, yMin: 0, yMax: BOX.insideY.value },
      bosses: bossCentres(),
      cornerAllowances: cornerAllowances(),
      data: BOX,
    },
    heights: { partHeights: PART_HEIGHTS, openHeights: OPEN_HEIGHTS, leadTrim: LEAD_TRIM, ...HEIGHT_CHECK_DATA },
    population: MANIFEST,
  },
}
