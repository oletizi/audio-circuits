import path from "node:path"
import { loadDeclaration, boardName } from "../../tools/perfboard/declaration.ts"
import { loadBoardInputs, REAL_BOM_FS } from "../../tools/bom/board-inputs.ts"
import { requiredMisfits } from "../../tools/bom/requirement-fit.ts"
import { qualifyingSources } from "../../tools/bom/candidates.ts"
import { requirementMismatches, isUprightRequirement } from "../../tools/bom/extra-candidates.ts"

const boards = ["power", "audio-in", "audio-out", "bypass", "io"]
const exists = (p: string) => REAL_BOM_FS.exists(p)
let loadedCat: ReadonlyMap<string, any> = new Map()
const summary: string[] = []
const needHeight = new Set<string>()
for (const b of boards) {
  const dir = `boards/h7-seed-stack-${b}`
  const decl = loadDeclaration(path.resolve(dir, "perfboard.json"))
  const inputs = await loadBoardInputs(decl, {})
  const bom = JSON.parse(REAL_BOM_FS.readText(path.resolve(dir, "bom.json"))) as { allowances?: Record<string, any>; extras?: any[] }
  loadedCat = inputs.catalog
  const bound = inputs.requirements.bodyHeightMaxMm?.value
  console.log(`== ${b} bound=${bound}`)
  for (const line of inputs.lines) {
    if (line.bodyHeightMaxMm === undefined) continue
    const allowance = bom.allowances?.[line.key]
    let after = 0, before = 0
    const missing: string[] = []
    for (const e of inputs.catalog.values()) {
      const ms = requiredMisfits(line, e, allowance, exists)
      const nonH = ms.filter((m) => m.field !== "param:body-height-mm")
      if (nonH.length > 0) continue
      before++; needHeight.add(e.id)
      if (ms.length === 0) after++
      else { missing.push(e.id) }
    }
    console.log(`${line.key}\n   fits-apart-from-height=${before} qualify-now=${after} unstated/over=${missing.join(",")}`)
    summary.push(`${b}|${line.key}|${before}|${after}`)
  }
  (bom.extras ?? []).forEach((x: any, i: number) => {
    const r = x.requirement
    if (!r || !isUprightRequirement(r)) return
    let after = 0, before = 0
    const missing: string[] = []
    for (const e of inputs.catalog.values()) {
      const ms = requirementMismatches(r, e, bound)
      if (ms.filter((m) => m.field !== "param:body-height-mm").length > 0) continue
      before++
      needHeight.add(e.id); if (ms.length === 0) after++; else missing.push(e.id)
    }
    console.log(`EXTRA ${i} ${JSON.stringify(r.specs)}\n   fits-apart-from-height=${before} qualify-now=${after} unstated/over=${missing.join(",")}`)
    summary.push(`${b}|extra ${JSON.stringify(r.specs)}|${before}|${after}`)
  })
}
console.log("\nENTRIES:")
for (const id of [...needHeight].sort()) { const e = loadedCat.get(id)!; console.log(id, "|", e.manufacturer, e.mpn, "| h=", e.parameters["body-height-mm"], "| ev=", e.evidence.filter((v:any)=>v.spec==="param:body-height-mm").map((v:any)=>v.note).join(" // ")) }
