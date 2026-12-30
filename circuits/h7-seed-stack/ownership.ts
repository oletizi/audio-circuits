/**
 * Which of the h7 Seed stack's seven boards holds each component (plan 1 Task 3; spec decision "the controls board holds
 * the whole panel block and every panel connector, the connectors' circuits stay on their own blocks' boards").
 *
 * The rule: a component of the `panel` block, a fitted part of a bench off-board item (`OFF_BOARD`: the DC jack, the audio
 * jacks, the MIDI and expression jacks, the pots, buttons and footswitches) or the through-hole USB receptacle that the
 * panel's USB-C reaches by its lead (`PANEL_FEEDTHROUGHS`) is on `controls`. Every other component is on the board its
 * block prefix names in `BLOCK_BOARD`. A test pad stays on its own block's board by prefix: it is not an off-board part.
 * The prefixes are those of the block records of `benchRig` (read in the test, so a new block fails there).
 */
import type { Component } from "../../lib/model/index.ts"
import { OFF_BOARD } from "../h7-seed-bench/off-board.ts"
import { PANEL_FEEDTHROUGHS } from "./panel-parts.ts"

export const STACK_BOARDS = ["controls", "power", "bypass", "audio_in", "audio_out", "io", "seed"] as const
export type StackBoard = (typeof STACK_BOARDS)[number]

/** Block prefix to board: explicit, one row per block of the bench's circuit. */
export const BLOCK_BOARD: Readonly<Record<string, StackBoard>> = {
  panel: "controls",
  power: "power",
  bypass: "bypass",
  audio_in: "audio_in",
  audio_out: "audio_out",
  io: "io",
  seed: "seed",
}

/** Ids of every fitted part of every off-board item, both fits of each control position. */
const OFF_BOARD_IDS: ReadonlySet<string> = new Set(OFF_BOARD.flatMap((item) => Object.values(item.fits).map((f) => f.component.id)))
/** MPNs of the board parts a panel feedthrough reaches: on the controls board, though their block is elsewhere. */
const FEEDTHROUGH_BOARD_MPNS: ReadonlySet<string> = new Set(PANEL_FEEDTHROUGHS.map((f) => f.benchMpn))

export function boardOf(component: Component): StackBoard {
  const mpn = component.part?.mpn
  if (OFF_BOARD_IDS.has(component.id) || (mpn !== undefined && FEEDTHROUGH_BOARD_MPNS.has(mpn))) return "controls"
  // The longest prefix wins, so `audio_in_...` is never read as a hypothetical `audio` block.
  const prefix = Object.keys(BLOCK_BOARD)
    .filter((p) => component.id.startsWith(`${p}_`))
    .sort((a, b) => b.length - a.length)[0]
  if (prefix === undefined) {
    throw new Error(
      `boardOf: component "${component.id}" has no known block prefix (${Object.keys(BLOCK_BOARD).join(", ")}), so no board holds it. ` +
        "Add its block to BLOCK_BOARD in circuits/h7-seed-stack/ownership.ts; not defaulted, because a part on no board is on no bill of materials",
    )
  }
  const board = BLOCK_BOARD[prefix]
  if (board === undefined) throw new Error(`boardOf: BLOCK_BOARD has no entry for "${prefix}"`)
  return board
}
