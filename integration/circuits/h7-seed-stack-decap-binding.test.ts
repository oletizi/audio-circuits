/**
 * THE DECOUPLING BINDING ON THE STACK MODULE BOARDS, checked the way it can fail (plan 4 Task 5, criteria review round 3,
 * finding 1). The engine's decap rule (groups.decap_tethers) passes a cap within 10.0 of ANY part of four or more
 * non-collinear pads on its rail, and the bus header J38 / J39 is such a part on VA_PROTO, VREF_A and V_MIDI. So the
 * binding of each cap to its own IC is made with zones (drafted/h7-seed-stack/layout-criteria/placement-rules.json
 * proximity.decoupling.binding): every zone holding a bound cap on a rail the header carries starts at y 18.0.
 *
 * For each affected cap, on a scratch copy of its committed board with its own IC placed in its zone, the committed
 * intent is graded (tools/pcb/grade-cli.ts, which resolves first) twice:
 * - the cap set by the header, where the engine tethers it to J38 or J39: decap_distance is silent on it, and
 *   zone_containment REPORTS it - the construction the review used to show round 2's zones let it through;
 * - the cap set beside its own IC inside its zone: neither rule names it.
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

const REPO = path.resolve(import.meta.dir, "../..")

interface Case {
  readonly board: LaidOutBoard
  readonly cap: string
  /** The cap's own IC and where it is set, inside its zone (KiCad origin, rotation 0). */
  readonly ic: readonly [string, number, number]
  /** Within 10.0 of the header's engine box (y up to 6.77), north of its zone. */
  readonly byHeader: readonly [number, number]
  /** Beside its own IC, inside its zone. */
  readonly beside: readonly [number, number]
}

const CASES: readonly Case[] = [
  { board: "power", cap: "C5", ic: ["U2", 40.0, 45.0], byHeader: [60.0, 12.0], beside: [50.0, 40.0] },
  { board: "power", cap: "C7", ic: ["U3", 100.0, 30.0], byHeader: [100.0, 12.0], beside: [100.0, 22.0] },
  { board: "audio_in", cap: "C19", ic: ["U4", 100.0, 30.0], byHeader: [100.0, 12.0], beside: [100.0, 22.0] },
  { board: "audio_out", cap: "C31", ic: ["U6", 100.0, 30.0], byHeader: [100.0, 12.0], beside: [100.0, 22.0] },
  { board: "io", cap: "C85", ic: ["U18", 10.0, 35.0], byHeader: [20.0, 12.0], beside: [10.0, 28.0] },
  { board: "io", cap: "C86", ic: ["U19", 42.0, 40.0], byHeader: [44.0, 12.0], beside: [42.0, 32.0] },
]

/** The grade's [ERROR] lines naming `ref`, with the cap and its IC moved on a scratch copy of the committed board. */
function gradeLines(c: Case, cap: readonly [number, number]): readonly string[] {
  const base = boardBasename(c.board)
  const src = path.dirname(druPath(c.board))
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
    const [ic, ix, iy] = c.ic
    const move = spawnSync(defaultKicadPython(), ["-I", script, pcb, ic, String(ix), String(iy), c.cap, String(cap[0]), String(cap[1])], { encoding: "utf8" })
    if (move.status !== 0) throw new Error(`moving ${ic} and ${c.cap} failed: ${move.stderr}`)
    const grade = spawnSync(process.execPath, [path.join(REPO, "tools/pcb/grade-cli.ts"), pcb, path.join(src, "floorplan-intent.json"), RULES_PATH, path.join(dir, "build")], { encoding: "utf8", cwd: REPO })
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

describe("a bound decoupling cap set by the bus header is reported; set beside its own IC, it is not", () => {
  for (const c of CASES) {
    test(`${c.board} ${c.cap} (its IC ${c.ic[0]})`, () => {
      const byHeader = gradeLines(c, c.byHeader)
      expect(byHeader.some((l) => l.startsWith(`[ERROR] zone_containment: ${c.cap} `))).toBe(true)
      // the engine's tether takes the header there, so the decap rule alone would have passed it
      expect(byHeader.filter((l) => l.includes("decap_distance"))).toEqual([])
      expect(gradeLines(c, c.beside)).toEqual([])
    }, 120_000)
  }
})
