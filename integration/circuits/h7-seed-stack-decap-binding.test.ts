/**
 * THE DECOUPLING BINDING ON THE STACK MODULE BOARDS, checked the way it can fail (plan 4 Task 5, criteria review rounds
 * 3 and 4). The engine's decap rule (groups.decap_tethers) passes a cap within 10.0 of ANY part of four or more
 * non-collinear pads on its rail, and the bus header J38 / J39 is such a part on VA_PROTO, VREF_A and V_MIDI. So the
 * binding of each cap to its own IC is made with zones (drafted/h7-seed-stack/layout-criteria/placement-rules.json
 * proximity.decoupling.binding): every zone holding a bound cap on a rail the header carries starts at y 18.0 or south.
 *
 * For each affected cap, on a scratch copy of its committed board, the committed intent is graded (tools/pcb/grade-cli.ts,
 * which resolves first) with the cap and its own IC moved:
 * - BY THE HEADER, north of its zone, where the engine tethers it to J38 or J39: decap_distance is silent on it and
 *   zone_containment reports it (round 3's construction);
 * - AT THE ZONE'S MOST HEADER-WARD LEGAL POSITION, its courtyard reaching the zone tolerance (0.5) past the zone's north
 *   edge, read from the resolved intent, with its own IC far south in the zone: zone_containment is silent and
 *   decap_distance names it, which holds only if the zone edge keeps it more than 10.0 from the header (round 4, finding
 *   2: a cap set only outside its zone cannot tell a zone edge moved north);
 * - BESIDE ITS OWN IC inside its zone: neither rule names it.
 * NEGATIVE CONTROL: with input_stage's north edge moved to y 15 in a copy of the audio-in intent, the boundary case's cap
 * tethers to J38 and decap_distance is silent, so the boundary assertion fails there.
 * The parked parts make every grade fail on other parts; only lines naming the moved cap are read.
 */
import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { boardBasename, druPath, RULES_PATH } from "../../circuits/h7-seed-stack/layout/drc-rules.ts"
import type { LaidOutBoard } from "../../circuits/h7-seed-stack/layout/model-boards.ts"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import { placedCourtyards } from "../../tools/pcb/board-outline.ts"
import { resolveToFile } from "../../tools/pcb/resolved-intent.ts"

const REPO = path.resolve(import.meta.dir, "../..")

type At = readonly [number, number]

interface Case {
  readonly board: LaidOutBoard
  readonly cap: string
  readonly block: string
  /** The cap's own IC, set inside its zone (KiCad origin, rotation 0). */
  readonly ic: string
  readonly icNear: At
  /** The same IC far south in its zone, more than 10.0 from the boundary position. */
  readonly icFar: At
  /** Within 10.0 of the header's engine box (y up to 6.77), north of its zone. */
  readonly byHeader: At
  /** Beside its own IC at icNear, inside its zone. */
  readonly beside: At
  /** The x of the boundary position; its y is derived from the zone. */
  readonly boundaryX: number
}

// Round 5 (G358): positions on the 108-wide boards, clear of the standoff holes. Each IC origin is KiCad's (pin 1), so a
// position is chosen from the part's courtyard about its origin on the parked board, and every courtyard lies in its zone.
const CASES: readonly Case[] = [
  { board: "power", cap: "C5", block: "supply", ic: "U2", icNear: [30.0, 42.0], icFar: [15.0, 42.0], byHeader: [60.0, 12.0], beside: [41.0, 38.0], boundaryX: 55.0 },
  { board: "power", cap: "C7", block: "vmid", ic: "U3", icNear: [85.0, 30.0], icFar: [88.0, 32.0], byHeader: [80.0, 12.0], beside: [85.0, 23.0], boundaryX: 75.0 },
  { board: "audio_in", cap: "C19", block: "input_stage", ic: "U4", icNear: [85.0, 32.0], icFar: [88.0, 38.0], byHeader: [80.0, 12.0], beside: [85.0, 25.0], boundaryX: 75.0 },
  { board: "audio_out", cap: "C31", block: "level_stage", ic: "U6", icNear: [85.0, 32.0], icFar: [88.0, 42.0], byHeader: [80.0, 12.0], beside: [85.0, 25.0], boundaryX: 75.0 },
  { board: "io", cap: "C85", block: "midi_out", ic: "U18", icNear: [15.0, 25.0], icFar: [15.0, 40.0], byHeader: [20.0, 12.0], beside: [15.0, 20.5], boundaryX: 20.0 },
  { board: "io", cap: "C86", block: "midi_in", ic: "U19", icNear: [42.0, 30.0], icFar: [42.0, 48.0], byHeader: [44.0, 12.0], beside: [42.0, 24.0], boundaryX: 44.0 },
]

const boardDir = (board: LaidOutBoard): string => path.dirname(druPath(board))
const pcbOf = (board: LaidOutBoard): string => path.join(boardDir(board), `${boardBasename(board)}.kicad_pcb`)
const intentOf = (board: LaidOutBoard): string => path.join(boardDir(board), "floorplan-intent.json")

/** The block's resolved north edge, from `intentPath` resolved against the committed board. */
function zoneTop(board: LaidOutBoard, intentPath: string, block: string): number {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-binding-zone-"))
  try {
    const resolved: unknown = JSON.parse(fs.readFileSync(resolveToFile(pcbOf(board), intentPath, path.join(tmp, "r.json"), RULES_PATH), "utf8"))
    const blocks = typeof resolved === "object" && resolved !== null && "blocks" in resolved && Array.isArray(resolved.blocks) ? resolved.blocks : []
    for (const b of blocks) {
      if (typeof b === "object" && b !== null && "name" in b && b.name === block && "zone" in b && Array.isArray(b.zone) && typeof b.zone[1] === "number") return b.zone[1]
    }
    throw new Error(`${intentPath}: no zone for block ${block}`)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

/**
 * The cap's origin y that puts its courtyard's north edge 0.49 north of the zone's (inside the 0.5 tolerance). The cap
 * is parked at rotation 0 and is moved at rotation 0, so its origin-to-courtyard offset is read from the parked board.
 */
function boundaryY(c: Case, intentPath: string): number {
  const text = fs.readFileSync(pcbOf(c.board), "utf8")
  const box = placedCourtyards(text, pcbOf(c.board)).find((p) => p.ref === c.cap)?.box
  const i = text.indexOf(`"Reference" "${c.cap}"`)
  const at = /\n\t\t\(at ([-\d.]+) ([-\d.]+)( [-\d.]+)?\)/.exec(text.slice(text.lastIndexOf("(footprint ", i), i))
  if (box === undefined || at === null) throw new Error(`${c.board}: no parked ${c.cap}`)
  if (at[3] !== undefined && Number(at[3]) !== 0) throw new Error(`${c.board}: ${c.cap} is parked at rotation ${at[3]}, not 0`)
  return zoneTop(c.board, intentPath, c.block) - 0.49 + (Number(at[2]) - box.y0)
}

/** The grade's [ERROR] lines naming the cap, with the cap and its IC moved on a scratch copy of the committed board. */
function gradeLines(c: Case, cap: At, ic: At, intentPath: string = intentOf(c.board)): readonly string[] {
  const base = boardBasename(c.board)
  const src = boardDir(c.board)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stack-binding-"))
  try {
    for (const f of [`${base}.kicad_pcb`, `${base}.kicad_pro`, `${base}.kicad_dru`]) fs.copyFileSync(path.join(src, f), path.join(dir, f))
    fs.writeFileSync(path.join(dir, "fp-lib-table"), fs.readFileSync(path.join(src, "fp-lib-table"), "utf8").split("${KIPRJMOD}").join(src))
    const pcb = path.join(dir, `${base}.kicad_pcb`)
    const script = path.join(dir, "move.py")
    fs.writeFileSync(script, [
      "import sys, pcbnew",
      "b = pcbnew.LoadBoard(sys.argv[1])",
      "f = {p.GetReference(): p for p in b.GetFootprints()}",
      "for ref, x, y in ((sys.argv[2], sys.argv[3], sys.argv[4]), (sys.argv[5], sys.argv[6], sys.argv[7])):",
      "    f[ref].SetOrientationDegrees(0)",
      "    f[ref].SetPosition(pcbnew.VECTOR2I(pcbnew.FromMM(float(x)), pcbnew.FromMM(float(y))))",
      "b.Save(sys.argv[1])",
      "",
    ].join("\n"))
    const move = spawnSync(defaultKicadPython(), ["-I", script, pcb, c.ic, String(ic[0]), String(ic[1]), c.cap, String(cap[0]), String(cap[1])], { encoding: "utf8" })
    if (move.status !== 0) throw new Error(`moving ${c.ic} and ${c.cap} failed: ${move.stderr}`)
    const grade = spawnSync(process.execPath, [path.join(REPO, "tools/pcb/grade-cli.ts"), pcb, intentPath, RULES_PATH, path.join(dir, "build")], { encoding: "utf8", cwd: REPO })
    const out = `${grade.stdout}\n${grade.stderr}`
    // 4 is "graded, error-severity violations found"; anything else is a grade that did not run, never a pass
    if (grade.status !== 4) throw new Error(`grade-cli exited ${grade.status} on ${c.board}, not 4:\n${out}`)
    if (!out.includes("JSON_SUMMARY:")) throw new Error(`grade-cli printed no JSON_SUMMARY on ${c.board}:\n${out}`)
    const named = new RegExp(`\\] (zone_containment|decap_distance): ${c.cap} `)
    return out.split("\n").filter((l) => l.includes("[ERROR]") && named.test(l)).map((l) => l.trim())
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const rule = (lines: readonly string[], name: string): readonly string[] => lines.filter((l) => l.includes(`] ${name}: `))

describe("a bound decoupling cap is reported by the header and at its zone's edge; beside its own IC, it is not", () => {
  for (const c of CASES) {
    test(`${c.board} ${c.cap} (its IC ${c.ic}, block ${c.block})`, () => {
      const byHeader = gradeLines(c, c.byHeader, c.icNear)
      expect(rule(byHeader, "zone_containment").length).toBe(1)
      // the engine's tether takes the header there, so the decap rule alone would have passed it
      expect(rule(byHeader, "decap_distance")).toEqual([])

      const edge = gradeLines(c, [c.boundaryX, boundaryY(c, intentOf(c.board))], c.icFar)
      expect(rule(edge, "zone_containment")).toEqual([])
      expect(rule(edge, "decap_distance").length).toBe(1)

      expect(gradeLines(c, c.beside, c.icNear)).toEqual([])
    }, 180_000)
  }
})

test("NEGATIVE CONTROL: input_stage's north edge moved to y 15, the boundary case's C19 tethers to J38 and decap_distance is silent", () => {
  const c = CASES.find((k) => k.cap === "C19")
  if (c === undefined) throw new Error("no C19 case")
  const text = fs.readFileSync(intentOf("audio_in"), "utf8")
  const moved = text.replace(/("input_stage": \{\s*"x0": \{[^}]*\},\s*"y0": \{\s*"from": "north",\s*"mm": )20\.0/, "$115.0")
  expect(moved).not.toBe(text)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stack-binding-moved-"))
  try {
    const intent = path.join(tmp, "floorplan-intent.json")
    fs.writeFileSync(intent, moved)
    expect(zoneTop("audio_in", intent, "input_stage")).toBe(15)
    const edge = gradeLines(c, [c.boundaryX, boundaryY(c, intent)], c.icFar, intent)
    expect(rule(edge, "zone_containment")).toEqual([])
    expect(rule(edge, "decap_distance")).toEqual([])
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}, 180_000)
