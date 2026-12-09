/**
 * WHERE THE SEED SITS ON THE BENCH BOARD, IN z (CR-BENCH-SEED-HANDEDNESS's seating, docs/h7-seed-bench/decisions.md).
 *
 * The bench board's frame is the one the shared layout tooling uses for a bench board (tools/pcb/layout-data.ts
 * `BenchFrame`): z 0 at the top face, up positive. The Seed plugs chip side up into the two 1 x 20 sockets J1 and J2
 * on the top face (spec ruling 6: every fitted part on the top face).
 *
 * The method is the one the box version's `SEED_SEATED` derivation uses (MC:241, the pedals study's
 * docs/h7-platform/mechanical-and-controls.md), transcribed here and applied upward from the top face rather than
 * downward from the underside:
 * - the socket's insulator stands `height` above the face it sits on, with a `bore` the Seed's pin enters;
 * - the Seed's pin is `pinLength` below its PCB's bottom face, of which `insulator` is its own header's plastic, so
 *   the exposed post is `pinLength - insulator`;
 * - a post longer than the bore bottoms in it and holds the Seed's insulator proud of the socket by the difference; a
 *   post no longer than the bore lets the insulator seat flush on the socket.
 */
import { SEED } from "./seed-model.ts"
import { cite } from "./sources.ts"

/** The socket the Seed sits in: Mill-Max 801-43-020-10-012000 (the model's `SEED_SOCKET` part). */
export const SOCKET = {
  height: 4.19,
  bore: 3.71,
  source: cite("millmax-p53", "FIG. 4", "801-XX-0__-10-012000 low profile socket: insulator 4.19 tall, the clip 2.24 down a 3.71 bore"),
} as const

export interface SeatingInputs {
  readonly socketHeight: number
  readonly bore: number
  readonly insulator: number
  readonly pinLength: number
}

/** How far above the face the sockets sit on the Seed's PCB bottom face is. */
export function seatedHeight(i: SeatingInputs): number {
  const post = i.pinLength - i.insulator
  return i.socketHeight + Math.max(0, post - i.bore) + i.insulator
}

const Z_PCB_BOTTOM = seatedHeight({ socketHeight: SOCKET.height, bore: SOCKET.bore, insulator: SEED.insulator, pinLength: SEED.pinLength })
const r6 = (v: number): number => Math.round(v * 1e6) / 1e6

/**
 * The Seed's z on the bench board: its PCB bottom face (toward the board) at 8.52, its bottom-side parts reaching
 * 1.97 toward the board, to 6.55. The body volume (`./volumes.ts`) starts at `zPcbBottom`, the convention the shared
 * height check takes for a top-side Seed (tools/pcb/height-pairs.ts `seedFindings`: the bottom-side parts are the
 * body volume's zMin less the heights' `seed.bottomSideDepth`).
 */
export const BENCH_SEATED = {
  zPcbBottom: r6(Z_PCB_BOTTOM),
  zBottomParts: r6(Z_PCB_BOTTOM - SEED.bottomSide.depth),
  source:
    `the post ${SEED.pinLength} - ${SEED.insulator} = ${r6(SEED.pinLength - SEED.insulator).toFixed(2)} is longer than the ${SOCKET.bore} bore, so it bottoms and holds ` +
    `the Seed's insulator ${r6(SEED.pinLength - SEED.insulator - SOCKET.bore).toFixed(2)} proud of the socket: ${SOCKET.height} + ` +
    `${r6(SEED.pinLength - SEED.insulator - SOCKET.bore).toFixed(2)} + ${SEED.insulator} = ${r6(Z_PCB_BOTTOM).toFixed(2)} above the top face to the Seed's PCB bottom ` +
    `(${SOCKET.source}; ${SEED.insulatorSource}); its bottom-side parts reach ${SEED.bottomSide.depth} toward the board, to z ` +
    `${r6(Z_PCB_BOTTOM - SEED.bottomSide.depth).toFixed(2)} (${SEED.bottomSide.source}). MC:241's method, as the box version's SEED_SEATED; to be confirmed at bring-up`,
} as const
