/**
 * Published tolerances, and their worst-case stack-ups (the owner, 2026-12-20: "use industry
 * standard tolerances"; spec, "Where the limits come from").
 *
 * Three sources, each read where this repository already keeps it:
 * - cad/tolerances.json: PCBWay's published board tolerances, and Tayda's drilled-diameter
 *   tolerance entered as MISSING (Tayda states none);
 * - cad/enclosures/tayda-125B.json: Tayda's drilling position tolerance (face, sides) and the
 *   A-5165 datasheet's general tolerance block, by decimal class;
 * - tools/cad/iso2768.ts: ISO 2768-1 class m, for a dimension whose source states none.
 *
 * Names: `tayda-drill-position-face|side`, `a5165-general-<class>` (class "0", "0.0", "0.00",
 * the number of decimals the datasheet prints), `iso2768m:<nominal>`, and the tolerances.json
 * names; an entry with `percent` takes its nominal after a colon. A name ending `/2` is half its
 * tolerance, for a position taken from the middle of a toleranced length (a side hole centred on
 * the casting's height L puts L's tolerance on it halved). A name ending `*<w>` is its tolerance
 * times w, the direction cosine of a distance along which the tolerance acts (a shift d moves a
 * distance at angle theta to it by d cos theta). A name with `@<tag>` before any weight names
 * which body's dimension it is (`pcbway-hole-position@POT2`), so two bodies' terms of one kind stay
 * two terms. A stack is the plain sum (worst case). A missing contributor is listed in `missing`, never counted as zero.
 */
import fs from "node:fs"
import path from "node:path"
import { defaultEnclosureSpecPath, loadEnclosureSpec } from "./enclosure.ts"
import { repoRoot } from "./env.ts"
import { iso2768m } from "./iso2768.ts"

export interface Tolerance {
  name: string
  mm: number
  source: string
  url: string
}

interface Entry {
  readonly name: string
  readonly mm?: number
  readonly percent?: number
  readonly missing?: string
  readonly source: string
  readonly url: string
}

const TAYDA_GUIDE = "https://www.taydaelectronics.com/hardware-tools/enclosures/enclosure-custom-drill-service.html"
const A5165 = "https://www.taydaelectronics.com/datasheets/files/TAYDA-A-5165.pdf"
const ISO_2768 = "https://www.iso.org/standard/7748.html"

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

export function defaultTolerancesPath(): string {
  return path.join(repoRoot(), "cad", "tolerances.json")
}

function readEntries(file: string): Entry[] {
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  const list = isRecord(raw) ? raw["tolerances"] : undefined
  if (!Array.isArray(list)) throw new Error(`${file}: "tolerances" must be an array`)
  return list.map((v: unknown, i): Entry => {
    const w = `${file}: tolerances[${i}]`
    if (!isRecord(v)) throw new Error(`${w} must be an object`)
    const name = v["name"]
    const source = v["source"]
    const url = v["url"]
    if (typeof name !== "string" || typeof source !== "string" || typeof url !== "string" || source.trim() === "" || !url.startsWith("https://")) {
      throw new Error(`${w}: every tolerance needs a name, its source and an https URL`)
    }
    const kinds = ["mm", "percent", "missing"].filter((k) => v[k] !== undefined)
    if (kinds.length !== 1) throw new Error(`${w} (${name}): give exactly one of mm, percent or missing (got ${kinds.join(", ") || "none"})`)
    const mm = v["mm"]
    const percent = v["percent"]
    const missing = v["missing"]
    if (mm !== undefined && (typeof mm !== "number" || !(mm >= 0))) throw new Error(`${w} (${name}): mm must be a non-negative number`)
    if (percent !== undefined && (typeof percent !== "number" || !(percent >= 0))) throw new Error(`${w} (${name}): percent must be a non-negative number`)
    if (missing !== undefined && (typeof missing !== "string" || missing.trim() === "")) throw new Error(`${w} (${name}): missing must say why the value is absent`)
    return {
      name,
      source,
      url,
      ...(typeof mm === "number" ? { mm } : {}),
      ...(typeof percent === "number" ? { percent } : {}),
      ...(typeof missing === "string" ? { missing } : {}),
    }
  })
}

/** Every tolerance with a fixed value: tolerances.json's own plus those read from the enclosure spec. */
function fixedEntries(file: string = defaultTolerancesPath()): Entry[] {
  const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
  // loadEnclosureSpec refuses a spec without these cites; the source names the cite rather than repeating it.
  const at = (key: string): string => `${spec.name} enclosure spec, cite.${key}`
  const fromSpec: Entry[] = [
    { name: "tayda-drill-position-face", mm: spec.drill_tolerance_mm.face, source: `Tayda drill-service guide p. 10-11, top face (${at("drill_tolerance_mm")})`, url: TAYDA_GUIDE },
    { name: "tayda-drill-position-side", mm: spec.drill_tolerance_mm.side, source: `Tayda drill-service guide p. 10-11, side faces (${at("drill_tolerance_mm")})`, url: TAYDA_GUIDE },
    ...Object.entries(spec.tolerance.general_mm).map(([cls, mm]) => ({ name: `a5165-general-${cls}`, mm, source: `Tayda datasheet TAYDA-A-5165 general tolerance, class ${cls} (${at("tolerance")})`, url: A5165 })),
  ]
  const own = readEntries(file)
  for (const e of own) {
    if (fromSpec.some((s) => s.name === e.name)) throw new Error(`${file}: "${e.name}" is read from the enclosure spec; do not enter it again`)
  }
  return [...fromSpec, ...own]
}

/** The tolerances with a value (missing ones excluded); parametric ones are listed by their base name with the percent. */
export function loadTolerances(file: string = defaultTolerancesPath()): Tolerance[] {
  return fixedEntries(file)
    .filter((e) => e.mm !== undefined)
    .map((e) => ({ name: e.name, mm: e.mm ?? NaN, source: e.source, url: e.url }))
}

type Resolved = { tol: Tolerance } | { missing: string }

function resolve(name: string, entries: readonly Entry[]): Resolved {
  const weighted = /^(.*)\*([0-9.]+)$/.exec(name)
  if (weighted !== null) {
    const w = Number(weighted[2])
    if (!Number.isFinite(w) || w < 0 || w > 1) throw new Error(`tolerance "${name}": the weight after * is a direction cosine, from 0 to 1`)
    const r = resolve(weighted[1] ?? "", entries)
    return "tol" in r ? { tol: { name, mm: r.tol.mm * w, source: `${r.tol.source}, times ${w} (the direction cosine of the distance it acts along)`, url: r.tol.url } } : { missing: weighted[1] ?? name }
  }
  const at = name.indexOf("@")
  if (at > 0) {
    const r = resolve(name.slice(0, at), entries)
    return "tol" in r ? { tol: { name, mm: r.tol.mm, source: `${r.tol.source}, for ${name.slice(at + 1)}`, url: r.tol.url } } : { missing: name.slice(0, at) }
  }
  if (name.endsWith("/2")) {
    const r = resolve(name.slice(0, -2), entries)
    return "tol" in r ? { tol: { name, mm: r.tol.mm / 2, source: `half of ${r.tol.source} (a position at the middle of the toleranced length)`, url: r.tol.url } } : { missing: name }
  }
  const [base, nominalText] = name.split(":")
  const nominal = nominalText === undefined ? undefined : Number(nominalText)
  if (nominalText !== undefined && (nominal === undefined || !Number.isFinite(nominal))) throw new Error(`tolerance "${name}": the nominal after the colon is not a number`)
  if (base === "iso2768m") {
    if (nominal === undefined) throw new Error(`tolerance "${name}": ISO 2768-m needs the nominal dimension, e.g. iso2768m:10.35`)
    const t = iso2768m(nominal)
    return { tol: { name, mm: t.tolMm, source: `${t.cite}, nominal ${nominal} mm`, url: ISO_2768 } }
  }
  const e = entries.find((x) => x.name === base)
  if (e === undefined) {
    throw new Error(`no tolerance named "${name}"; known: ${[...entries.map((x) => (x.percent !== undefined ? `${x.name}:<nominal>` : x.name)), "iso2768m:<nominal>"].join(", ")}. Add it to cad/tolerances.json with its source.`)
  }
  if (e.missing !== undefined) return { missing: name }
  if (e.percent !== undefined) {
    if (nominal === undefined) throw new Error(`tolerance "${name}" is a percentage (${e.percent}%) and needs the nominal after a colon`)
    return { tol: { name, mm: (Math.abs(nominal) * e.percent) / 100, source: `${e.source}; ${e.percent}% of ${nominal} mm`, url: e.url } }
  }
  if (nominal !== undefined) throw new Error(`tolerance "${name}" is a fixed value; give it without a nominal`)
  return { tol: { name, mm: e.mm ?? NaN, source: e.source, url: e.url } }
}

/** Why a missing tolerance is missing, for the report. */
export function missingReason(name: string): string {
  const e = fixedEntries().find((x) => x.name === name.replace(/[*@].*$/, "").replace(/\/2$/, "").split(":")[0])
  if (e === undefined) throw new Error(`no tolerance named "${name}"`)
  if (e.missing === undefined) throw new Error(`tolerance "${name}" is not missing (it has a value); only a missing one has a reason to report`)
  return e.missing
}

export function stack(names: readonly string[]): { mm: number; contributors: Tolerance[]; missing: string[] } {
  const entries = fixedEntries()
  const contributors: Tolerance[] = []
  const missing: string[] = []
  for (const n of names) {
    const r = resolve(n, entries)
    if ("tol" in r) contributors.push(r.tol)
    else missing.push(r.missing)
  }
  return { mm: contributors.reduce((s, c) => s + c.mm, 0), contributors, missing }
}
