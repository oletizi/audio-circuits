/**
 * ONE-OFF MIGRATION (part-selection plan, final-review fix wave, item I4). Not a tool: it is committed
 * here, beside the plan's execution record, so the edit it made to parts/*.json can be re-checked, and
 * it is not kept in tools/.
 *
 * What it does, and nothing else: in every parts/<id>.json that states `specs.esrOhms`, it renames
 * that field to `specs.esrMaxOhms` (same value, same position in `specs`) and renames the evidence
 * entry naming it from `"spec": "esrOhms"` to `"spec": "esrMaxOhms"` (same url, same note). The field
 * always held the datasheet's stated maximum ESR (plan Task 1); the new name says so, because a
 * maximum cannot show a lower ESR bound is met (tools/bom/esr.ts). No typical or minimum ESR is
 * written: none is derived from a maximum.
 *
 * It refuses, writing nothing, if an entry states `esrOhms` without evidence for it or with two
 * evidence entries for it, or already states `esrMaxOhms`.
 *
 * Run from the repository root:
 *   bun docs/superpowers/plans/2026-12-27-part-selection-execution/migrations/esr-max-ohms.ts [--dry-run]
 * It prints each file it changes.
 */
import fs from "node:fs"
import path from "node:path"
import { isRecord } from "../../../../../tools/perfboard/guards.ts"

const PARTS = path.join(process.cwd(), "parts")
const dryRun = process.argv.includes("--dry-run")

function renamedKey(record: Record<string, unknown>, from: string, to: string): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key === from ? to : key, value]))
}

function migrate(file: string, json: unknown): Record<string, unknown> | undefined {
  if (!isRecord(json)) throw new Error(`${file}: not an object`)
  const specs = json["specs"]
  if (!isRecord(specs) || specs["esrOhms"] === undefined) return undefined
  if (specs["esrMaxOhms"] !== undefined) throw new Error(`${file}: states both esrOhms and esrMaxOhms`)
  const evidence = json["evidence"]
  if (!Array.isArray(evidence)) throw new Error(`${file}: evidence is not an array`)
  const named = evidence.filter((entry) => isRecord(entry) && entry["spec"] === "esrOhms")
  if (named.length !== 1) throw new Error(`${file}: ${named.length} evidence entries name esrOhms, expected 1`)
  return {
    ...json,
    specs: renamedKey(specs, "esrOhms", "esrMaxOhms"),
    evidence: evidence.map((entry) => (isRecord(entry) && entry["spec"] === "esrOhms" ? { ...entry, spec: "esrMaxOhms" } : entry)),
  }
}

const changes: { file: string; text: string }[] = []
for (const name of fs.readdirSync(PARTS).filter((entry) => entry.endsWith(".json")).sort()) {
  const file = path.join(PARTS, name)
  const before = fs.readFileSync(file, "utf8")
  const json: unknown = JSON.parse(before)
  if (`${JSON.stringify(json, null, 2)}\n` !== before) {
    if (before.includes('"esrOhms"')) throw new Error(`${file}: not in JSON.stringify(_, null, 2) form, so a rewrite would change more than the field`)
    continue
  }
  const after = migrate(file, json)
  if (after !== undefined) changes.push({ file, text: `${JSON.stringify(after, null, 2)}\n` })
}
for (const change of changes) {
  console.log(`${dryRun ? "would change" : "changed"} ${path.relative(process.cwd(), change.file)}`)
  if (!dryRun) fs.writeFileSync(change.file, change.text)
}
console.log(`${changes.length} file(s)`)
