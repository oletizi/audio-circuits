/**
 * The h7 Seed stack panel's criteria, read from `drafted/h7-seed-stack/panel/panel-rules.json` and `panel-intent.json`
 * (plan 3 Task 4). Those two files are written by a criteria author who writes no arrangement, reviewed by a second agent,
 * and approved by the owner; this file only reads them and refuses one that is malformed, has a figure with no source, or
 * cites the arrangement it will judge (CLAUDE.md: an agent never authors the criteria for its own artifact).
 */
import fs from "node:fs"
import path from "node:path"
import type { Cited } from "../../circuits/h7-seed-stack/panel/case.ts"

/** The classes a front gap is stated between; `*` is a stated default for any pair without its own entry. */
export const PANEL_CLASSES = ["knob", "button", "footswitch", "led", "jack", "midi", "dc", "usb"] as const
export type PanelClass = (typeof PANEL_CLASSES)[number]

export interface FrontGap {
  readonly between: readonly [PanelClass | "*", PanelClass | "*"]
  readonly least: Cited<number>
}

export interface PanelRules {
  readonly edgeMargin: Cited<number>
  readonly frontGaps: readonly FrontGap[]
  readonly backGap: Cited<number>
  readonly apertureMargin: Cited<number>
  readonly ledToFootswitch: { readonly max: Cited<number> }
  readonly concentricTolerance: Cited<number>
  readonly maxWidthHp: Cited<number>
  readonly printableMargin: Cited<number>
  readonly grid: Cited<number>
  /** In a row or grid zone, how far centres meant to line up may differ, and in a grid how far neighbour spacings may. */
  readonly alignTolerance: Cited<number>
  readonly backEdgeMargin: Cited<number>
  /** 1: each LED nearer its own footswitch than the other one; 0: not required. */
  readonly ledNearerOwnFootswitch: Cited<number>
}

export interface PanelZone {
  readonly id: string
  readonly positions: readonly string[]
  readonly top: Cited<number>
  readonly bottom: Cited<number>
  /** Fractions 0..1 of the usable width between the edge margins. */
  readonly left: Cited<number>
  readonly right: Cited<number>
  readonly layout: "row" | "grid"
  readonly columns?: number
  /** A grid zone only: whether its row and column spacings must be even within alignTolerance. */
  readonly even?: boolean
  readonly why: string
}

export interface PanelIntent {
  readonly widthHpStart: Cited<number>
  readonly zones: readonly PanelZone[]
}

export const PANEL_CRITERIA_DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-stack/panel")

/** A source that names the arrangement is refused: the criteria may not be read off the thing they judge. */
// "The arranger" alone is not refused: the plan's decisions, which a source may quote, describe what the arranger does.
// What is refused is a figure read off what it produced: the arrangement file, a placed position, a candidate panel.
const NAMES_ARRANGEMENT = /arrangement\.ts|panel\/arrangement|\bthe arrangement\b|candidate panel|arranger (found|placed|produced)/i

function fail(where: string, what: string): never {
  throw new Error(`panel-rules: ${where} ${what}. The criteria file is the criteria author's; fix it there, not by defaulting here.`)
}

function record(v: unknown, where: string): Record<string, unknown> {
  if (typeof v !== "object" || v === null || Array.isArray(v)) fail(where, "is not an object")
  return Object.fromEntries(Object.entries(v))
}

function cited(v: unknown, where: string): Cited<number> {
  const o = record(v, where)
  const value = o["value"]
  const source = o["source"]
  if (typeof value !== "number" || !Number.isFinite(value)) fail(where, "has no numeric value")
  if (typeof source !== "string" || source.trim().length < 8) fail(where, "has no source")
  if (NAMES_ARRANGEMENT.test(source)) fail(where, `cites the arrangement ("${source}"), which the criteria may not be read from`)
  return { value, source }
}

function panelClass(v: unknown, where: string): PanelClass | "*" {
  if (v === "*") return "*"
  const found = PANEL_CLASSES.find((c) => c === v)
  if (found === undefined) fail(where, `names class ${JSON.stringify(v)}, which is not one of ${PANEL_CLASSES.join(", ")} or *`)
  return found
}

export function parseRules(json: unknown): PanelRules {
  const o = record(json, "panel-rules.json")
  const gaps = o["frontGaps"]
  if (!Array.isArray(gaps) || gaps.length === 0) fail("panel-rules.json frontGaps", "is not a non-empty list")
  const frontGaps = gaps.map((g, i): FrontGap => {
    const e = record(g, `frontGaps[${i}]`)
    const between = e["between"]
    if (!Array.isArray(between) || between.length !== 2) fail(`frontGaps[${i}].between`, "is not a pair")
    return { between: [panelClass(between[0], `frontGaps[${i}]`), panelClass(between[1], `frontGaps[${i}]`)], least: cited(e["least"], `frontGaps[${i}].least`) }
  })
  return {
    edgeMargin: cited(o["edgeMargin"], "edgeMargin"),
    frontGaps,
    backGap: cited(o["backGap"], "backGap"),
    apertureMargin: cited(o["apertureMargin"], "apertureMargin"),
    ledToFootswitch: { max: cited(record(o["ledToFootswitch"], "ledToFootswitch")["max"], "ledToFootswitch.max") },
    concentricTolerance: cited(o["concentricTolerance"], "concentricTolerance"),
    maxWidthHp: cited(o["maxWidthHp"], "maxWidthHp"),
    printableMargin: cited(o["printableMargin"], "printableMargin"),
    grid: cited(o["grid"], "grid"),
    alignTolerance: cited(o["alignTolerance"], "alignTolerance"),
    backEdgeMargin: cited(o["backEdgeMargin"], "backEdgeMargin"),
    ledNearerOwnFootswitch: flag(o["ledNearerOwnFootswitch"], "ledNearerOwnFootswitch"),
  }
}

function flag(v: unknown, where: string): Cited<number> {
  const c = cited(v, where)
  if (c.value !== 0 && c.value !== 1) fail(where, `is ${c.value}; it is 1 (required) or 0 (not required)`)
  return c
}

export function parseIntent(json: unknown): PanelIntent {
  const o = record(json, "panel-intent.json")
  const zones = o["zones"]
  if (!Array.isArray(zones) || zones.length === 0) fail("panel-intent.json zones", "is not a non-empty list")
  return {
    widthHpStart: cited(o["widthHpStart"], "widthHpStart"),
    zones: zones.map((z, i): PanelZone => {
      const e = record(z, `zones[${i}]`)
      const id = e["id"]
      const positions = e["positions"]
      const layout = e["layout"]
      const columns = e["columns"]
      const why = e["why"]
      const even = e["even"]
      if (typeof id !== "string" || id === "") fail(`zones[${i}]`, "has no id")
      if (!Array.isArray(positions) || positions.length === 0 || !positions.every((p): p is string => typeof p === "string")) fail(`zone ${id}`, "has no position list")
      if (layout !== "row" && layout !== "grid") fail(`zone ${id}`, `has layout ${JSON.stringify(layout)}, not row or grid`)
      if (layout === "grid" && (typeof columns !== "number" || !Number.isInteger(columns) || columns < 1)) fail(`zone ${id}`, "is a grid with no whole number of columns")
      if (typeof why !== "string" || why.trim() === "") fail(`zone ${id}`, "says no why")
      if (NAMES_ARRANGEMENT.test(why)) fail(`zone ${id}`, "gives the arrangement as its why")
      if (layout === "grid" && typeof even !== "boolean") fail(`zone ${id}`, 'is a grid with no "even": true or false')
      if (layout === "row" && even !== undefined) fail(`zone ${id}`, 'is a row and takes no "even" key; rows are never held to even spacing')
      const zone: PanelZone = {
        id,
        positions,
        top: cited(e["top"], `zone ${id}.top`),
        bottom: cited(e["bottom"], `zone ${id}.bottom`),
        left: cited(e["left"], `zone ${id}.left`),
        right: cited(e["right"], `zone ${id}.right`),
        layout,
        why,
        ...(typeof columns === "number" ? { columns } : {}),
        ...(typeof even === "boolean" ? { even } : {}),
      }
      if (zone.top.value >= zone.bottom.value) fail(`zone ${id}`, "has its top at or below its bottom")
      if (zone.left.value < 0 || zone.right.value > 1 || zone.left.value >= zone.right.value) fail(`zone ${id}`, "has left and right outside 0..1 or crossed")
      return zone
    }),
  }
}

export function loadRules(dir: string = PANEL_CRITERIA_DIR): PanelRules {
  return parseRules(JSON.parse(fs.readFileSync(path.join(dir, "panel-rules.json"), "utf8")))
}

export function loadIntent(dir: string = PANEL_CRITERIA_DIR): PanelIntent {
  return parseIntent(JSON.parse(fs.readFileSync(path.join(dir, "panel-intent.json"), "utf8")))
}

/** The least front gap the rules state between two classes: the pair's own entry, else a `*` entry, else none. */
export function frontGapFor(rules: PanelRules, a: PanelClass, b: PanelClass): Cited<number> | undefined {
  const exact = rules.frontGaps.find((g) => (g.between[0] === a && g.between[1] === b) || (g.between[0] === b && g.between[1] === a))
  if (exact !== undefined) return exact.least
  // A class's own default against anything. Where both classes state one, the larger binds, so no pair is let off by
  // whichever entry happens to come first.
  const halves = rules.frontGaps.filter((g) => [a, b].some((k) => (g.between[0] === k && g.between[1] === "*") || (g.between[1] === k && g.between[0] === "*")))
  const largest = halves.reduce<Cited<number> | undefined>((m, g) => (m === undefined || g.least.value > m.value ? g.least : m), undefined)
  if (largest !== undefined) return largest
  return rules.frontGaps.find((g) => g.between[0] === "*" && g.between[1] === "*")?.least
}
