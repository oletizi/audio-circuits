/**
 * The generated parts of the bench board's bring-up notes, `docs/h7-seed-bench/bring-up.md` (bench plan Task 12).
 *
 * The notes are prose a person reads, with seven regions that are not typed but written by this module from the model and
 * the fab package, each between a `<!-- generated:<name> begin -->` and `<!-- generated:<name> end -->` marker:
 *
 * - `wiring`: one table per junction group, from `JUNCTIONS` and `OFF_BOARD` (pad, net, the wired part's terminal), with
 *   both fits' tables for a control position;
 * - `pull-ups`: which pull-up resistor goes with which position, from `BOARD_CONTROL_FITS` (the button option fits it);
 * - `selectors`: the four selector headers set to the Seed side, from `MANIFEST.selectors`;
 * - `test-pads`: every test pad and ground loop on the board, read off `h7SeedBench()`;
 * - `usb-rule`: the drawn pages' notes (`NOTES`) that state the USB data links' operating rule, verbatim;
 * - `page-notes`: the drawn pages' other notes for the builder, verbatim;
 * - `size`: the board size and the price-break line, copied from the fab package's MANIFEST.txt, never retyped.
 *
 * `bun circuits/h7-seed-bench/bring-up.ts` rewrites those regions in place; tests/circuits/h7-seed-bench-bring-up.test.ts
 * holds that the committed notes equal what this module writes, and re-derives the wiring rows from `OFF_BOARD` itself.
 */
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, NOTES, h7SeedBench } from "./board.ts"
import { JUNCTIONS, junctionBoardId } from "./junctions.ts"
import type { JunctionGroup } from "./junctions.ts"
import { BOARD_CONTROL_FITS, MANIFEST } from "./manifest.ts"
import { OFF_BOARD } from "./off-board.ts"
import type { OffBoardItem } from "./off-board.ts"
import { isTestPad } from "./test-points.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
export const BRING_UP_PATH = path.join(ROOT, "docs/h7-seed-bench/bring-up.md")
export const FAB_MANIFEST_PATH = path.join(ROOT, "drafted/h7-seed-bench/h7-seed-bench/fab/MANIFEST.txt")

/** Shown in a wiring row whose pad the fit leaves without a wire. */
export const NOT_WIRED = "not wired in this fit"

const JACK: Readonly<Record<string, string>> = {
  T: "tip", R: "ring", S: "sleeve",
  TN: "the tip's switched contact (tip-normal)", RN: "the ring's switched contact (ring-normal)",
}
const POT: Readonly<Record<string, string>> = {
  ccw: "the end lug the wiper reaches with the shaft turned fully anticlockwise, seen from the shaft end",
  wiper: "the wiper (the moving contact)",
  cw: "the end lug the wiper reaches with the shaft turned fully clockwise, seen from the shaft end",
}
const BUTTON: Readonly<Record<string, string>> = { "1": "a leg on one side", "2": "a leg on the other side" }
const DC_JACK: Readonly<Record<string, string>> = { "1": "the centre pin", "2": "the sleeve (the outer barrel contact)" }

/** The junctions by kind, named in full: a junction not listed here is refused, never given another kind's words. */
const JUNCTION_KIND: Readonly<Record<string, string>> = {
  power_jn_9v: "dc",
  bypass_jn_in_l: "jack", bypass_jn_in_r: "jack", bypass_jn_out_l: "jack", bypass_jn_out_r: "jack",
  io_jn_exp: "jack", io_jn_midi_out: "jack", io_jn_midi_in: "jack",
  panel_jn_pos1: "position", panel_jn_pos2: "position", panel_jn_pos3: "position",
  panel_jn_pos4: "position", panel_jn_pos5: "position", panel_jn_pos6: "position",
  panel_jn_fsw1: "footswitch", panel_jn_fsw2: "footswitch",
}

/** Terminal words per junction kind and fit. */
const WORDS: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>> = {
  dc: { always: DC_JACK },
  jack: { always: JACK },
  position: { pot: POT, button: BUTTON },
  footswitch: { always: BUTTON },
}

/** Plain words for a wired part's terminal; refuses an unknown junction, fit or terminal rather than borrowing words. */
export function terminalWords(junction: string, fit: string, pin: string): string {
  const where = "circuits/h7-seed-bench/bring-up.ts"
  const kind = JUNCTION_KIND[junction]
  if (kind === undefined) {
    throw new Error(`bring-up: junction ${junction} has no kind in JUNCTION_KIND (${where}); add it there. Not defaulted: another kind's words would tell the owner to wire the wrong contact`)
  }
  const words = WORDS[kind]?.[fit]
  if (words === undefined) {
    throw new Error(`bring-up: no terminal words for the "${fit}" fit of a ${kind} junction (${junction}); add them to WORDS in ${where}. Not defaulted: another fit's words would name the wrong part's contacts`)
  }
  const said = words[pin]
  if (said === undefined) {
    throw new Error(
      `bring-up: no words for terminal "${pin}" of the ${fit} fit at ${junction}; add them to WORDS in ${where}. ` +
        "Not defaulted: the owner wires by these words, and a bare pin name is what they exist to explain",
    )
  }
  return said
}

const FIT_TITLES: Readonly<Record<string, string>> = { pot: "If a pot is fitted", button: "If a button is fitted" }

/** The heading over a fit's table: none for `always`, refused for a fit it does not know. */
function fitTitle(fit: string): string | undefined {
  if (fit === "always") return undefined
  const title = FIT_TITLES[fit]
  if (title === undefined) {
    throw new Error(`bring-up: fit "${fit}" has no title in FIT_TITLES (circuits/h7-seed-bench/bring-up.ts); add one there. Not defaulted: an untitled table would not say which fit it wires`)
  }
  return title
}

function designator(id: string): string {
  const d = DESIGNATORS[id]
  if (d === undefined) throw new Error(`bring-up: ${id} has no designator in circuits/h7-seed-bench/designators.ts`)
  return d
}

function itemFor(g: JunctionGroup): OffBoardItem {
  const item = OFF_BOARD.find((i) => i.junction === junctionBoardId(g))
  if (item === undefined) throw new Error(`bring-up: junction ${junctionBoardId(g)} has no item in OFF_BOARD (circuits/h7-seed-bench/off-board.ts)`)
  return item
}

/** One wiring row: the pad, its net, and the wired part's terminal on it (undefined where the fit wires nothing). */
export interface WiringRow {
  readonly pad: string
  readonly net: string
  readonly terminal: string | undefined
}

/** The rows of one junction's table for one fit, in pad order. */
export function wiringRows(g: JunctionGroup, fit: string): readonly WiringRow[] {
  const wired = itemFor(g).fits[fit]
  if (wired === undefined) throw new Error(`bring-up: ${junctionBoardId(g)} has no "${fit}" fit`)
  return Object.entries(g.pins).map(([pad, net]) => {
    const terminals = Object.entries(wired.wiring).filter(([, p]) => p === pad).map(([t]) => t)
    if (terminals.length > 1) throw new Error(`bring-up: two terminals (${terminals.join(", ")}) of ${wired.component.id} go to pad ${pad}`)
    return { pad, net, terminal: terminals[0] }
  })
}

function wiringTable(g: JunctionGroup, fit: string): string[] {
  const wired = itemFor(g).fits[fit]
  if (wired === undefined) throw new Error(`bring-up: ${junctionBoardId(g)} has no "${fit}" fit`)
  const mpn = wired.component.part?.mpn
  if (mpn === undefined) throw new Error(`bring-up: ${wired.component.id} has no MPN; the notes name the part the owner wires (circuits/h7-seed-bench/off-board.ts)`)
  const part = `${wired.component.id}, ${mpn}`
  const title = fitTitle(fit)
  const lines = title === undefined ? [`The part: ${part}.`, ""] : [`${title} (${part}):`, ""]
  lines.push("| Pad | Net | Wire it to |", "| --- | --- | --- |")
  for (const row of wiringRows(g, fit)) {
    const to = row.terminal === undefined ? NOT_WIRED : `\`${row.terminal}\`: ${terminalWords(junctionBoardId(g), fit, row.terminal)}`
    lines.push(`| ${row.pad} | ${row.net} | ${to} |`)
  }
  lines.push("")
  return lines
}

/** The `wiring` region: one table per junction group, both fits' for a control position. */
export function wiringRegion(): string {
  const lines: string[] = []
  for (const g of JUNCTIONS) {
    lines.push(`### ${designator(junctionBoardId(g))}: ${g.item}`, "")
    for (const fit of Object.keys(itemFor(g).fits)) lines.push(...wiringTable(g, fit))
  }
  return lines.join("\n").trimEnd()
}

/** The `pull-ups` region: each position's pull-up, fitted with a button only, and its always-fitted button return. */
export function pullUpRegion(): string {
  const lines = ["| Position | Junction | Pull-up (10.0 kOhm) | With a pot | With a button | Button return R_BTN (always fitted) |", "| --- | --- | --- | --- | --- | --- |"]
  BOARD_CONTROL_FITS.forEach((alt, i) => {
    const n = i + 1
    const pot = alt.options["pot"]; const pullUp = alt.options["button"]?.[0]
    if (pot === undefined || pot.length !== 0 || pullUp === undefined || alt.options["button"]?.length !== 1) {
      throw new Error(`bring-up: ${alt.id} is no longer "pot fits nothing, button fits one pull-up" (circuits/h7-seed-bench/blocks/panel.ts CONTROL_FITS); rewrite the R_PU rule in the notes`)
    }
    const pu = designator(pullUp)
    lines.push(`| POS${n} | ${designator(`panel_jn_pos${n}`)} | ${pu} | leave ${pu} out | fit ${pu} | ${designator(`panel_r_btn${n}`)} |`)
  })
  return lines.join("\n")
}

/** The `selectors` region: the four selector headers and the setting this board is built for. */
export function selectorRegion(): string {
  const settings = MANIFEST.selectors["seed-default"]
  if (settings === undefined) throw new Error("bring-up: MANIFEST has no seed-default selector settings (circuits/h7-seed-bench/manifest.ts)")
  const lines = ["| Selector | Shunt across |", "| --- | --- |"]
  for (const s of settings) {
    const shunt = SELECTOR_SHUNT[s.side]
    if (shunt === undefined) {
      throw new Error(`bring-up: selector ${s.header} is set to side "${s.side}", which SELECTOR_SHUNT (circuits/h7-seed-bench/bring-up.ts) has no shunt position for; add it there. Not defaulted: the notes would put the shunt on the wrong side`)
    }
    lines.push(`| ${designator(s.header)} | ${shunt} |`)
  }
  return lines.join("\n")
}

/** Where the shunt goes for each selector side (population.ts: pin 1 the Seed side, 2 the centre, 3 the codec side). */
const SELECTOR_SHUNT: Readonly<Record<string, string>> = { seed: "pins 1 and 2 (pin 1 is the Seed side, pin 2 the centre)" }

/** The `test-pads` region: every test pad on the board, its silkscreen label and its net. */
export function testPadRegion(): string {
  const lines = ["| Pad | Label | Net |", "| --- | --- | --- |"]
  for (const c of h7SeedBench().components.filter(isTestPad)) {
    const pin = c.units[0]?.pins["1"]
    if (pin === undefined || pin.kind !== "net") throw new Error(`bring-up: test pad ${c.id} has no net on its one pin`)
    const label = c.part?.value
    if (label === undefined) throw new Error(`bring-up: test pad ${c.id} has no Value, so no silkscreen label (circuits/h7-seed-bench/test-points.ts)`)
    lines.push(`| ${designator(c.id)} | ${label} | ${pin.net} |`)
  }
  return lines.join("\n")
}

/** The notes that state the USB data links' operating rule, by their opening words; each must match exactly one note. */
const USB_RULE_OPENINGS: readonly string[] = ["The USB data links are off by default.", "Each shunt goes along a row of the 2 x 2 header"]

function isUsbRule(note: string): boolean {
  return USB_RULE_OPENINGS.some((o) => note.startsWith(o))
}

/** The `usb-rule` region: the drawn pages' notes that state the USB operating rule, verbatim. */
export function usbRuleRegion(): string {
  for (const o of USB_RULE_OPENINGS) {
    const n = NOTES.filter((note) => note.startsWith(o)).length
    if (n !== 1) {
      throw new Error(`bring-up: ${n} of the drawn pages' notes (board.ts NOTES) open "${o}", expected one; update USB_RULE_OPENINGS in circuits/h7-seed-bench/bring-up.ts. Not defaulted: the USB operating rule must reach the builder`)
    }
  }
  return NOTES.filter(isUsbRule).map((n) => `- ${n}`).join("\n")
}

/** The `page-notes` region: the drawn pages' other notes for the builder, verbatim. */
export function pageNotesRegion(): string {
  return NOTES.filter((n) => !isUsbRule(n)).map((n) => `- ${n}`).join("\n")
}

/** The fab package's lines that start with `prefix`, exactly one; refuses none or several. */
export function fabManifestLine(prefix: string): string {
  if (!fs.existsSync(FAB_MANIFEST_PATH)) throw new Error(`bring-up: ${FAB_MANIFEST_PATH} is missing; make -C drafted/h7-seed-bench/h7-seed-bench pcb-fab writes it`)
  const hits = fs.readFileSync(FAB_MANIFEST_PATH, "utf8").split("\n").filter((l) => l.startsWith(prefix))
  const [line] = hits
  if (hits.length !== 1 || line === undefined) throw new Error(`bring-up: ${FAB_MANIFEST_PATH} has ${hits.length} lines starting "${prefix}", expected one`)
  return line
}

/** The `size` region: the fab manifest's size and price-break lines, as written there. */
export function sizeRegion(): string {
  return ["```", fabManifestLine("size: "), fabManifestLine("100 x 100 mm price break: "), "```"].join("\n")
}

export const REGIONS: Readonly<Record<string, () => string>> = {
  wiring: wiringRegion, "pull-ups": pullUpRegion, selectors: selectorRegion, "test-pads": testPadRegion,
  "usb-rule": usbRuleRegion, "page-notes": pageNotesRegion, size: sizeRegion,
}

const begin = (name: string): string => `<!-- generated:${name} begin -->`
const end = (name: string): string => `<!-- generated:${name} end -->`

/** The text between a region's markers in `doc`; refuses a missing, repeated or misordered marker. */
export function regionText(doc: string, name: string): string {
  const b = doc.split(begin(name)); const e = doc.split(end(name))
  if (b.length !== 2 || e.length !== 2) throw new Error(`bring-up: ${BRING_UP_PATH} must hold "${begin(name)}" and "${end(name)}" once each`)
  const start = doc.indexOf(begin(name)) + begin(name).length; const stop = doc.indexOf(end(name))
  if (stop < start) throw new Error(`bring-up: the end marker of region ${name} comes before its begin marker`)
  return doc.slice(start, stop).replace(/^\n/, "").replace(/\n$/, "")
}

/** `doc` with every region rewritten from the model. */
export function withRegions(doc: string): string {
  let out = doc
  for (const [name, make] of Object.entries(REGIONS)) {
    regionText(out, name)
    const start = out.indexOf(begin(name)) + begin(name).length; const stop = out.indexOf(end(name))
    out = `${out.slice(0, start)}\n${make()}\n${out.slice(stop)}`
  }
  return out
}

if (import.meta.main) {
  fs.writeFileSync(BRING_UP_PATH, withRegions(fs.readFileSync(BRING_UP_PATH, "utf8")))
  console.log(`rewrote the generated regions of ${BRING_UP_PATH}`)
}
