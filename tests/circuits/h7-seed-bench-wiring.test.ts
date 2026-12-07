/**
 * The bench's junction pad nets and off-board wiring, held to tables written out here (Task 3 review, Important 1).
 *
 * The equivalence check compares the rig's nets, and each of those is a pad's net seen through the item's wiring. So if two
 * pads' nets are swapped and the wiring is swapped to match, the rig still equals the fork while the silkscreen label beside
 * each pad says the opposite of its net. A person wires by the label. These tables are typed from spec ruling 3 (the four-pad
 * control junction and its pin maps), CR-BENCH-PIN-NAMES, and the fork's nets as they appear in
 * tests/fixtures/h7-seed-bench/fork-point/. They are NOT derived from `JUNCTIONS` or `OFF_BOARD`, because the check is on that data.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { h7SeedBench } from "../../circuits/h7-seed-bench/board.ts"
import { NOT_CARRIED, benchDifferences, parseCanonical } from "../../circuits/h7-seed-bench/equivalence.ts"
import { JUNCTIONS, junctionBoardId } from "../../circuits/h7-seed-bench/junctions.ts"
import { testPointIds } from "../../circuits/h7-seed-bench/test-points.ts"
import { MANIFEST, withControlFits, type ControlFits } from "../../circuits/h7-seed-bench/manifest.ts"
import { OFF_BOARD, type OffBoardItem } from "../../circuits/h7-seed-bench/off-board.ts"
import { fittedNetwork } from "../../circuits/h7-seed-bench/population.ts"
import { assembleRig } from "../../circuits/h7-seed-bench/rig.ts"
import type { Network } from "../../lib/model/types.ts"

const POTS: ControlFits = ["pot", "pot", "pot", "pot", "pot", "pot"]

/** Junction board id to each pad's board net, in pad order. */
const PAD_NETS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  power_jn_9v: { "+9V": "power_VIN_JACK", GND: "GND" },
  bypass_jn_in_l: { T: "bypass_IN_TIP_L", S: "GND" },
  bypass_jn_in_r: { T: "bypass_IN_TIP_R", S: "GND", TN: "bypass_IN_TIP_L" },
  bypass_jn_out_l: { T: "bypass_OUT_JACK_L", S: "GND" },
  bypass_jn_out_r: { T: "bypass_OUT_JACK_R", S: "GND" },
  panel_jn_pos1: { GND: "GND", NODE: "panel_POS1_NODE", VREF: "VREF_A", BTN: "panel_POS1_BTN" },
  panel_jn_pos2: { GND: "GND", NODE: "panel_POS2_NODE", VREF: "VREF_A", BTN: "panel_POS2_BTN" },
  panel_jn_pos3: { GND: "GND", NODE: "panel_POS3_NODE", VREF: "VREF_A", BTN: "panel_POS3_BTN" },
  panel_jn_pos4: { GND: "GND", NODE: "panel_POS4_NODE", VREF: "VREF_A", BTN: "panel_POS4_BTN" },
  panel_jn_pos5: { GND: "GND", NODE: "panel_POS5_NODE", VREF: "VREF_A", BTN: "panel_POS5_BTN" },
  panel_jn_pos6: { GND: "GND", NODE: "panel_POS6_NODE", VREF: "VREF_A", BTN: "panel_POS6_BTN" },
  panel_jn_fsw1: { SW: "panel_FSW1_SW", GND: "GND" },
  panel_jn_fsw2: { SW: "panel_FSW2_SW", GND: "GND" },
  io_jn_exp: { T: "io_EXP_TIP_J", R: "io_EXP_RING", S: "GND", RN: "io_EXP_RN" },
  io_jn_midi_out: { T: "io_MIDI_OUT_TIP", R: "io_MIDI_OUT_RING", S: "GND" },
  io_jn_midi_in: { T: "io_MIDI_IN_TIP", R: "io_MIDI_IN_RING" },
}

const POT = { ccw: "GND", wiper: "NODE", cw: "VREF" }
const BUTTON = { "1": "NODE", "2": "BTN" }
const position = (n: number) => ({ pot: { part: `panel_rv_pos${n}`, wiring: POT }, button: { part: `panel_sw_btn${n}`, wiring: BUTTON } })
const always = (part: string, wiring: Readonly<Record<string, string>>) => ({ always: { part, wiring } })

/** Junction board id to each fit's part and its pin-to-pad wiring: spec ruling 3 for the controls, the identity for jacks. */
const WIRING: Readonly<Record<string, Readonly<Record<string, { readonly part: string; readonly wiring: Readonly<Record<string, string>> }>>>> = {
  power_jn_9v: always("power_j_dc", { "1": "GND", "2": "+9V" }),
  bypass_jn_in_l: always("bypass_j_in_l", { T: "T", S: "S" }),
  bypass_jn_in_r: always("bypass_j_in_r", { T: "T", S: "S", TN: "TN" }),
  bypass_jn_out_l: always("bypass_j_out_l", { T: "T", S: "S" }),
  bypass_jn_out_r: always("bypass_j_out_r", { T: "T", S: "S" }),
  panel_jn_pos1: position(1), panel_jn_pos2: position(2), panel_jn_pos3: position(3),
  panel_jn_pos4: position(4), panel_jn_pos5: position(5), panel_jn_pos6: position(6),
  panel_jn_fsw1: always("panel_sw_fsw1", { "1": "SW", "2": "GND" }),
  panel_jn_fsw2: always("panel_sw_fsw2", { "1": "SW", "2": "GND" }),
  io_jn_exp: always("io_j_exp", { T: "T", R: "R", S: "S", RN: "RN" }),
  io_jn_midi_out: always("io_j_midi_out", { T: "T", R: "R", S: "S" }),
  io_jn_midi_in: always("io_j_midi_in", { T: "T", R: "R" }),
}

/** Every way the board's junction pads and the items' wiring depart from the tables above. */
function tableFindings(board: Network, items: readonly OffBoardItem[]): string[] {
  const out: string[] = []
  for (const [id, want] of Object.entries(PAD_NETS)) {
    const c = board.components.find((x) => x.id === id)
    const pins = c?.units.length === 1 ? c.units[0]?.pins : undefined
    if (pins === undefined) {
      out.push(`${id}: not a single-unit part on the board`)
      continue
    }
    const got = Object.fromEntries(Object.entries(pins).map(([pin, conn]) => [pin, conn.kind === "net" ? conn.net : "NC"]))
    if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`${id} pads: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`)
  }
  const byJunction = new Map(items.map((i) => [i.junction, i]))
  for (const [id, fits] of Object.entries(WIRING)) {
    const item = byJunction.get(id)
    if (item === undefined) {
      out.push(`${id}: no off-board item`)
      continue
    }
    const got = Object.fromEntries(Object.entries(item.fits).map(([fit, f]) => [fit, { part: f.component.id, wiring: f.wiring }]))
    if (JSON.stringify(got) !== JSON.stringify(fits)) out.push(`${id} wiring: want ${JSON.stringify(fits)}, got ${JSON.stringify(got)}`)
  }
  if (items.length !== Object.keys(WIRING).length) out.push(`${items.length} off-board items, the table has ${Object.keys(WIRING).length}`)
  return out
}

/** The board with two pads of one junction exchanging nets. */
function swapPads(board: Network, id: string, a: string, b: string): Network {
  return {
    ...board,
    components: board.components.map((c) => {
      if (c.id !== id) return c
      return {
        ...c,
        units: c.units.map((u) => {
          const pa = u.pins[a]
          const pb = u.pins[b]
          if (pa === undefined || pb === undefined) throw new Error(`${id} has no pad ${a} or ${b}`)
          return { ...u, pins: { ...u.pins, [a]: pb, [b]: pa } }
        }),
      }
    }),
  }
}

/** The items with one fit's wiring targets `a` and `b` exchanged, to match `swapPads`. */
function swapWiring(junction: string, fit: string, a: string, b: string): readonly OffBoardItem[] {
  return OFF_BOARD.map((i) => {
    if (i.junction !== junction) return i
    const f = i.fits[fit]
    if (f === undefined) throw new Error(`${junction} has no fit ${fit}`)
    const wiring = Object.fromEntries(Object.entries(f.wiring).map(([pin, pad]) => [pin, pad === a ? b : pad === b ? a : pad]))
    return { ...i, fits: { ...i.fits, [fit]: { ...f, wiring } } }
  })
}

describe("junction pad nets and off-board wiring against written-out tables (spec ruling 3, CR-BENCH-PIN-NAMES)", () => {
  const board = h7SeedBench()

  test("every junction's pads are on the tabled nets in pad order, and every item's wiring is the tabled one", () => {
    expect(tableFindings(board, OFF_BOARD)).toEqual([])
  })

  test("negative control: IN L's T and S pads swapped with the jack's wiring swapped to match is caught", () => {
    const swappedBoard = swapPads(board, "bypass_jn_in_l", "T", "S")
    const swappedItems = swapWiring("bypass_jn_in_l", "always", "T", "S")
    const out = tableFindings(swappedBoard, swappedItems)
    expect(out.some((f) => f.startsWith("bypass_jn_in_l pads"))).toBe(true)
    expect(out.some((f) => f.startsWith("bypass_jn_in_l wiring"))).toBe(true)
    // ...and the equivalence check alone passes it, which is the gap this file closes.
    const fork = parseCanonical(fs.readFileSync(path.resolve(import.meta.dir, "../fixtures/h7-seed-bench/fork-point/seed-default-pot.json"), "utf8"))
    const fitted = fittedNetwork(assembleRig(swappedBoard, swappedItems, POTS), withControlFits(MANIFEST, POTS), "seed-default")
    expect(benchDifferences(fitted, fork, { benchOnly: [...JUNCTIONS.map(junctionBoardId), ...testPointIds(h7SeedBench())].filter((id) => fitted.components.some((c) => c.id === id)), notCarried: NOT_CARRIED.map((n) => n.id) })).toEqual([])
  })

  test("negative control: POS1's GND and VREF pads swapped with the pot wired ccw to VREF and cw to GND is caught", () => {
    const out = tableFindings(swapPads(board, "panel_jn_pos1", "GND", "VREF"), swapWiring("panel_jn_pos1", "pot", "GND", "VREF"))
    expect(out.some((f) => f.startsWith("panel_jn_pos1 pads"))).toBe(true)
    expect(out.some((f) => f.startsWith("panel_jn_pos1 wiring"))).toBe(true)
  })
})
