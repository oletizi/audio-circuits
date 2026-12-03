/**
 * The h7 Seed prototype board's fixed geometry, as `tools/pcb/pcb-geometry-cli.ts` takes it
 * (`make -C drafted/h7-seed-prototype/h7-seed-prototype pcb-geometry`; that directory's `pcb-board.json` names this
 * module as `geometry` and `panel` as `geometryBoard`). Plan 2 Task 6d: ONE board file beside the schematic, holding
 * the main board and the two hung footswitch boards as a snap-off panel (`./panel.ts`, CR-SEED-PANEL).
 *
 * THE FRAMES. The panel's KiCad frame is the box frame of `./box.ts` (x from the left wall, y from the rear wall, seen
 * from above) for the main board, with no transform: a pose read back from the main board (plan 2 Task 6b, the
 * owner's J1) is a box-frame pose. A hung board's figures stay in the box frame in the layout data and are moved into
 * the panel here, by `./panel.ts`'s stated transform (`poseToPanel`, `toPanel`); `toBox` maps a panel position back.
 *
 * - the outline: `PANEL_OUTLINE` (the main outline with both hung boards joined through their tabs), and the two
 *   `PANEL_SLOTS` between each hung board's tabs as internal cut-outs;
 * - the anchors: the enclosure-interface parts (`ANCHORS` less the footswitch axes, which are panel features and not
 *   footprints) in the box frame, and each hung board's switch (`HUNG_BOARD_ANCHORS`) moved to the panel;
 * - the keep-outs: every `BOARD_KEEPOUTS` entry on the main board, and each hung board's two standoff keep-outs moved;
 * - the Ø7.0 footswitch-axis holes as routed Edge.Cuts circles (main board only; no screw passes through them);
 * - the Ø3.2 standoff holes as drilled NPTH footprints, `MountingHole_3.2mm_M3_Washer7.0mm`
 *   (docs/standards/pcbway-fab-rules.md:36): MH1-MH4 on the main board, MH5-MH6 on FSW1, MH7-MH8 on FSW2;
 * - the mouse bites MB1-MB4, one per tab;
 * - the Seed sockets J1 and J2 parked first, as a pair in their relative pose (`socketPoses`), on the underside, to the
 *   right of the main board, for the owner to place (HAND-PLACEMENT.md beside the board).
 *
 * Only `BOARD_KEEPOUTS` become rule areas. The mechanical volumes (`FIXED_VOLUMES`, `seedVolumes`) never do.
 */
import { ANCHORS, FOOTSWITCH_AXES } from "./anchors.ts"
import { BOARD_HOLES, BOARD_KEEPOUTS, type BoardHole, type BoardKeepout } from "./clearances.ts"
import { HUNG_BOARD_ANCHORS } from "./footswitch.ts"
import { MAIN_OUTLINE } from "./outline.ts"
import {
  HUNG_BOARDS, MOUSE_BITE_FOOTPRINT, MOUSE_BITES, PANEL_BOARDS, PANEL_OUTLINE, PANEL_SLOTS, poseToPanel, toPanel, type HungBoard,
} from "./panel.ts"
import { socketPoses } from "./seed.ts"
import type { BoardGeometry } from "../../../tools/pcb/board-geometry.ts"

const pose = (a: { ref: string; x: number; y: number; rotation: 0 | 90 | 180 | 270; side: "top" | "bottom" }) =>
  ({ ref: a.ref, x: a.x, y: a.y, rotation: a.rotation, side: a.side })

const named = <T extends { readonly name: string }>(all: readonly T[], names: readonly string[], what: string): readonly T[] =>
  names.map((n) => {
    const found = all.find((x) => x.name === n)
    if (found === undefined) throw new Error(`layout/board-geometry.ts: no ${what} named "${n}" in clearances.ts`)
    return found
  })

const standoffNames = (b: HungBoard): readonly string[] => [`${b.toUpperCase()} standoff hole A`, `${b.toUpperCase()} standoff hole B`]
const AXIS_HOLES = ["FSW1 axis hole", "FSW2 axis hole"]

/**
 * A standoff keep-out surrounds a drilled MH footprint on the top side, so it allows that hole's pad and leaves the
 * top-side footprint exclusion to the hole's washer courtyard (`aroundHoleOn`, `tools/pcb/board-geometry.ts`).
 */
const around = (k: BoardKeepout): { readonly aroundHoleOn?: "top" } => (k.name.includes("standoff hole") ? { aroundHoleOn: "top" } : {})
/** A keep-out as the main board carries it (box frame). */
const mainKeepout = (k: BoardKeepout): BoardGeometry["keepouts"][number] => ({ name: k.name, polygon: k.polygon, layers: k.layers, forbids: k.forbids, ...around(k) })
/** The same keep-out on a hung board, moved into the panel and named for that board. */
const hungKeepout = (b: HungBoard, k: BoardKeepout): BoardGeometry["keepouts"][number] => ({
  name: `${k.name} (${b.toUpperCase()} board)`, polygon: k.polygon.map((p) => toPanel(b, p)), layers: k.layers, forbids: k.forbids, ...around(k),
})

export const STANDOFF_FOOTPRINT = "h7_seed_prototype:MountingHole_3.2mm_M3_Washer7.0mm"
const STANDOFF_REASON = "a drilled M3 standoff hole (CR-SEED-HUNG-STANDOFF, pcbway-fab-rules.md:36): board hardware with no schematic symbol"
const MOUSE_BITE_REASON = "a mouse-bite tab between the main board and a hung board (CR-SEED-PANEL): panel hardware with no schematic symbol"

const standoffs = named<BoardHole>(BOARD_HOLES, HUNG_BOARDS.flatMap(standoffNames), "hole")

/**
 * Each drilled standoff hole and the keep-out round it, by the keep-out's name as `BOARD_GEOMETRY_SOURCE.panel`
 * writes it (main-board holes by their `clearances.ts` name, hung-board ones with " (<BOARD> board)"). Read by
 * `./drc-rules.ts` to keep other parts' pads out of each standoff area.
 */
export const STANDOFF_HOLES: readonly { readonly ref: string; readonly keepout: string }[] = [
  ...standoffs.map((h, i) => ({ ref: `MH${i + 1}`, keepout: h.name })),
  ...HUNG_BOARDS.flatMap((b, bi) => standoffNames(b).map((n, i) => ({ ref: `MH${standoffs.length + 2 * bi + i + 1}`, keepout: `${n} (${b.toUpperCase()} board)` }))),
]

const boardOnlyFootprints: BoardGeometry["boardOnlyFootprints"] = [
  ...standoffs.map((h, i) => ({ ref: `MH${i + 1}`, footprint: STANDOFF_FOOTPRINT, x: h.x, y: h.y, reason: `${h.name} on the main board: ${STANDOFF_REASON}` })),
  ...HUNG_BOARDS.flatMap((b, bi) => named<BoardHole>(BOARD_HOLES, standoffNames(b), "hole").map((h, i) => {
    const p = toPanel(b, h)
    return { ref: `MH${standoffs.length + 2 * bi + i + 1}`, footprint: STANDOFF_FOOTPRINT, x: p.x, y: p.y, reason: `${h.name} on the ${b.toUpperCase()} board: ${STANDOFF_REASON}` }
  })),
  ...MOUSE_BITES.map((m) => ({ ref: m.ref, footprint: `h7_seed_prototype:${MOUSE_BITE_FOOTPRINT}`, x: m.x, y: m.y, reason: MOUSE_BITE_REASON })),
]

/**
 * J1 and J2 as the owner gets them: J1 on the underside with its pads running +x from pin 1, and J2 where the
 * handedness rule puts it relative to J1 (rows 15.24 apart, CR-SEED-SEED-HANDEDNESS). Moving or turning the two
 * TOGETHER keeps them a valid pair; that is the only reason they are parked as one group. This pose is a parking
 * pose relative to the group, and is not, and does not suggest, where the Seed goes.
 */
const SOCKET_PAIR = (() => {
  const p = socketPoses({ x: 0, y: 0, rotation: 270, side: "bottom" })
  return [{ ref: "J1", ...p.J1 }, { ref: "J2", ...p.J2 }]
})()

/**
 * The nets that cross between the boards through the soldered two-wire footswitch lead (J12 to J13, J14 to J15), by
 * their SCHEMATIC names, which are the board's: GND, and each footswitch's switched line, which the schematic leaves
 * unlabelled, so KiCad names it after J12's and J14's pin 1. `tests/circuits/h7-seed-prototype-geometry.test.ts`
 * derives this list off the board (the nets a hung-board part shares with a main-board part) and holds it equal.
 */
export const CROSS_BOARD_NETS: readonly { readonly net: string; readonly reason: string }[] = [
  { net: "/GND", reason: "ground reaches each hung board's switch through pin 2 of the soldered footswitch lead (J12-J13, J14-J15; CR-SEED-FSW-WIRE-PADS)" },
  { net: "Net-(J12-Pin_1)", reason: "FSW1's switched line (model panel_FSW1_SW) reaches SW7 through pin 1 of the soldered lead J12-J13" },
  { net: "Net-(J14-Pin_1)", reason: "FSW2's switched line (model panel_FSW2_SW) reaches SW8 through pin 1 of the soldered lead J14-J15" },
]

const MAIN_RIGHT = Math.max(...MAIN_OUTLINE.map((p) => p.x))
const MAIN_TOP = Math.min(...MAIN_OUTLINE.map((p) => p.y))

export const BOARD_GEOMETRY_SOURCE: Readonly<Record<"panel", BoardGeometry>> = {
  panel: {
    outline: PANEL_OUTLINE,
    cutouts: PANEL_SLOTS,
    anchors: [
      ...ANCHORS.filter((a) => !FOOTSWITCH_AXES.includes(a.ref)).map(pose),
      ...HUNG_BOARDS.flatMap((b) => HUNG_BOARD_ANCHORS[b].map((a) => poseToPanel(b, pose(a)))),
    ],
    keepouts: [
      ...BOARD_KEEPOUTS.map(mainKeepout),
      ...HUNG_BOARDS.flatMap((b) => named<BoardKeepout>(BOARD_KEEPOUTS, standoffNames(b), "keep-out").map((k) => hungKeepout(b, k))),
    ],
    holes: named<BoardHole>(BOARD_HOLES, AXIS_HOLES, "hole").map((h) => ({ name: h.name, x: h.x, y: h.y, diameter: h.diameter })),
    boardOnlyFootprints,
    parkFirst: [{ members: SOCKET_PAIR }],
    parkOrigin: { x: MAIN_RIGHT, y: MAIN_TOP },
    crossBoard: { boards: PANEL_BOARDS.map((b) => ({ name: b.name, outline: b.outline })), nets: CROSS_BOARD_NETS },
  },
}
