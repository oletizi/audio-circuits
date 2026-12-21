/**
 * The SoundSketch fit model, end to end, for one part set (`make soundsketch-enclosure PARTS=<set>`):
 *
 * 1. assemble the set in the 125B drilled to upstream's template, and run every fit check;
 * 2. propose a template (tools/cad/drill.ts): a diameter changes only where a check fails and the
 *    part states the hole it needs; re-assemble and re-check on the proposal, and keep a change
 *    only where the re-run clears it;
 * 3. write the report, the assembly STEP in the build state the checks measured, its
 *    one-solid-per-body twin for Onshape, the renders and their contact sheet.
 *
 * Outputs, under build/soundsketch-enclosure/<set>/: soundsketch-125B.step (the assembled,
 * jack-centred pose), soundsketch-125B-build-state.step, soundsketch-125B-simple.step (from the
 * build state), tayda-125B-soundsketch-proposed.txt, fit-report.md,
 * contact-sheet.png (and views/). With `--publish`, the report and the proposed template are also
 * copied to their committed places: docs/soundsketch/enclosure/fit-report-<set>.md and
 * docs/soundsketch/drill/tayda-125B-soundsketch-proposed-<set>.txt.
 *
 * `bun tools/soundsketch/enclosure.ts <set> [--publish]`, where <set> names
 * docs/soundsketch/enclosure/parts-<set>.json.
 */
import fs from "node:fs"
import path from "node:path"
import { assemble, TEMPLATE, type Assembly } from "../cad/assemble.ts"
import { readFootprints, readForkBoard } from "../cad/board.ts"
import { decideDrill, proposals, proposedTemplate } from "../cad/drill.ts"
import { defaultEnclosureSpecPath, loadEnclosureSpec } from "../cad/enclosure.ts"
import { repoRoot } from "../cad/env.ts"
import { loadEnclosureRules, type FitResult } from "../cad/fit.ts"
import { r3 } from "../cad/fit-checks.ts"
import { judgeFit, measureFit, writeBuildState } from "../cad/fit-run.ts"
import { GENERATED } from "../cad/generated.ts"
import { loadPartSet, type PartSet } from "../cad/part-set.ts"
import { renderSheet } from "../cad/render.ts"
import { countLine, writeReport } from "../cad/report.ts"
import { simpleAssembly } from "../cad/simple.ts"
import { parseTaydaTemplate } from "../cad/template.ts"

const VENDOR_OMITTED = "the manufacturer's own model: which features it leaves out is not stated by the manufacturer"

function generatedOmitted(model: string, who: string): string[] {
  const g = GENERATED.find((m) => m.name === model)
  if (g === undefined) throw new Error(`${who}: "${model}" is not a generated model (tools/cad/generated-parts.ts)`)
  return [...g.omitted]
}

/** Each modelled part's omitted features, by reference (the report puts them beside its rows). */
function omittedOf(set: PartSet): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const [ref, e] of Object.entries(set.board)) {
    if (e.source === "generated") out[ref] = generatedOmitted(e.model, ref)
    else if (e.source === "vendor") out[ref] = [VENDOR_OMITTED]
  }
  for (const s of set.stacked) out[s.name] = s.source === "generated" ? generatedOmitted(s.model, s.name) : [VENDOR_OMITTED]
  return out
}

/** Today's date on this machine's clock (not UTC, which can be the next day). */
function today(): string {
  const d = new Date()
  const two = (n: number): string => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

function rel(p: string): string {
  return path.relative(repoRoot(), p)
}

/** The build-state STEP, its one-solid twin and the renders for one template, and a sentence saying what they show. */
function shownState(a: Assembly, set: PartSet, results: readonly FitResult[], dir: string, which: string, template: string): { step: string; simple: string; sheet: string; boxed: string[]; text: string } {
  const step = path.join(dir, "soundsketch-125B-build-state.step")
  const { moves, shown } = writeBuildState(a, set, results, step)
  const anyBody = Object.values(moves)[0]
  if (anyBody === undefined) throw new Error("the build state moved no body; passMoves and the assembly disagree")
  const simple = path.join(dir, "soundsketch-125B-simple.step")
  const boxed = simpleAssembly(step, simple)
  const sheet = renderSheet(step, dir, `SoundSketch in its 125B: part set ${set.name}, ${which}`, `fork ${a.forkCommit.slice(0, 12)}, template ${template}, as assembled, rendered ${today()}`).sheet
  const heights = Object.entries(shown).map(([r, v]) => `${r} ${v.why}`).join(", ")
  return { step, simple, sheet, boxed, text: `for ${which} (\`${template}\`): \`${rel(step)}\`, its one-solid twin \`${rel(simple)}\` and the renders \`${rel(sheet)}\`, every board-borne body moved by the face-part fit (X ${r3(anyBody[0])}, Y ${r3(anyBody[1])} from the jack-centred pose), every part seated on the board, and each pot and toggle at the height of a way of mounting it that fits (its body on the face if that fits, else two nuts), or seated where none is shown to fit: ${heights}; its one-solid twin boxes (each its bounding box, not its shape): ${boxed.length === 0 ? "none" : boxed.join(", ")}` }
}

function main(argv: readonly string[]): void {
  const name = argv[0]
  if (name === undefined || name.startsWith("-")) throw new Error("usage: bun tools/soundsketch/enclosure.ts <part-set> [--publish]  (the set is docs/soundsketch/enclosure/parts-<part-set>.json)")
  const publish = argv.includes("--publish")
  const started = Date.now()
  const setFile = path.join(repoRoot(), "docs", "soundsketch", "enclosure", `parts-${name}.json`)
  if (!fs.existsSync(setFile)) throw new Error(`no part set "${name}": ${rel(setFile)} does not exist`)
  const templateFile = path.join(repoRoot(), TEMPLATE)
  const templateText = fs.readFileSync(templateFile, "utf8")
  const holes = parseTaydaTemplate(templateText)
  const fps = readFootprints(readForkBoard())
  const set = loadPartSet(setFile, fps.map((f) => f.ref), holes)
  const rules = loadEnclosureRules()
  const out = path.join(repoRoot(), "build", "soundsketch-enclosure", set.name)

  const a = assemble(set, out)
  const results = judgeFit(measureFit(a, set), rules)
  console.log(`template: ${countLine(results)}`)

  const props = proposals(results)
  const proposedFile = path.join(out, "tayda-125B-soundsketch-proposed.txt")
  const publishedTemplate = path.join(repoRoot(), "docs", "soundsketch", "drill", `tayda-125B-soundsketch-proposed-${set.name}.txt`)
  let rerun: FitResult[] | null = null
  let b: Assembly | null = null
  if (props.length > 0) {
    fs.writeFileSync(proposedFile, proposedTemplate(templateText, holes, props))
    b = assemble(set, path.join(out, "proposed"), { template: proposedFile })
    rerun = judgeFit(measureFit(b, set), rules)
    console.log(`proposal: ${countLine(rerun)}`)
  } else if (fs.existsSync(proposedFile)) {
    fs.rmSync(proposedFile)
  }
  const drill = decideDrill(holes, results, rerun)
  const changed = drill.filter((d) => d.status === "changed")
  // the template written is the decided one: a proposal the re-run did not clear is not in it
  const decided = proposedTemplate(templateText, holes, props.filter((p) => changed.some((d) => d.hole.line === p.line)))
  if (changed.length > 0) fs.writeFileSync(proposedFile, decided)
  else if (fs.existsSync(proposedFile)) fs.rmSync(proposedFile)

  // the STEP for Onshape and the renders, for each template: every part as it can be assembled,
  // each control at the height of a way of mounting it that fits, or seated where none is shown to fit
  const shown = [shownState(a, set, results, path.join(out, "template-original"), "the original template", TEMPLATE)]
  // the proposal as re-run (every proposed change); where the decision kept fewer, the written template differs and says so
  const allKept = props.every((p) => changed.some((d) => d.hole.line === p.line))
  if (rerun !== null && b !== null) shown.push(shownState(b, set, rerun, path.join(out, "template-proposed"), allKept ? "the proposed template" : "the proposal as re-run, with every proposed change (the written template keeps only the changes the re-run cleared)", rel(proposedFile)))
  const stepState = shown.map((x) => x.text).join("; ")
  const boxed = shown[0]?.boxed ?? []

  const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
  const report = writeReport(results, {
    partSet: set.name,
    forkCommit: a.forkCommit,
    unmodelled: a.unmodelled,
    layerOverrides: [...a.layerOverrides],
    omitted: omittedOf(set),
    date: today(),
    reading: a.reading,
    template: TEMPLATE,
    drill,
    proposedTemplate: changed.length === 0 ? null : rel(publish ? publishedTemplate : proposedFile),
    rules,
    enclosureOpen: [...spec.not_dimensioned],
    notModelled: [...spec.not_modelled],
    rerun,
    boxed,
    stepState,
    decisions: set.decisions.map((d) => ({ ...d, refs: Object.entries(set.board).filter(([, e]) => (e.build ?? []).includes(d.id)).map(([r]) => r) })),
  })
  fs.writeFileSync(path.join(out, "fit-report.md"), report)

  if (publish) {
    const docReport = path.join(repoRoot(), "docs", "soundsketch", "enclosure", `fit-report-${set.name}.md`)
    fs.writeFileSync(docReport, report)
    if (changed.length > 0) fs.writeFileSync(publishedTemplate, decided)
    else if (fs.existsSync(publishedTemplate)) fs.rmSync(publishedTemplate)
    console.log(`published ${rel(docReport)}${changed.length > 0 ? ` and ${rel(publishedTemplate)}` : ""}`)
  }
  console.log(`drill template: ${drill.map((d) => `${d.hole.line} ${d.status}${d.newDia === undefined ? "" : ` ${d.hole.dia}->${d.newDia}`}${d.newAt === undefined ? "" : ` (${d.hole.x}, ${d.hole.y})->(${d.newAt.x}, ${d.newAt.y})`}`).join(", ")}`)
  console.log(`wrote ${rel(a.step)} (assembled pose), ${shown.map((x) => `${rel(x.step)}, ${rel(x.simple)}, ${rel(x.sheet)}`).join(", ")}, ${rel(path.join(out, "fit-report.md"))}${changed.length > 0 ? `, ${rel(proposedFile)}` : ""}`)
  console.log(`took ${Math.round((Date.now() - started) / 1000)} s`)
}

if (import.meta.main) main(process.argv.slice(2))
