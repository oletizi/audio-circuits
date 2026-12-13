/**
 * THE BENCH BOARD'S SETTINGS IN ITS PROJECT FILE (h7 Seed bench board plan, Task 7). KiCad allows one board per
 * project, and the bench's board lives beside its pages as `h7-seed-bench.kicad_pcb`, so the project file the pages
 * were drawn with (`draughting/pages/kicad-pro.ts`'s output: `erc` and `meta`, no ERC exclusion) gains the board's
 * settings, as the box version's did in its plan 2 Task 6d (commit b71235a4):
 *
 * - `board.design_settings.rules` and `rule_severities`: the fab standard's values (`tools/pcb/fab-standard.ts`
 *   `RULE_MINIMUMS`, `REQUIRED_ACTIVE_CHECKS` at `REQUIRED_CHECK_SEVERITY`), read from that module, never typed here;
 * - `board.design_settings.defaults`: the box version's project defaults for new items, transcribed from its
 *   `.kicad_pro` as committed in b71235a4 (silk text 1.0 at 0.15, at the standard's text minimums 0.8 and 0.15 or above);
 * - `net_settings`: the `Default` and `Power` classes (`NET_CLASS_VALUES`, each class's clearance the standard's
 *   `min_clearance`, Power's via the Default's), and one `Power` pattern per net of the bench's `POWER_NETS`
 *   (`circuits/h7-seed-bench/layout/net-classes.ts`), by the name the pages' netlist gives it: the root's netlist is
 *   exported with kicad-cli and each model net is paired with its netlist net by connectivity
 *   (`netCorrespondence`, the model check's own pairing). The board carries the netlist's names, since
 *   `make pcb-update` populates it from that netlist.
 *
 * Every model net must be paired, and no two with one netlist net: a Power net with no name would route at 0.3 mm
 * without anyone being told, so it refuses by name.
 *
 * usage (from the repository root): bun <this file> <pages.kicad_pro> <root.kicad_sch>   (writes the JSON to stdout)
 *   <pages.kicad_pro> is kicad-pro.ts's output; <root.kicad_sch> is the committed root whose netlist names the nets.
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { DESIGNATORS, h7SeedBench } from "../../../../../circuits/h7-seed-bench/board.ts"
import { BOARD_PARTITION, H7_BENCH_MODEL_CONTEXT } from "../../../../../circuits/h7-seed-bench/layout/model-boards.ts"
import { POWER_NETS } from "../../../../../circuits/h7-seed-bench/layout/net-classes.ts"
import { importNetlist, type ImportedNetlist } from "../../../../../lib/kicad/netlist.ts"
import { netCorrespondence, type BoardFootprint } from "../../../../../tools/pcb/board-model-check.ts"
import { NET_CLASS_VALUES, REQUIRED_CHECK_SEVERITY, RULE_MINIMUMS } from "../../../../../tools/pcb/fab-standard.ts"
import { REQUIRED_ACTIVE_CHECKS } from "../../../../../tools/pcb/drc-report.ts"
import { modelParts } from "../../../../../tools/pcb/model-board.ts"
import { defaultExportNetlist } from "../../../../../tools/pcb/update-io.ts"

/** The box version's project defaults for new board items, as committed in b71235a4. */
const DEFAULTS = {
  board_outline_line_width: 0.05,
  copper_line_width: 0.2,
  copper_text_size_h: 1.5,
  copper_text_size_v: 1.5,
  copper_text_thickness: 0.3,
  other_line_width: 0.1,
  silk_line_width: 0.1,
  silk_text_size_h: 1,
  silk_text_size_v: 1,
  silk_text_thickness: 0.15,
} as const

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

/** The netlist as the netCorrespondence pairing reads a board: one footprint per designator, its pads with their nets. */
function netlistFootprints(netlist: ImportedNetlist): readonly BoardFootprint[] {
  const pads = new Map<string, { number: string; net: string }[]>()
  for (const [net, members] of Object.entries(netlist.nets)) {
    for (const member of members) {
      const dot = member.indexOf(".")
      if (dot < 1) throw new Error(`board-settings.ts: netlist member "${member}" on ${net} is not <designator>.<pin>`)
      const ref = member.slice(0, dot)
      const list = pads.get(ref) ?? []
      list.push({ number: member.slice(dot + 1), net })
      pads.set(ref, list)
    }
  }
  return [...pads.entries()].map(([ref, list]) => ({ ref, fpid: "", boardOnly: false, pads: list }))
}

/** Each Power net's name in the pages' netlist, in POWER_NETS order; refuses one that has none. */
export function powerPatterns(netlist: ImportedNetlist): readonly string[] {
  const parts = modelParts(h7SeedBench(), DESIGNATORS, BOARD_PARTITION.bench, H7_BENCH_MODEL_CONTEXT)
  const pairs = netCorrespondence(parts, netlistFootprints(netlist))
  return POWER_NETS.map((n) => {
    const name = pairs.get(n)
    if (name === undefined) {
      throw new Error(`board-settings.ts: Power net ${n} (circuits/h7-seed-bench/layout/net-classes.ts) pairs with no net of the pages' netlist, so it would route at the Default width unannounced. Check the net is still in the model and on the pages.`)
    }
    return name
  })
}

/** The project file `pages` with the board's settings added. */
export function withBoardSettings(pages: unknown, patterns: readonly string[]): string {
  if (!isRecord(pages)) throw new Error("board-settings.ts: the pages' project file is not a JSON object")
  for (const key of ["board", "net_settings"]) {
    if (pages[key] !== undefined) throw new Error(`board-settings.ts: the pages' project file already carries "${key}"; this writes it from the standard and does not merge into one it did not write`)
  }
  const clearance = RULE_MINIMUMS["min_clearance"]
  const defaults = NET_CLASS_VALUES["Default"]
  const power = NET_CLASS_VALUES["Power"]
  if (clearance === undefined || defaults === undefined || power === undefined) {
    throw new Error("board-settings.ts: tools/pcb/fab-standard.ts no longer names min_clearance, or the Default and Power classes; the project's classes are written from them")
  }
  const viaOf = (k: "via_diameter" | "via_drill"): number => {
    const v = defaults[k]
    if (v === undefined) throw new Error(`board-settings.ts: the standard's Default class has no ${k}`)
    return v
  }
  const trackOf = (c: Readonly<Record<string, number>>, name: string): number => {
    const v = c["track_width"]
    if (v === undefined) throw new Error(`board-settings.ts: the standard's ${name} class has no track_width`)
    return v
  }
  const sorted = <T>(entries: readonly (readonly [string, T])[]): Record<string, T> => Object.fromEntries([...entries].sort((a, b) => (a[0] < b[0] ? -1 : 1)))
  const project = {
    board: {
      design_settings: {
        defaults: DEFAULTS,
        rule_severities: sorted(REQUIRED_ACTIVE_CHECKS.map((c) => [c, REQUIRED_CHECK_SEVERITY] as const)),
        rules: sorted(Object.entries(RULE_MINIMUMS)),
      },
    },
    ...pages,
    net_settings: {
      classes: [
        { clearance, name: "Default", track_width: trackOf(defaults, "Default"), via_diameter: viaOf("via_diameter"), via_drill: viaOf("via_drill") },
        { clearance, name: "Power", track_width: trackOf(power, "Power"), via_diameter: viaOf("via_diameter"), via_drill: viaOf("via_drill") },
      ],
      meta: { version: 4 },
      net_colors: null,
      netclass_assignments: null,
      netclass_patterns: patterns.map((pattern) => ({ netclass: "Power", pattern })),
    },
  }
  return JSON.stringify(project, null, 2) + "\n"
}

if (import.meta.main) {
  const [pagesPro, rootSch, ...extra] = process.argv.slice(2)
  if (pagesPro === undefined || rootSch === undefined || extra.length > 0) {
    console.error("usage: bun board-settings.ts <pages.kicad_pro> <root.kicad_sch>")
    process.exit(2)
  }
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "h7-bench-board-settings-"))
  try {
    const out = path.join(scratch, "pages.net")
    defaultExportNetlist(path.resolve(rootSch), out)
    const patterns = powerPatterns(importNetlist(fs.readFileSync(out, "utf8")))
    process.stdout.write(withBoardSettings(JSON.parse(fs.readFileSync(pagesPro, "utf8")), patterns))
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
}
