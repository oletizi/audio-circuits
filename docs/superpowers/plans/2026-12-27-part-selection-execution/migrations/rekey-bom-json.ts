/**
 * ONE-OFF MIGRATION (part-selection plan, Task 11a; controller addendum items 1, 2 and 3). Not a tool:
 * it is committed here, beside the plan's execution record, so the edit it made to every
 * boards/<board>/bom.json can be re-checked, and it is not kept in tools/.
 *
 * What it does to each bom.json, and nothing else:
 *
 * 1. Re-keys `allowances` and `excluded`. They were keyed by the OLD line keys, which carried a
 *    resistor's or capacitor's part number and no requirement; the required path's keys drop the
 *    part number from a resistor or capacitor and end ` [<requirement label>]`
 *    (tools/bom/needs.ts `deriveRequiredNeeds`). Each old key is mapped to the ONE new line that
 *    holds every designator the old line held. An old key whose designators are on no line, or are
 *    split across two, refuses: an allowance or exclusion is never guessed onto a line.
 * 2. Deletes `substitutions` (superseded by the position envelopes; supersede means delete).
 * 3. Gives each socket extra a `requirement` (kind and the Specs fields its catalog entry states),
 *    so select chooses its part like a line's. The socket entries state no `package`, so it is not
 *    listed: a requirement on a field no candidate states would refuse every socket.
 *
 * The `lines` stay in the old string form: `make select` (Task 11c) replaces them.
 *
 * Run from the repository root: `bun docs/superpowers/plans/2026-12-27-part-selection-execution/migrations/rekey-bom-json.ts`
 * It prints the old-to-new key map, and `--dry-run` writes nothing.
 */
import fs from "node:fs"
import type { CapacitorComponent, Component, ResistorComponent } from "../../../../../lib/model/types.ts"
import path from "node:path"
import { loadBoardInputs } from "../../../../../tools/bom/board-inputs.ts"
import { checkAllowance } from "../../../../../tools/bom/fit.ts"
import { capacitorInput, resistorInput } from "../../../../../tools/bom/line-input.ts"
import { noPartRuleFor } from "../../../../../tools/bom/footprints.ts"
import { footprintOf } from "../../../../../tools/bom/line-input.ts"
import type { RequiredLine } from "../../../../../tools/bom/types.ts"
import { boardCircuitFrom } from "../../../../../tools/perfboard/board-circuit.ts"
import { assertDesignators, assertPinNumbers } from "../../../../../tools/perfboard/circuit-exports.ts"
import { loadDeclaration } from "../../../../../tools/perfboard/declaration.ts"
import { circuitFromModule, importCircuitModule } from "../../../../../tools/perfboard/load.ts"
import { isRecord } from "../../../../../tools/perfboard/guards.ts"

const ROOT = process.cwd()

function isResistor(component: Component): component is ResistorComponent {
  return component.kind === "resistor"
}

function isCapacitor(component: Component): component is CapacitorComponent {
  return component.kind === "capacitor"
}
const DRY_RUN = process.argv.includes("--dry-run")

/** The extras that get a requirement, by catalog id: the Specs fields each entry states. */
const SOCKET_REQUIREMENTS: Readonly<Record<string, { readonly specs: Readonly<Record<string, number>>; readonly why: string }>> = {
  "socket-dip6-open-frame-tin-7.62mm": { specs: { pins: 6, rowSpacingMm: 7.62, pitchMm: 2.54 }, why: "a DIP-6 socket at 7.62 mm row spacing, to hold the DIP-6 part on its footprint" },
  "socket-dip8-open-frame-tin-7.62mm": { specs: { pins: 8, rowSpacingMm: 7.62, pitchMm: 2.54 }, why: "a DIP-8 socket at 7.62 mm row spacing, to hold the DIP-8 part on its footprint" },
  "socket-dip14-open-frame-tin-7.62mm": { specs: { pins: 14, rowSpacingMm: 7.62, pitchMm: 2.54 }, why: "a DIP-14 socket at 7.62 mm row spacing, to hold the DIP-14 part on its footprint" },
  "socket-dip16-open-frame-tin-7.62mm": { specs: { pins: 16, rowSpacingMm: 7.62, pitchMm: 2.54 }, why: "a DIP-16 socket at 7.62 mm row spacing, to hold the DIP-16 part on its footprint" },
  "socket-to92-3position-machined-2.54mm": { specs: { pins: 3, pitchMm: 2.54 }, why: "a 3-position socket at 2.54 mm pitch, to hold a TO-92 transistor" },
}

/** Old key -> designators, from each component's own line input, as the deleted `deriveNeeds` keyed it. */
async function oldKeys(board: string): Promise<ReadonlyMap<string, ReadonlySet<string>>> {
  const declaration = loadDeclaration(path.join(ROOT, "boards", board, "perfboard.json"))
  const module = await importCircuitModule(declaration)
  const circuit = boardCircuitFrom(
    circuitFromModule(module, declaration), assertDesignators(module["DESIGNATORS"], declaration),
    assertPinNumbers(module["PIN_NUMBERS"], declaration),
  )
  const keys = new Map<string, Set<string>>()
  // A resistor's key does not depend on its dissipation, only its rating does; zero is passed so the
  // input can be built, and its rating is not read here.
  const noDissipation = new Map([...circuit.byRef.values()].map((component) => [component.id, 0]))
  for (const [ref, component] of circuit.byRef) {
    if (noPartRuleFor(footprintOf(component)) !== undefined) continue
    let key: string | undefined
    if (isResistor(component)) key = resistorInput(component, noDissipation).key
    if (isCapacitor(component)) key = capacitorInput(component, 0).key
    if (key === undefined) continue
    const refs = keys.get(key) ?? new Set<string>()
    refs.add(ref)
    keys.set(key, refs)
  }
  return keys
}

/** The new line an old key's designators all sit on, or a refusal naming why there is none. */
function newKeyFor(oldKey: string, old: ReadonlyMap<string, ReadonlySet<string>>, lines: readonly RequiredLine[]): string {
  // Already a new key (a second run): it maps to itself, so the migration is idempotent.
  if (lines.some((line) => line.key === oldKey)) return oldKey
  // A non-passive keeps its key and gains the requirement suffix: the new key is the old one plus " [".
  const suffixed = lines.filter((line) => line.key.startsWith(`${oldKey} [`))
  if (suffixed.length === 1 && suffixed[0] !== undefined) return suffixed[0].key
  const refs = old.get(oldKey)
  if (refs === undefined) throw new Error(`old key "${oldKey}" names no line of the circuit, old or new; remove it by hand.`)
  const holding = lines.filter((line) => [...refs].every((ref) => line.designators.includes(ref)))
  if (holding.length !== 1 || holding[0] === undefined) {
    throw new Error(`old key "${oldKey}" (${[...refs].join(", ")}) is held by ${holding.length} new lines, not one; settle it by hand.`)
  }
  return holding[0].key
}

function socketRequirement(extra: unknown): unknown {
  if (!isRecord(extra) || typeof extra["part"] !== "string") return extra
  const requirement = SOCKET_REQUIREMENTS[extra["part"]]
  if (requirement === undefined || extra["requirement"] !== undefined) return extra
  return { ...extra, requirement: { kind: "accessory", specs: requirement.specs, why: requirement.why } }
}

async function migrate(board: string): Promise<void> {
  const file = path.join(ROOT, "boards", board, "bom.json")
  const json: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (!isRecord(json)) throw new Error(`${file}: not an object`)
  const declaration = loadDeclaration(path.join(ROOT, "boards", board, "perfboard.json"))
  const { lines } = await loadBoardInputs(declaration, { repoRoot: ROOT })
  const old = await oldKeys(board)

  const out: Record<string, unknown> = { ...json }
  const allowances = json["allowances"]
  if (isRecord(allowances)) {
    const rekeyed: Record<string, unknown> = {}
    for (const [key, allowance] of Object.entries(allowances)) {
      const next = newKeyFor(key, old, lines)
      console.log(`${board}: allowance  "${key}"\n${" ".repeat(board.length)}  ->          "${next}"`)
      const line = lines.find((candidate) => candidate.key === next)
      if (line === undefined || !isRecord(allowance) || typeof allowance["diameterMm"] !== "number" || typeof allowance["why"] !== "string") {
        throw new Error(`${file}: allowance "${key}" did not land on a line, or is malformed`)
      }
      // The same refusal make bom applies: the allowance must mean something for its new line.
      checkAllowance(line, { diameterMm: allowance["diameterMm"], why: allowance["why"] }, file)
      rekeyed[next] = allowance
    }
    out["allowances"] = rekeyed
  }
  const excluded = json["excluded"]
  if (Array.isArray(excluded)) {
    out["excluded"] = excluded.map((exclusion: unknown) => {
      if (!isRecord(exclusion) || typeof exclusion["line"] !== "string") throw new Error(`${file}: a malformed exclusion`)
      const next = newKeyFor(exclusion["line"], old, lines)
      console.log(`${board}: excluded   "${exclusion["line"]}"\n${" ".repeat(board.length)}  ->          "${next}"`)
      return { ...exclusion, line: next }
    })
  }
  if (out["substitutions"] !== undefined) {
    console.log(`${board}: substitutions deleted: ${Object.keys(isRecord(out["substitutions"]) ? out["substitutions"] : {}).join(", ")}`)
    delete out["substitutions"]
  }
  if (Array.isArray(json["extras"])) out["extras"] = json["extras"].map(socketRequirement)
  if (!DRY_RUN) fs.writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`)
}

const boards = fs.readdirSync(path.join(ROOT, "boards"))
  .filter((board) => fs.existsSync(path.join(ROOT, "boards", board, "bom.json")))
  .sort()
for (const board of boards) await migrate(board)
console.log(DRY_RUN ? "dry run: nothing written." : `rewrote ${boards.length} bom.json files.`)
