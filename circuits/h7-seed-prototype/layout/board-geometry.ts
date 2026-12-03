/**
 * The h7 Seed prototype's three boards' fixed geometry, as `tools/pcb/pcb-geometry-cli.ts` takes it
 * (`make -C circuits/h7-seed-prototype/pcb/<board> pcb-geometry`; each `pcb-board.json` names this module as
 * `geometry` and its board as `geometryBoard`). Plan 2 Task 6, under its amendment (the owner places the Seed).
 *
 * THE COORDINATE MAP IS THE IDENTITY. KiCad's board frame is x right and y down the screen, seen from above, which is
 * the box frame of `./box.ts` (x from the left wall, y from the rear wall, seen from above). So a pose, an outline
 * vertex or a hole centre here is written to the `.kicad_pcb` as the same numbers, and a pose read back from a board
 * (plan 2 Task 6b, the owner's J1) is a box-frame pose with no transform. The hung boards use the same frame, so each
 * hung board's outline sits where it hangs.
 *
 * - main: `MAIN_OUTLINE`; the enclosure-interface anchors (`ANCHORS` less the footswitch axes, which are panel
 *   features and not footprints); every `BOARD_KEEPOUTS` entry and every hole in it; and the Seed sockets J1 and J2
 *   parked first, as a pair already in their relative pose (`socketPoses`), on the underside, for the owner to place.
 * - fsw1, fsw2: the hung board's outline, its switch (`HUNG_BOARD_ANCHORS`), its two standoff holes and their keep-outs.
 *
 * Only `BOARD_KEEPOUTS` become rule areas. The mechanical volumes (`FIXED_VOLUMES`, `seedVolumes`) never do.
 */
import { ANCHORS, FOOTSWITCH_AXES } from "./anchors.ts"
import { BOARD_HOLES, BOARD_KEEPOUTS, type BoardHole, type BoardKeepout } from "./clearances.ts"
import { HUNG_BOARD_ANCHORS } from "./footswitch.ts"
import { FSW1_OUTLINE, FSW2_OUTLINE, MAIN_OUTLINE } from "./outline.ts"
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

const keepouts = (names: readonly string[]): BoardGeometry["keepouts"] =>
  named<BoardKeepout>(BOARD_KEEPOUTS, names, "keep-out").map((k) => ({ name: k.name, polygon: k.polygon, layers: k.layers, forbids: k.forbids }))
const holes = (names: readonly string[]): BoardGeometry["holes"] =>
  named<BoardHole>(BOARD_HOLES, names, "hole").map((h) => ({ name: h.name, x: h.x, y: h.y, diameter: h.diameter }))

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

const MAIN_KEEPOUTS = BOARD_KEEPOUTS.map((k) => k.name)
const hung = (b: "fsw1" | "fsw2") => [`${b.toUpperCase()} standoff hole A`, `${b.toUpperCase()} standoff hole B`]

export const BOARD_GEOMETRY_SOURCE: Readonly<Record<"main" | "fsw1" | "fsw2", BoardGeometry>> = {
  main: {
    outline: MAIN_OUTLINE,
    anchors: ANCHORS.filter((a) => !FOOTSWITCH_AXES.includes(a.ref)).map(pose),
    keepouts: keepouts(MAIN_KEEPOUTS),
    holes: holes(BOARD_HOLES.map((h) => h.name)),
    parkFirst: [{ members: SOCKET_PAIR }],
  },
  fsw1: { outline: FSW1_OUTLINE, anchors: HUNG_BOARD_ANCHORS.fsw1.map(pose), keepouts: keepouts(hung("fsw1")), holes: holes(hung("fsw1")), parkFirst: [] },
  fsw2: { outline: FSW2_OUTLINE, anchors: HUNG_BOARD_ANCHORS.fsw2.map(pose), keepouts: keepouts(hung("fsw2")), holes: holes(hung("fsw2")), parkFirst: [] },
}
