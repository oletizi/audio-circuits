/**
 * The through-hole Daisy Seed bench board, h7-seed-bench (h7 Seed prototype plan, Task 10): every block
 * of `blocks/` `include()`d once, each port bound to the root net of its own name, each block drawn as its own
 * page. Model-authoritative: the drawing is derived from this file (TOOLING.md step 0), as the h7-pedal's is
 * (`circuits/h7-platform/pedal-board.ts`, whose pattern this follows).
 *
 * THE MODEL IS THE WHOLE PHYSICAL BOARD (spec "The board"). Which parts are fitted is `./manifest.ts`, checked by
 * `./population.ts` (integration/circuits/h7-seed-bench.test.ts).
 *
 * THE BOARD CODEC'S PATH IS NOT ON THIS BOARD (the owner's G343, docs/known-gaps.md; CR-BENCH-G343 in
 * docs/h7-seed-bench/decisions.md). Its six blocks (codec, codec_sup, sai_iso, adc_drv, supply, diff) were included
 * here, surface-mount and not fitted in the Seed default; they are no longer included, and the shared blocks in
 * circuits/h7-platform/ are unchanged (the box version still includes them). FORK.md names the difference.
 *
 * PORTS THAT CROSS NO BLOCK BOUNDARY ARE PRUNED (ruling R37e; CLAUDE.md, composition): `./uncrossed-ports.ts`, after
 * the test pads are added, since a test pad can be the only other pin on a block's net. 3V3_D, a Seed contract net, is
 * one of them; `prunedNetNames` tells the contract check of its new name (see that module).
 *
 * PAGE NOTES. A page's notes are text the repair pass writes on the committed sheet, as the h7-pedal's codec
 * page carries its population note (tests/circuits/h7-pedal-codec-note.test.ts binds that sheet to the
 * model's constants). `PAGE_NOTES` names, per block, the lines its page must carry; `NOTES` is all of them,
 * for the bring-up notes (Task 12) to cite.
 */
import { includeNetwork, validateNetwork } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import type { BlockRecord } from "../../lib/model/types.ts"
import { drawingPagesFromNetwork, type DrawingPage } from "../../tools/draught/drawing-pages.ts"
import { PEDAL_PIN_NUMBERS } from "../h7-platform/pedal/build.ts"
import { audioInBlock } from "./blocks/audio-in.ts"
import { audioOutBlock } from "./blocks/audio-out.ts"
import { bypassBlock } from "./blocks/bypass.ts"
import { ioBlock, USB_NOTES } from "./blocks/io.ts"
import { panelBlock } from "./blocks/panel.ts"
import { powerBlock } from "./blocks/power.ts"
import { seedBlock, SEED_SOCKETS } from "./blocks/seed.ts"
import { PROJECT_SYMBOL_LIBRARY } from "../h7-platform/parts.ts"
import { DESIGNATORS } from "./designators.ts"
import { H7_SEED_BENCH_SYMBOL_LIBRARY } from "./junction-symbols.ts"
import { JUNCTIONS } from "./junctions.ts"
import { withTestPoints } from "./test-points.ts"
import { uncrossedPorts, withUncrossedPortsPruned } from "./uncrossed-ports.ts"
import type { PinNumbers } from "../../lib/kicad/from-network.ts"

export { DESIGNATORS } from "./designators.ts"

/**
 * The project symbol libraries this board's pages draw from (design change C4; CR-BENCH-JUNCTION-SYMBOLS): the
 * h7-platform library, which the reused pedal blocks' symbols come from (the PCM3060, the OPA1688, the SN74LVC parts,
 * the TPS7A4901 and TPS7A2433), and the bench's own junction library, `h7_seed_bench`. `make draw` and the page tools
 * read this export (`projectSymbolLibrariesOf`, tools/draught/draw-intent.ts).
 */
export const PROJECT_SYMBOL_LIBRARIES: readonly string[] = [PROJECT_SYMBOL_LIBRARY, H7_SEED_BENCH_SYMBOL_LIBRARY]

/**
 * Pin numbers by kind: the pedal's (`pedal/build.ts`), since every kind here is one the pedal draws, with each junction
 * pin name added to `connector` as itself: a junction's footprint numbers its pads by pin name
 * (CR-BENCH-JUNCTION-FOOTPRINTS) and its symbol its pins (CR-BENCH-JUNCTION-SYMBOLS). The fork's MIDI jacks' T, R and S,
 * which this map carried, are junction pin names too. A name the pedal's map already numbers otherwise refuses.
 */
function junctionPinNumbers(): Readonly<Record<string, string>> {
  const names = [...new Set(JUNCTIONS.flatMap((g) => Object.keys(g.pins)))]
  const clash = names.filter((name) => PEDAL_PIN_NUMBERS.connector?.[name] !== undefined && PEDAL_PIN_NUMBERS.connector[name] !== name)
  if (clash.length > 0) {
    throw new Error(`junction pin names ${clash.join(", ")} are already numbered otherwise in PEDAL_PIN_NUMBERS.connector; a pin's number must be its pad's, so rename the junction pin (CR-BENCH-PIN-NAMES)`)
  }
  return Object.fromEntries(names.map((name) => [name, name]))
}

export const PIN_NUMBERS: PinNumbers = {
  ...PEDAL_PIN_NUMBERS,
  connector: { ...PEDAL_PIN_NUMBERS.connector, ...junctionPinNumbers() },
}

/** The Seed sockets as the board names them, for `checkInterface`. */
export const BOARD_SOCKETS = { J_MOD_A: `seed_${SEED_SOCKETS.a}`, J_MOD_B: `seed_${SEED_SOCKETS.b}` } as const

/** Block prefix -> its network and the caption copperhead draws around its page. */
function blocks(): ReadonlyArray<readonly [string, Network, Readonly<Record<string, string>>, string]> {
  const identity = (n: Network): Record<string, string> => Object.fromEntries(Object.keys(n.ports).map((p) => [p, p]))
  const own = (prefix: string, n: Network, caption: string) => [prefix, n, identity(n), caption] as const
  return [
    own("power", powerBlock(), "Power entry and supplies"),
    own("seed", seedBlock(), "Seed sockets"),
    own("bypass", bypassBlock(), "Jacks and bypass relays"),
    own("audio_in", audioInBlock(), "Input stages and selectors"),
    own("audio_out", audioOutBlock(), "Output stages and selectors"),
    own("panel", panelBlock(), "Control positions, footswitches and LEDs"),
    own("io", ioBlock(), "Expression, HW_REV, MIDI, USB and spares"),
  ]
}

/** One caption per block, one page per block. */
export const PAGE_GROUPS: Readonly<Record<string, string>> = Object.fromEntries(blocks().map(([prefix, , , caption]) => [prefix, caption]))

/**
 * Contract nets nothing on this board loads, so on the board each reaches only its socket pad, made ports of the
 * board so validation accepts the one-pin net (the pedal's SOCKET_ONLY_NETS). USB_EN_N, pin 11: the isolation
 * switch it enables in the full design is not carried (spec "Per function", USB; CR-SEED-USB). The four SAI nets,
 * contract pins 32-35 (socket B pads 12-15): the board codec's path they ran to is not on this board (G343), so each
 * reaches only its socket pad; made socket-only ports as USB_EN_N is, with no header added (ruling R37c).
 */
export const SOCKET_ONLY_NETS: readonly string[] = ["USB_EN_N", "CODEC_DOUT", "CODEC_DIN", "CODEC_LRCK", "CODEC_BCK"]

/** Every block included, each port bound to the root net of its own name, the test pads added; not yet pruned or validated. */
function composedWithTestPads(): Network {
  const components: Component[] = []
  const records: BlockRecord[] = []
  for (const [prefix, network, bindings] of blocks()) {
    const included = includeNetwork(prefix, network, bindings)
    components.push(...included)
    records.push({ prefix, componentIds: included.map((c) => c.id), ports: { ...bindings } })
  }
  const ports = Object.fromEntries(SOCKET_ONLY_NETS.map((net) => [net, net]))
  return withTestPoints({ components, ports, blocks: records })
}

/**
 * Block ports kept although they cross no block boundary, each with its reason (a departure from ruling R37e, recorded in
 * docs/h7-seed-bench/decisions.md CR-BENCH-G343).
 *
 * VIN_9V: U1's and U2's IN pins are KiCad power inputs that nothing on the board drives, so the net needs a PWR_FLAG. With
 * the port pruned the flag must sit on the power page's own net, which has no label; KiCad 10.0.5's schematic parity then
 * names that net after the flag, "unconnected-(#PWR01-Pad1)", while its netlist export, which the board is populated
 * from, names it Net-(D2-K), so DRC's schematic parity fails on all six of its pads (measured, Task 10; renaming the flag
 * #FLG04 changes only the name in the message). Kept as a port, the net keeps its label and its flag on the root, as
 * before G343, and the root's label joins the power sheet's pin to that flag.
 */
export const KEPT_UNCROSSED_PORTS: ReadonlySet<string> = new Set(["VIN_9V"])

/**
 * The board: every block included, each port bound to the root net of its own name; then the test pads, then the pruning;
 * then the whole board validated once. It is composed as the builder's `include()` composes (`includeNetwork` and one
 * block record per block) but not validated until its test pads are on, because since G343 a test pad can be a net's
 * only pin besides one Seed socket pad (3V3_D, Seed pin 38, and its pad TP14), and the board refuses a one-pin net that
 * is not a port.
 */
export function h7SeedBench(): Network {
  const board = withUncrossedPortsPruned(composedWithTestPads(), KEPT_UNCROSSED_PORTS)
  validateNetwork(board)
  return board
}

/**
 * The nets the pruning renamed, the board's name -> the name the fork point gives the same net (`uncrossedPorts`): a
 * change of name and not of connectivity, which the equivalence and contract checks are told of rather than left to
 * report (R37e).
 */
export function prunedNetNames(): ReadonlyMap<string, string> {
  return new Map([...uncrossedPorts(composedWithTestPads(), KEPT_UNCROSSED_PORTS)].map(([fork, board]) => [board, fork]))
}

/** The pin 11 note, for the Seed sockets' page and the USB page. */
const PIN11_NOTE = USB_NOTES.find((n) => n.startsWith("Contract pin 11 USB_EN_N"))
if (PIN11_NOTE === undefined) {
  throw new Error("blocks/io.ts USB_NOTES no longer carries the pin 11 USB_EN_N note; board.ts puts it on the Seed sockets' page, so restore it there")
}

/** Per block, the lines its page carries (written by the repair pass; see the module comment). */
export const PAGE_NOTES: Readonly<Record<string, readonly string[]>> = {
  io: USB_NOTES,
  seed: [PIN11_NOTE],
}

/** Every builder-visible note, once each, for the bring-up notes (Task 12). */
export const NOTES: readonly string[] = [...new Set(Object.values(PAGE_NOTES).flat())]

/** One page per block (design change C3). */
export function drawingPages(): readonly DrawingPage[] {
  return drawingPagesFromNetwork(h7SeedBench(), DESIGNATORS, PIN_NUMBERS, PAGE_GROUPS)
}
