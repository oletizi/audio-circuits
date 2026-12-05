/**
 * `bun tools/pcb/build-guide-cli.ts [--out <file>] [--check]`
 *
 * Renders `docs/pt2399-core/BUILD.md` from the fabricated board and the circuit
 * model. With `--check` it renders and compares instead of writing, exiting 3
 * when the committed document no longer matches what the board says - which is
 * what `make check` wants and what a hand edit to the guide trips.
 *
 * **IT READS THE OWNER'S LIVE BOARD, DELIBERATELY.** A build guide is about the
 * DELIVERABLE: the boards in his hands. `tests/pcb/placed-board.ts` states the
 * dividing line this follows - a test of the tooling takes the committed
 * fixture, a statement about the artifact takes the artifact - and a guide
 * generated from a fixture would describe a board nobody has.
 *
 * The assembly plot is NOT written here and not committed. `kicad-cli` stamps a
 * creation date into every export, so a committed plot would make the
 * regeneration step dirty the tree on every run; `make/pcb.mk` writes it to the
 * git-ignored `build/` instead, which is the same call `.gitignore` already
 * records for the stripboard build packets.
 */
import fs from "node:fs"
import path from "node:path"
import { renderBuildGuide } from "./build-guide.ts"
import { BuildGuideRefusal } from "./build-guide-read.ts"
import { BOM_RAIL, DESIGNATORS, pt2399Core } from "../../circuits/pt2399-core/pt2399-core.ts"

const REPO = path.resolve(import.meta.dir, "../..")
export const BOARD = path.join(REPO, "circuits/pt2399-core/pt2399-core.kicad_pcb")
export const RULES = path.join(REPO, "circuits/pt2399-core/placement-rules.json")
export const GUIDE = path.join(REPO, "docs/pt2399-core/BUILD.md")

/** The guide as this repository's own board and model say it today. */
export function currentGuide(): string {
  return renderBuildGuide({
    boardText: fs.readFileSync(BOARD, "utf8"),
    boardPath: BOARD,
    rules: JSON.parse(fs.readFileSync(RULES, "utf8")),
    rulesPath: RULES,
    designators: DESIGNATORS,
    ports: pt2399Core().ports,
    rail: BOM_RAIL,
  })
}

function main(argv: readonly string[]): number {
  const check = argv.includes("--check")
  const outAt = argv.indexOf("--out")
  const out = outAt < 0 ? GUIDE : argv[outAt + 1]
  if (outAt >= 0 && out === undefined) {
    process.stderr.write("--out needs a path\n")
    return 2
  }
  let rendered: string
  try {
    rendered = currentGuide()
  } catch (error) {
    if (!(error instanceof BuildGuideRefusal)) throw error
    process.stderr.write(`${error.message}\n`)
    return 2
  }
  if (check) {
    const committed = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : null
    if (committed === rendered) {
      process.stdout.write(`${path.relative(REPO, out)} is what the board says.\n`)
      return 0
    }
    process.stderr.write(
      `${path.relative(REPO, out)} is ${committed === null ? "missing" : "not what the board says"}. ` +
        "The guide is generated from circuits/pt2399-core/pt2399-core.kicad_pcb and " +
        "circuits/pt2399-core/pt2399-core.ts; regenerate it with `make build-guide-pt2399-core` rather than " +
        "editing it, or the next regeneration throws the edit away.\n",
    )
    return 3
  }
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, rendered)
  process.stdout.write(`wrote ${path.relative(REPO, out)}\n`)
  return 0
}

if (import.meta.main) process.exit(main(process.argv.slice(2)))
