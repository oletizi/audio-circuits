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
 * WHAT `netcompare.ts` DOES NOT COVER, STATED FIRST BECAUSE THIS COMMENT CLAIMED THE OPPOSITE.
 * Until 2026-12-11 item 3 below read: *"the repair's local label on `RV5.3` is the only thing
 * putting `CV_IN` on that export, and if the label were missing or on the wrong pin the comparison
 * fails on net membership."* **That was false, and it was the exact failure the paragraph above
 * condemns - a check asserted to cover something it cannot touch, three lines after the sentence
 * saying a check that cannot fail is worse than no check.** `compareSheetToModel` reduces every net
 * to a sorted MEMBER string and compares those strings (`lib/kicad/sheet-agreement.ts:223-225`,
 * `:484`): NET NAMES NEVER ENTER THE COMPARISON. Delete the label and the pin becomes a singleton
 * `unconnected-(RV5-Pad3)`, whose one-member set equals the model's own one-member set for the
 * port - so the partitions agree. Both halves measured on the committed page:
 *
 * - label DELETED:  `netcompare.ts` binding differences 0, exit 0.  ERC 1 error `pin_not_connected`.
 * - label RENAMED to `WRONG_NAME`:  binding differences 0, exit 0.  ERC 0 errors.
 *
 * So netcompare covers which pins share a net, and nothing about what a net is CALLED.
 *
 * FOUR THINGS THAT CAN FAIL, and what each one's reach actually is:
 *
 * 1. `tests/circuits/bench-drawing-inputs.test.ts` rebuilds the model's partition INDEPENDENTLY of
 *    `intentFromNetwork` and compares it against `drawingIntent()`, so the full intent is bound to
 *    the circuit before anything is withheld from it.
 * 2. `draftIntentOf` below refuses if the withheld net is gone, renamed, or has grown a second pin,
 *    and refuses if any OTHER net is short - so withholding can never widen quietly. Reach: the
 *    declaration in THIS file. It said nothing about `layout.py`'s second, independent naming of
 *    the same net and pin, which is the hole the renamed-label measurement above fell through.
 * 3. `repair/opgen.py`'s `Wiring`, over the op-list, before akcli sees it: `_check_withheld` is new
 *    with this correction and closes that hole - a withheld label net must be a net OF THE MODEL
 *    reaching exactly the one pin `layout.EXTRA_PINS` labels, read from the full intent. Beside it,
 *    the label assertions refuse a label that is missing, duplicated, or sitting on the end of a
 *    wire drawn for a different net. Reach: the op-list, not the committed sheet - these reach the
 *    sheet only through `replay.sh`, whose byte-for-byte comparison says the committed page IS what
 *    this chain produces. `_check_withheld` covers `CV_IN` and NOT `VCO_DRIVE`: this page's two
 *    labels are different things, and only the withheld one is checked this way (see below).
 * 4. ERC, which is what a MISSING label fails, and `verify.sh` now exits non-zero on a non-zero
 *    error count rather than printing it. It does NOT catch a misnamed one - see the measurement.
 *
 * None of the four catches a label whose name is wrong in the model as well, because then it is not
 * wrong. That is the whole of their reach and this comment claims no more of it.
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
 * The port nets withheld from the draft intent, with the pin the repair puts their label on.
 * Declared rather than detected so that a NEW one-endpoint net - which would mean the circuit
 * changed - refuses below instead of being dropped silently.
 *
 * NOT "named here and nowhere else", which this comment claimed until 2026-12-11: the same net and
 * the same pin are named again in `repair/layout.py`, by `EXTRA_PINS` and by `LABEL_NETS`, because
 * the repair runs as Python and cannot import this. TWO DECLARATIONS OF ONE FACT, and until the
 * correction nothing compared them - `opgen.Wiring._check_withheld` now binds `layout.py`'s copy to
 * the model directly, which is stronger than comparing it to this one.
 *
 * ONE OF THIS PAGE'S TWO LABELS IS HERE AND THE OTHER IS NOT. `CV_IN` is withheld, because it
 * reaches one pin. `VCO_DRIVE` reaches three and copperhead drafts it; its label names the net
 * where it leaves the page for the PT2399's pin 6, so it is a label on a drafted net and belongs in
 * `layout.LABEL_NETS` alone. `_check_withheld` tells the two apart by whether the draft intent
 * carries the net, rather than by a list anybody has to keep.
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
