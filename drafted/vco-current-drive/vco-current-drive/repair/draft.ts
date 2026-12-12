/**
 * The draft step for the VCO current drive's page: write `drawingIntent()`'s output, derive the intent
 * copperhead can actually draft from it, and run `make draw`'s OWN per-sheet mechanics on that -
 * `tools/draught/draw-sheet.ts`'s `draftRenderMeasure`, which drafts with copperhead, re-papers to
 * US Letter through `repaperToUSLetter`, renders with `kicad-cli`, and runs the measurement suite
 * with `selftest.py` first. Nothing here computes a coordinate, chooses a paper size, or decides
 * what to measure.
 *
 * WHY NOT `make draw`. That verb reads `process.cwd()` for a board directory holding a
 * `perfboard.json` (`make/perfboard.mk`). This circuit is an off-board bench experiment and is
 * deliberately not a board: declaring one would add an entry to the repository's board set that
 * every board-enumerating sweep then sees, which the approved spec did not ask for.
 *
 * WHY THE DRAFT INTENT IS NOT `drawingIntent()`'s OUTPUT, WHICH IS THE ONE DEVIATION HERE AND IS
 * NOT A FREE CHOICE. copperhead refuses a net with fewer than two endpoints
 * (`draughting/copperhead/src/kicad/draft/ir.ts:334`); the finding is fatal to `draft schematic`
 * (`ir.ts:481`) and its CLI has no override. This circuit's `cv_in` port reaches exactly one pin,
 * `RV5.3`, because the approved spec declares the experiments carry NO CONNECTOR COMPONENT
 * (`docs/superpowers/specs/2026-12-09-off-board-experiments-design.md`, "What is left to the
 * builder": *"the experiments declare ports and carry no connector component... a header a
 * breadboard does not have would be a false component"*). So `drawingIntent()`'s output cannot be
 * drafted as it stands, and the remedy is the one this repository already states for this exact
 * refusal on the multi-page path (`TOOLING.md`, design change C3): *"A port reaching ONE pin of its
 * block is left out of the intent, because copperhead refuses a net with one endpoint; its
 * hierarchical label goes on that pin."* Here the page is not part of a hierarchy, so the label the
 * repair puts on that pin is a LOCAL label of the net's own name, and the net is withheld from the
 * intent rather than removed from the circuit.
 *
 * WHAT KEEPS THAT HONEST, and what does NOT. The obvious candidate is
 * `verifyPageAgainstModel`, which does count an undrafted port as the singleton it is - but it
 * compares a page against a COMMITTED NETLIST EXPORT (`tools/draught/draw-partition.ts`), and this
 * circuit has none, because it is not a board and nothing generates one for it. Handed the model's
 * own nets instead, it would be comparing `intentFromNetwork`'s output against `intentFromNetwork`'s
 * output: a check that cannot fail is worse than no check, so it is not written here. An earlier
 * version of this comment promised an `intent_check.ts` doing exactly that; the file was never
 * written and the sentence is replaced rather than left pointing at nothing.
 *
 * Three things that CAN fail stand in its place, and between them they cover the withholding:
 *
 * 1. `tests/circuits/bench-drawing-inputs.test.ts` rebuilds the model's partition INDEPENDENTLY of
 *    `intentFromNetwork` and compares it against `drawingIntent()`, so the full intent is bound to
 *    the circuit before anything is withheld from it.
 * 2. `draftIntentOf` below refuses if the withheld net is gone, renamed, or has grown a second pin,
 *    and refuses if any OTHER net is short - so withholding can never widen quietly.
 * 3. `./netcompare.ts` compares the FINISHED page's own `kicad-cli` netlist export against the
 *    model through `compareSheetToModel`. This is where the withheld net has to come back: the
 *    repair's local label on `RV5.3` is the only thing putting `CV_IN` on that export, and if the
 *    label were missing or on the wrong pin the comparison fails on net membership.
 *
 * usage: bun drafted/vco-current-drive/vco-current-drive/repair/draft.ts [<out-dir>] [<draft-intent-path>]
 *   with no second argument it writes both intents under build/draw/ and drafts from the derived
 *   one; with one it drafts that file as it stands and writes nothing (the arrangement variants).
 */
import fs from "node:fs"
import path from "node:path"
import { drawingIntent } from "../../../../circuits/vco-current-drive/vco-current-drive.drawing.ts"
import { draftRenderMeasure } from "../../../../tools/draught/draw-sheet.ts"
import type { CopperheadIntent } from "../../../../tools/draught/intent-from-network.ts"
import { moduleRepoRoot } from "../../../../tools/perfboard/repo-root.ts"

const NAME = "vco-current-drive"

/**
 * The port nets withheld from the draft intent, each named here and nowhere else, with the pin the
 * repair puts their label on. Declared rather than detected so that a NEW one-endpoint net - which
 * would mean the circuit changed - refuses below instead of being dropped silently.
 */
export const WITHHELD_PORT_NETS: Readonly<Record<string, string>> = { CV_IN: "RV5.3" }

/** The intent copperhead is given: `drawingIntent()`'s, minus the withheld port nets. */
export function draftIntentOf(full: CopperheadIntent): CopperheadIntent {
  for (const [name, pin] of Object.entries(WITHHELD_PORT_NETS)) {
    const net = full.nets.find((n) => n.name === name)
    if (net === undefined) {
      throw new Error(
        `draft.ts withholds net "${name}" from the draft intent, and the circuit no longer has it. ` +
          "Either the net was renamed or the port was removed; correct WITHHELD_PORT_NETS, and check " +
          "whether the repair's label on that pin still belongs on the page.",
      )
    }
    if (net.pins.length !== 1 || net.pins[0] !== pin) {
      throw new Error(
        `draft.ts withholds net "${name}" because it reached exactly one pin (${pin}), which copperhead ` +
          `refuses to draft. It now reaches [${net.pins.join(", ")}], so copperhead can draft it: remove ` +
          "it from WITHHELD_PORT_NETS and drop the repair's label on that pin, which a wire now replaces.",
      )
    }
  }
  const withheld = new Set(Object.keys(WITHHELD_PORT_NETS))
  const kept = full.nets.filter((n) => !withheld.has(n.name))
  const short = kept.filter((n) => n.pins.length < 2)
  if (short.length > 0) {
    throw new Error(
      `the intent has ${short.length} net(s) copperhead will refuse, none of them declared in ` +
        `WITHHELD_PORT_NETS: ${short.map((n) => `${n.name} [${n.pins.join(", ")}]`).join("; ")}. ` +
        "copperhead needs at least two endpoints on a net (draughting/copperhead/src/kicad/draft/ir.ts:334). " +
        "A net that reaches one pin is a port with no connector component; decide where its label goes and " +
        "declare it above, rather than letting the draft drop it.",
    )
  }
  return { ...full, nets: kept }
}

const root = moduleRepoRoot()
const outDir = process.argv[2] ?? path.join(root, "build", "draw", NAME)
let intentPath = process.argv[3]

if (intentPath === undefined) {
  const full = drawingIntent()
  const fullPath = path.join(root, "build", "draw", `${NAME}.intent.json`)
  intentPath = path.join(root, "build", "draw", `${NAME}.draft-intent.json`)
  fs.mkdirSync(path.dirname(fullPath), { recursive: true })
  fs.writeFileSync(fullPath, `${JSON.stringify(full, null, 2)}\n`)
  fs.writeFileSync(intentPath, `${JSON.stringify(draftIntentOf(full), null, 2)}\n`)
  console.log(`wrote ${fullPath} (drawingIntent()'s own output, ${full.nets.length} nets)`)
  console.log(`wrote ${intentPath} (drafted from; withheld ${Object.keys(WITHHELD_PORT_NETS).join(", ")})`)
}

const run = draftRenderMeasure({ outDir, name: NAME, intentPath, projectSymbolLibraries: [] })
for (const line of run.stdout) console.log(line)
for (const line of run.stderr) console.error(line)
console.log(`\nsheet: ${run.schematicPath}`)
console.log(`drafted: ${run.drafted}; every step ran: ${run.ok}`)
process.exit(run.ok ? 0 : 1)
