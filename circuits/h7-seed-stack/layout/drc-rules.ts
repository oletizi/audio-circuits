/**
 * THE h7 SEED STACK MODULE BOARDS' CUSTOM DESIGN RULES, drafted/h7-seed-stack/h7-seed-stack-<board>/h7-seed-stack-<board>.kicad_dru,
 * generated from the shared drafted/h7-seed-stack/layout-criteria/placement-rules.json (plan 4 Task 5, controller ruling
 * R4 of the criteria review). The shape is the bench's circuits/h7-seed-bench/layout/drc-rules.ts. Every figure and
 * every board's own part list is READ from the rules file; this module chooses none, and a missing key is a refusal.
 *
 * Every board gets:
 * 1. G315's part spacing: KiCad courtyard_clearance at separation.part_to_part.min_gap_mm, at error.
 * 2. The header pair's exception, separation.part_to_part.exception: courtyard_clearance at its min_gap_mm between its two
 *    refs only. KiCad applies the later of two matching rules, so it follows rule 1.
 * 3. G312's no silkscreen under a washer: silk_clearance (envelope - hole) / 2 from anchors.mounting_holes, from the NPTH
 *    pad of a standoff hole ONLY (the refs are anchors.ts standoffHoles()). The bench's condition took every NPTH pad,
 *    which on the power board also matched U2's own screw hole (criteria review finding 1); the stack's names the holes.
 * Then the board's own rules from custom_design_rules:
 * 4. standard_footprints (G339), per board: pads inside one listed part judged at pad_clearance_mm, its component-hole
 *    rings at annular_width_mm.
 * 5. laid_down_tab (G357), one board: on F.Cu no track of a net outside own_nets inside the part's front courtyard; no
 *    via of any net inside it; and a track of a pad_row_only net that enters the courtyard kept hole_clearance_mm from the
 *    part's NPTH screw hole, which keeps its copper off the tab (the derivation is the rules file's).
 *
 *     bun circuits/h7-seed-stack/layout/drc-rules.ts --write    writes the six files; without --write, verifies them
 */
import fs from "node:fs"
import path from "node:path"
import { mountingHoleRule } from "../../../tools/pcb/mounting-hardware.ts"
import { standoffHoles } from "./anchors.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "./model-boards.ts"

export const COURTYARD_RULE = "hand assembly courtyard clearance (G315)"
export const HEADER_PAIR_RULE = "the bus header's two parts"
export const WASHER_SILK_RULE = "no silkscreen under a washer"
export const TAB_TRACK_RULE = "no other net's track on the front copper under the laid-down part (G357)"
export const TAB_VIA_RULE = "no via under the laid-down part (G357)"
export const TAB_PAD_ROW_RULE = "the laid-down part's pad-row nets stay off its tab (G357)"

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function field(v: unknown, key: string, where: string): unknown {
  if (!isRecord(v) || !(key in v)) throw new Error(`${where}: no "${key}". The stack's .kicad_dru is generated from the approved rules, and a missing figure is refused rather than defaulted, because a defaulted design rule is a limit nobody approved.`)
  return v[key]
}

function num(v: unknown, key: string, where: string): number {
  const x = field(v, key, where)
  if (typeof x !== "number" || !Number.isFinite(x) || x < 0) throw new Error(`${where}.${key}: ${JSON.stringify(x)} is not a non-negative number`)
  return x
}

function refList(v: unknown, where: string): readonly string[] {
  if (!Array.isArray(v) || v.length === 0 || !v.every((r): r is string => typeof r === "string" && /^[A-Z]+[0-9]+$/.test(r))) {
    throw new Error(`${where}: ${JSON.stringify(v)} is not a non-empty list of designators`)
  }
  return v
}

function boardKey(key: string, where: string): LaidOutBoard {
  const b = LAID_OUT_BOARDS.find((x) => x === key)
  if (b === undefined) throw new Error(`${where}: "${key}" is not one of the laid-out boards (${LAID_OUT_BOARDS.join(", ")}); a rule for a board that is not laid out would never be checked`)
  return b
}

const mm = (v: number): string => `${Number(v.toFixed(4))}mm`
const anyOf = (refs: readonly string[], side: "A" | "B"): string => refs.map((r) => `${side}.memberOfFootprint('${r}')`).join(" || ")

/** The three rules every board carries. */
function commonRules(rules: unknown, where: string): readonly string[] {
  const p2p = field(field(rules, "separation", where), "part_to_part", `${where}: separation`)
  const gap = num(p2p, "min_gap_mm", `${where}: separation.part_to_part`)
  const exception = field(p2p, "exception", `${where}: separation.part_to_part`)
  const pair = refList(field(exception, "refs", `${where}: separation.part_to_part.exception`), `${where}: separation.part_to_part.exception.refs`)
  if (pair.length !== 2) throw new Error(`${where}: separation.part_to_part.exception.refs names ${pair.length} parts; the exception is for one pair`)
  const pairGap = num(exception, "min_gap_mm", `${where}: separation.part_to_part.exception`)
  if (pairGap >= gap) throw new Error(`${where}: the header pair's exception (${pairGap}) is not below the part gap (${gap}), so it is no exception`)
  const hole = mountingHoleRule(rules, where)
  const holes = standoffHoles().map((h) => h.ref)
  const [a, b] = pair
  return [
    "(version 1)",
    "",
    "# Generated by circuits/h7-seed-stack/layout/drc-rules.ts from drafted/h7-seed-stack/layout-criteria/placement-rules.json;",
    "# do not edit by hand. Each rule's reason is the rules file's entry named beside it.",
    "",
    "# separation.part_to_part (G315): the boards are built by hand, and the owner needs room for his fingers.",
    `(rule "${COURTYARD_RULE}"`,
    "\t(constraint courtyard_clearance",
    `\t\t(min ${mm(gap)}))`,
    "\t(severity error)",
    ")",
    "",
    "# separation.part_to_part.exception: two locked anchors at the ruled spacing, which no placement can change.",
    `(rule "${HEADER_PAIR_RULE}"`,
    "\t(constraint courtyard_clearance",
    `\t\t(min ${mm(pairGap)}))`,
    `\t(condition "(A.Reference == '${a}' && B.Reference == '${b}') || (A.Reference == '${b}' && B.Reference == '${a}')")`,
    "\t(severity error)",
    ")",
    "",
    "# anchors.mounting_holes (G312): no silkscreen under a standoff's washer; the standoff holes' NPTH pads only.",
    `(rule "${WASHER_SILK_RULE}"`,
    `\t(constraint silk_clearance (min ${mm((hole.envelopeDiameterMm - hole.holeDiameterMm) / 2)}))`,
    `\t(condition "B.Pad_Type == 'NPTH, mechanical' && (${anyOf(holes, "B")})")`,
    "\t(severity error)",
    ")",
    "",
  ]
}

/** G339's two rules for each standard footprint the rules file lists for `board`. */
function standardFootprintRules(rules: unknown, board: LaidOutBoard, where: string): readonly string[] {
  const at = `${where}: custom_design_rules.standard_footprints`
  const sf = field(field(rules, "custom_design_rules", where), "standard_footprints", `${where}: custom_design_rules`)
  const clearance = num(sf, "pad_clearance_mm", at)
  const ring = num(sf, "annular_width_mm", at)
  const parts = field(sf, "parts", at)
  if (!isRecord(parts)) throw new Error(`${at}.parts: not an object keyed by board`)
  for (const k of Object.keys(parts)) boardKey(k, `${at}.parts`)
  const listed = parts[board]
  if (listed === undefined) return []
  return refList(listed, `${at}.parts.${board}`).flatMap((ref) => [
    `# custom_design_rules.standard_footprints (G339): copper inside the standard footprint ${ref} is judged by its own geometry.`,
    `(rule "pads inside ${ref} are judged by its own geometry (G339)"`,
    `\t(constraint clearance (min ${mm(clearance)}))`,
    `\t(condition "A.Type == 'Pad' && B.Type == 'Pad' && A.Parent == B.Parent && A.memberOfFootprint('${ref}')")`,
    ")",
    "",
    `(rule "component-hole rings of ${ref} (G339)"`,
    `\t(constraint annular_width (min ${mm(ring)}))`,
    `\t(condition "A.Type == 'Pad' && A.memberOfFootprint('${ref}')")`,
    ")",
    "",
  ])
}

/** G357's two rules, on the board the rules file names. */
function laidDownTabRules(rules: unknown, board: LaidOutBoard, where: string): readonly string[] {
  const at = `${where}: custom_design_rules.laid_down_tab`
  const tab = field(field(rules, "custom_design_rules", where), "laid_down_tab", `${where}: custom_design_rules`)
  const onBoard = field(tab, "board", at)
  if (typeof onBoard !== "string") throw new Error(`${at}.board: not a string`)
  if (boardKey(onBoard, `${at}.board`) !== board) return []
  const ref = refList([field(tab, "ref", at)], `${at}.ref`)[0]
  const nets = field(tab, "own_nets", at)
  if (!Array.isArray(nets) || nets.length === 0 || !nets.every((n): n is string => typeof n === "string" && n.startsWith("/"))) {
    throw new Error(`${at}.own_nets: ${JSON.stringify(nets)} is not a non-empty list of board net names (each starting "/")`)
  }
  const padRow = field(tab, "pad_row_only", at)
  const rowNets = field(padRow, "nets", `${at}.pad_row_only`)
  if (!Array.isArray(rowNets) || rowNets.length === 0 || !rowNets.every((n): n is string => typeof n === "string" && nets.includes(n))) {
    throw new Error(`${at}.pad_row_only.nets: ${JSON.stringify(rowNets)} is not a non-empty list of the part's own nets; a net held to the pad row must be one allowed in the courtyard at all`)
  }
  const reach = num(padRow, "hole_clearance_mm", `${at}.pad_row_only`)
  return [
    `# custom_design_rules.laid_down_tab (G357): ${ref} lies on the board; only its own nets' tracks cross it on the front copper.`,
    `(rule "${TAB_TRACK_RULE}"`,
    '\t(layer "F.Cu")',
    "\t(constraint disallow track)",
    `\t(condition "A.intersectsFrontCourtyard('${ref}') && ${nets.map((n) => `A.NetName != '${n}'`).join(" && ")}")`,
    "\t(severity error)",
    ")",
    "",
    `# custom_design_rules.laid_down_tab.pad_row_only (G357): ${ref}'s tab is GND; its other nets reach it on the pad row only.`,
    `(rule "${TAB_PAD_ROW_RULE}"`,
    '\t(layer "F.Cu")',
    `\t(constraint hole_clearance (min ${mm(reach)}))`,
    `\t(condition "A.intersectsFrontCourtyard('${ref}') && (${rowNets.map((n) => `A.NetName == '${n}'`).join(" || ")}) && B.memberOfFootprint('${ref}') && B.Pad_Type == 'NPTH, mechanical'")`,
    "\t(severity error)",
    ")",
    "",
    `# custom_design_rules.laid_down_tab (G357): no via of any net under ${ref}.`,
    `(rule "${TAB_VIA_RULE}"`,
    "\t(constraint disallow via)",
    `\t(condition "A.intersectsFrontCourtyard('${ref}')")`,
    "\t(severity error)",
    ")",
    "",
  ]
}

/** The whole .kicad_dru for one stack board, from the approved rules. */
export function stackDruText(rules: unknown, board: LaidOutBoard, where: string): string {
  return [...commonRules(rules, where), ...standardFootprintRules(rules, board, where), ...laidDownTabRules(rules, board, where)].join("\n")
}

export const CRITERIA_DIR = path.resolve(import.meta.dir, "../../../drafted/h7-seed-stack/layout-criteria")
export const RULES_PATH = path.join(CRITERIA_DIR, "placement-rules.json")

/** The board's directory name and file basename: `audio_in` is drafted/h7-seed-stack/h7-seed-stack-audio-in. */
export function boardBasename(board: LaidOutBoard): string {
  return `h7-seed-stack-${board.replace("_", "-")}`
}

export function druPath(board: LaidOutBoard): string {
  const base = boardBasename(board)
  return path.resolve(CRITERIA_DIR, "..", base, `${base}.kicad_dru`)
}

/** Refuses unless `text` is byte for byte what the rules generate for `board`. */
export function verifyDru(rules: unknown, board: LaidOutBoard, text: string, where: string): void {
  if (text !== stackDruText(rules, board, where)) throw new Error(`${druPath(board)} is not what ${where} generates for the ${board} board; rewrite it with bun circuits/h7-seed-stack/layout/drc-rules.ts --write`)
}

if (import.meta.main) {
  const rules: unknown = JSON.parse(fs.readFileSync(RULES_PATH, "utf8"))
  const mode = process.argv[2]
  if (mode !== undefined && mode !== "--write") throw new Error(`unrecognised argument ${JSON.stringify(mode)}; only --write is accepted`)
  for (const board of LAID_OUT_BOARDS) {
    const file = druPath(board)
    if (mode === "--write") {
      fs.writeFileSync(file, stackDruText(rules, board, RULES_PATH))
      console.log(`wrote ${file}`)
    } else {
      if (!fs.existsSync(file)) throw new Error(`${file} does not exist; write it with --write`)
      verifyDru(rules, board, fs.readFileSync(file, "utf8"), RULES_PATH)
      console.log(`${file} matches ${RULES_PATH}`)
    }
  }
}
