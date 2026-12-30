/**
 * Junction symbols of the h7 Seed bench board (plan Task 3; CR-BENCH-JUNCTION-SYMBOLS in docs/h7-seed-bench/decisions.md).
 *
 * A junction's footprint numbers its pads by pin name (CR-BENCH-JUNCTION-FOOTPRINTS: `GND`, `NODE`, `T`, `+9V`...), and a
 * schematic pin's number has to be its pad's number, so no stock symbol fits: `Connector_Generic:Conn_01x0N` numbers its pins
 * 1 to N. Each symbol here is that installed generic symbol, read from the KiCad install when the library is written, with
 * only its name, its Value and each pin's name and number replaced (pin k takes the k-th pin name, in pad order). Its
 * geometry is the stock symbol's.
 *
 * The library is `h7_seed_bench.kicad_sym` beside this file, nickname `h7_seed_bench` (the footprint library's).
 * `bun circuits/h7-seed-bench/junction-symbols.ts` rewrites it; integration/circuits/h7-seed-bench-junctions.test.ts compares it
 * byte for byte.
 */
import fs from "node:fs"
import path from "node:path"
import { defaultSymbolDir } from "../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../lib/kicad/netlist.ts"
import { librarySymbols } from "../../lib/kicad/symbol-library.ts"
import { JUNCTION_SPECS, type JunctionFootprintSpec } from "./junction-footprints.ts"

export const H7_SEED_BENCH_SYMBOL_LIBRARY = path.join(import.meta.dir, "h7_seed_bench.kicad_sym")

/** Pin list (joined by "-") to libId; the symbol is named as its footprint is. */
export const JUNCTION_SYMBOLS: Readonly<Record<string, string>> = Object.fromEntries(
  JUNCTION_SPECS.map((entry) => [entry.pins.join("-"), `h7_seed_bench:${entry.name}`]),
)

function installedGeneric(count: number): string {
  const root = process.env["KICAD_SYMBOLS"] ?? defaultSymbolDir(KICAD_CLI)
  const file = path.join(root, "Connector_Generic.kicad_sym")
  if (!fs.existsSync(file)) {
    throw new Error(`installed symbol library ${file} is missing; install KiCad or set KICAD_SYMBOLS. Junction symbols are copied from it, never typed`)
  }
  const name = `Conn_01x0${count}`
  const block = librarySymbols(fs.readFileSync(file, "utf8")).get(name)
  if (block === undefined) throw new Error(`${file} has no symbol ${name}; the KiCad library changed, re-verify the junction symbols`)
  return block
}

/** Replaces `from` with `to`, refusing unless `from` occurs exactly `times` times: a silent partial rename is a wrong symbol. */
function replaceExactly(text: string, from: string, to: string, times: number): string {
  const found = text.split(from).length - 1
  if (found !== times) {
    throw new Error(`junction symbol: expected ${times} occurrence(s) of ${from} in the installed generic symbol, found ${found}; the KiCad library changed, re-verify`)
  }
  return text.split(from).join(to)
}

/** One junction's symbol block, indented as a library member. */
export function junctionSymbol(entry: JunctionFootprintSpec): string {
  const generic = `Conn_01x0${entry.pins.length}`
  let block = installedGeneric(entry.pins.length)
  block = replaceExactly(block, `(symbol "${generic}"`, `(symbol "${entry.name}"`, 1)
  block = replaceExactly(block, `(symbol "${generic}_1_1"`, `(symbol "${entry.name}_1_1"`, 1)
  block = replaceExactly(block, `(property "Value" "${generic}"`, `(property "Value" "${entry.name}"`, 1)
  entry.pins.forEach((pin, index) => {
    block = replaceExactly(block, `(name "Pin_${index + 1}"`, `(name "${pin}"`, 1)
    block = replaceExactly(block, `(number "${index + 1}"`, `(number "${pin}"`, 1)
  })
  return block
}

/** The whole `.kicad_sym` text. */
export function junctionSymbolLibrary(): string {
  const body = JUNCTION_SPECS.map((entry) => `\t${junctionSymbol(entry)}\n`).join("")
  return `(kicad_symbol_lib\n\t(version 20251024)\n\t(generator "h7_seed_bench_junction")\n\t(generator_version "10.0")\n${body})\n`
}

if (import.meta.main) fs.writeFileSync(H7_SEED_BENCH_SYMBOL_LIBRARY, junctionSymbolLibrary())
