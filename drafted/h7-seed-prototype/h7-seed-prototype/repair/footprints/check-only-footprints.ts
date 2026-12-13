/**
 * The proof for Task 6c's footprint step: between <before-dir> and <after-dir>, every page differs ONLY in the
 * value of a placed symbol's Footprint property, plus the Value of J13 and J15 (controller ruling R15,
 * CR-SEED-FSW-WIRE-PADS). Two independent methods, which must agree or this refuses:
 *
 * 1. Tree: both pages parsed by block (`lib/kicad/sexpr.ts` `parse`, which refuses unbalanced parentheses), walked
 *    in parallel; every list must have the same head and shape, every atom the same value and quoting, except the
 *    allowed ones, each named by page, Reference and property.
 * 2. Lines: both texts split into lines; the line counts must be equal, and every differing line must become equal
 *    to its partner once the one quoted value it carries is cut out of both, so nothing else on that line moved.
 *
 * Also reports, per page, the parenthesis depth at the end of the after page counted outside strings (must be 0,
 * and never negative on the way), and refuses any control character other than tab and newline in either page.
 *
 * usage: bun check-only-footprints.ts <before-dir> <after-dir>      (prints one JSON line per page; exits non-zero
 * on any other difference)
 */
import fs from "node:fs"
import path from "node:path"
import { parse, type SList } from "../../../../../lib/kicad/sexpr.ts"

const PAGES = [
  "power", "seed", "bypass", "audio_in", "audio_out", "codec", "codec_sup", "sai_iso", "adc_drv", "supply", "diff",
  "panel", "io", "h7-seed-prototype",
]
/** R15: Value changes allowed, by page and Reference. */
const VALUE_CHANGES: Readonly<Record<string, readonly string[]>> = { panel: ["J13", "J15"] }

function fail(message: string): never {
  throw new Error(`check-only-footprints.ts: ${message}`)
}

interface Difference {
  readonly where: string
  readonly allowed: boolean
  readonly kind: "Footprint" | "Value" | "other"
}

function referenceOf(symbol: SList): string {
  const p = symbol.lists.find((l) => l.head === "property" && l.atoms[1]?.value === "Reference")
  return p?.atoms[2]?.value ?? "<no reference>"
}

/** Method 1: a parallel walk; `symbol` is the top-level placed symbol the walk is inside, if any. */
function walk(page: string, a: SList, b: SList, trail: string, symbol: string | null, depth: number, out: Difference[]): void {
  if (a.head !== b.head || a.atoms.length !== b.atoms.length || a.lists.length !== b.lists.length) {
    out.push({ where: `${trail}: shape (${a.head} ${a.atoms.length}/${a.lists.length} vs ${b.head} ${b.atoms.length}/${b.lists.length})`, allowed: false, kind: "other" })
    return
  }
  a.atoms.forEach((x, i) => {
    const y = b.atoms[i]
    if (y === undefined || (x.value === y.value && x.quoted === y.quoted)) return
    const prop = a.head === "property" && i === 2 ? a.atoms[1]?.value : undefined
    const kind = prop === "Footprint" ? "Footprint" : prop === "Value" ? "Value" : "other"
    const allowed = symbol !== null && depth === 2 &&
      ((kind === "Footprint" && x.value === "") || (kind === "Value" && (VALUE_CHANGES[page] ?? []).includes(symbol)))
    out.push({ where: `${trail} atom ${i}: "${x.value}" -> "${y.value}"`, allowed, kind })
  })
  a.lists.forEach((x, i) => {
    const y = b.lists[i]
    if (y === undefined) return
    const inSymbol = depth === 0 && x.head === "symbol" && x.lists.some((l) => l.head === "lib_id") ? referenceOf(x) : symbol
    walk(page, x, y, `${trail}/${x.head ?? "()"}${depth === 0 && inSymbol !== null ? `[${inSymbol}]` : ""}`, inSymbol, depth + 1, out)
  })
}

/** Method 2: line by line; each differing line equal to its partner with its quoted strings' contents removed. */
function lineDifferences(before: string, after: string): number {
  const a = before.split("\n")
  const b = after.split("\n")
  if (a.length !== b.length) fail(`line counts differ: ${a.length} vs ${b.length}`)
  let n = 0
  const strip = (line: string) => line.replace(/"(?:[^"\\]|\\.)*"/g, '""')
  a.forEach((line, i) => {
    const other = b[i] ?? ""
    if (line === other) return
    n += 1
    if (strip(line) !== strip(other)) fail(`line ${i + 1} differs outside its quoted values:\n  ${line}\n  ${other}`)
    if (!/\(property "(Footprint|Value)" /.test(line)) fail(`line ${i + 1} differs and is not a Footprint or Value property: ${line}`)
  })
  return n
}

function depthCheck(page: string, text: string): number {
  let depth = 0
  let inString = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i)
    if (ch < 32 && ch !== 9 && ch !== 10) fail(`${page}: control character ${ch} at offset ${i}`)
    if (inString) {
      if (ch === 92) i += 1
      else if (ch === 34) inString = false
      continue
    }
    if (ch === 34) inString = true
    else if (ch === 40) depth += 1
    else if (ch === 41) {
      depth -= 1
      if (depth < 0) fail(`${page}: parenthesis depth below 0 at offset ${i}`)
    }
  }
  return depth
}

function main(argv: readonly string[]): void {
  const [beforeDir, afterDir] = argv
  if (beforeDir === undefined || afterDir === undefined || argv.length !== 2) fail("usage: bun check-only-footprints.ts <before-dir> <after-dir>")
  let bad = false
  for (const page of PAGES) {
    const before = fs.readFileSync(path.join(beforeDir, `${page}.kicad_sch`), "utf8")
    const after = fs.readFileSync(path.join(afterDir, `${page}.kicad_sch`), "utf8")
    depthCheck(page, before)
    const depth = depthCheck(page, after)
    const diffs: Difference[] = []
    walk(page, parse(before), parse(after), page, null, 0, diffs)
    const lines = lineDifferences(before, after)
    const disallowed = diffs.filter((d) => !d.allowed)
    const footprints = diffs.filter((d) => d.allowed && d.kind === "Footprint").length
    const values = diffs.filter((d) => d.allowed && d.kind === "Value").map((d) => d.where)
    const agree = lines === diffs.length
    console.log(JSON.stringify({ page, footprintChanges: footprints, valueChanges: values, otherChanges: disallowed.map((d) => d.where), treeDifferences: diffs.length, lineDifferences: lines, methodsAgree: agree, finalDepth: depth }))
    if (disallowed.length > 0 || !agree || depth !== 0) bad = true
  }
  if (bad) fail("a page differs in more than its Footprint fields (and J13/J15's Value), or the two counts disagree, or its depth is not 0")
}

main(process.argv.slice(2))
