/**
 * The through-hole Daisy Seed bench board, h7-seed-bench (h7 Seed prototype plan, Task 10): every block
 * of `blocks/` `include()`d once, each port bound to the root net of its own name, each block drawn as its own
 * page. Model-authoritative: the drawing is derived from this file (TOOLING.md step 0), as the h7-pedal's is
 * (`circuits/h7-platform/pedal-board.ts`, whose pattern this follows).
 *
 * THE MODEL IS THE WHOLE PHYSICAL BOARD (spec "The board"): the board codec's path is in it, surface-mount
 * and not fitted in the Seed default. Which parts each configuration fits is `./manifest.ts`, checked by
 * `./population.ts` (tests/circuits/h7-seed-bench.test.ts).
 *
 * THE CODEC PATH IS SIX PAGES, NOT ONE. include() refuses a network that itself holds blocks (nested
 * composition is not drawn), so `blocks/codec-path.ts` hands the board its six blocks (`codecPathParts`) and
 * the board includes each directly, under the prefix `codecPathBlock()` gives it, so the ids match Task 6's.
 *
 * PAGE NOTES. A page's notes are text the repair pass writes on the committed sheet, as the h7-pedal's codec
 * page carries its population note (tests/circuits/h7-pedal-codec-note.test.ts binds that sheet to the
 * model's constants). `PAGE_NOTES` names, per block, the lines its page must carry; `NOTES` is all of them,
 * for the bring-up notes (Task 12) to cite.
 */
import { circuit } from "../../lib/model/index.ts"
import type { Network } from "../../lib/model/index.ts"
import { drawingPagesFromNetwork, type DrawingPage } from "../../tools/draught/drawing-pages.ts"
import { PEDAL_PIN_NUMBERS } from "../h7-platform/pedal/build.ts"
import { CODEC10_SHEET_NOTE, NOT_FITTED_PARTS } from "../h7-platform/pedal-population.ts"
import { audioInBlock } from "./blocks/audio-in.ts"
import { audioOutBlock } from "./blocks/audio-out.ts"
import { bypassBlock } from "./blocks/bypass.ts"
import { codecPathParts } from "./blocks/codec-path.ts"
import { ioBlock, USB_NOTES } from "./blocks/io.ts"
import { panelBlock } from "./blocks/panel.ts"
import { powerBlock } from "./blocks/power.ts"
import { seedBlock, SEED_SOCKETS } from "./blocks/seed.ts"
import { PROJECT_SYMBOL_LIBRARY } from "../h7-platform/parts.ts"
import { DESIGNATORS } from "./designators.ts"
import { H7_SEED_BENCH_SYMBOL_LIBRARY } from "./junction-symbols.ts"
import { JUNCTIONS } from "./junctions.ts"
import { withTestPoints } from "./test-points.ts"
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

const NOT_FITTED = "board codec build only"

/** Block prefix -> its network and the caption copperhead draws around its page. */
function blocks(): ReadonlyArray<readonly [string, Network, Readonly<Record<string, string>>, string]> {
  const identity = (n: Network): Record<string, string> => Object.fromEntries(Object.keys(n.ports).map((p) => [p, p]))
  const own = (prefix: string, n: Network, caption: string) => [prefix, n, identity(n), caption] as const
  const codecCaptions: Readonly<Record<string, string>> = {
    codec: `Codec PCM3060 (${NOT_FITTED})`,
    codec_sup: `Codec supply, clock and reset (${NOT_FITTED})`,
    sai_iso: `SAI domain isolation (${NOT_FITTED})`,
    adc_drv: `ADC drivers (${NOT_FITTED})`,
    supply: `Codec path 5V_A (${NOT_FITTED})`,
    diff: `Difference amplifiers (${NOT_FITTED})`,
  }
  const codec = codecPathParts().map((p) => {
    const caption = codecCaptions[p.prefix]
    if (caption === undefined) {
      throw new Error(`board.ts has no page caption for codec-path block "${p.prefix}"; add one to codecCaptions. Not defaulted: a page needs its caption`)
    }
    return [p.prefix, p.network, p.bindings, caption] as const
  })
  return [
    own("power", powerBlock(), "Power entry and supplies"),
    own("seed", seedBlock(), "Seed sockets"),
    own("bypass", bypassBlock(), "Jacks and bypass relays"),
    own("audio_in", audioInBlock(), "Input stages and selectors"),
    own("audio_out", audioOutBlock(), "Output stages and selectors"),
    ...codec,
    own("panel", panelBlock(), "Control positions, footswitches and LEDs"),
    own("io", ioBlock(), "Expression, HW_REV, MIDI, USB and spares"),
  ]
}

/** One caption per block, one page per block. */
export const PAGE_GROUPS: Readonly<Record<string, string>> = Object.fromEntries(blocks().map(([prefix, , , caption]) => [prefix, caption]))

/**
 * Contract nets nothing on this board loads, so on the board each reaches only its socket pad, made ports of the
 * board so validation accepts the one-pin net (the pedal's SOCKET_ONLY_NETS). USB_EN_N, pin 11: the isolation
 * switch it enables in the full design is not carried (spec "Per function", USB; CR-SEED-USB).
 */
export const SOCKET_ONLY_NETS: readonly string[] = ["USB_EN_N"]

/** The board: every block included, each port bound to the root net of its own name (the codec path's as Task 6 binds them). */
export function h7SeedBench(): Network {
  const builder = circuit()
  for (const [prefix, network, bindings] of blocks()) builder.include(prefix, network, bindings)
  for (const net of SOCKET_ONLY_NETS) builder.port(net, net)
  return withTestPoints(builder.done())
}

/** The pin 11 note, for the Seed sockets' page and the USB page. */
const PIN11_NOTE = USB_NOTES.find((n) => n.startsWith("Contract pin 11 USB_EN_N"))
if (PIN11_NOTE === undefined) {
  throw new Error("blocks/io.ts USB_NOTES no longer carries the pin 11 USB_EN_N note; board.ts puts it on the Seed sockets' page, so restore it there")
}

/**
 * The codec page's population note: the h7 pedal's, carried unchanged because the codec blocks are the pedal's
 * (CR-SEED-CODEC-NOTE; CR-PEDAL-POPULATION, class 1). One line per not-fitted part from `NOT_FITTED_PARTS`, then
 * CODEC-10's sheet note, as `repair/codec/layout.py` writes them.
 */
const CODEC_POPULATION_NOTE: readonly string[] = [
  "Not fitted, not modelled and not drawn (CR-PEDAL-POPULATION, class 1):",
  ...NOT_FITTED_PARTS.map((p) => `- ${p.id}: ${p.what}`),
  "CODEC-10's sheet note:",
  CODEC10_SHEET_NOTE,
]

/** Per block, the lines its page carries (written by the repair pass; see the module comment). */
export const PAGE_NOTES: Readonly<Record<string, readonly string[]>> = {
  io: USB_NOTES,
  seed: [PIN11_NOTE],
  codec: CODEC_POPULATION_NOTE,
}

/** Every builder-visible note, once each, for the bring-up notes (Task 12). */
export const NOTES: readonly string[] = [...new Set(Object.values(PAGE_NOTES).flat())]

/** One page per block (design change C3). */
export function drawingPages(): readonly DrawingPage[] {
  return drawingPagesFromNetwork(h7SeedBench(), DESIGNATORS, PIN_NUMBERS, PAGE_GROUPS)
}
