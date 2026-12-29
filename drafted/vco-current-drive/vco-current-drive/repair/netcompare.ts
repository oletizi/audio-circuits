/**
 * Compare a `kicad-cli` netlist export of the page against the VCO current drive's MODEL, through
 * `compareSheetToModel` - the production comparison the repository's own drafted-page tests use
 * (`tests/circuits/drafted-sheet.ts`). It reports component identity, net membership, pin
 * identity, values and footprints separately, and it carries the parts with NO declared footprint
 * in their own list rather than passing them: every pot of this circuit is one, because the
 * approved spec puts the panel parts on flying leads.
 *
 * `toImportedNetlist` is deliberately NOT used here: it refuses a component with no
 * `part.footprint` ("the footprint is what yields the VeroRoute import string"), which is every
 * panel part of this circuit, so it cannot lower this model at all.
 *
 * This is the binding check for a circuit with no committed netlist export of its own
 * (`TOOLING.md`, design change C2: *"the binding check is the drafted page's own `kicad-cli`
 * export compared with the model"*).
 *
 * usage: bun netcompare.ts <export.net>
 */
import { readFileSync } from "node:fs"
import { DESIGNATORS, vcoCurrentDrive } from "../../../../circuits/vco-current-drive/vco-current-drive.ts"
import { PIN_NUMBERS } from "../../../../circuits/vco-current-drive/parts.ts"
import { pinNumbersFromTable } from "../../../../lib/kicad/from-network.ts"
import { importNetlist } from "../../../../lib/kicad/netlist.ts"
import { compareSheetToModel } from "../../../../lib/kicad/sheet-agreement.ts"

const path = process.argv[2]
if (path === undefined) throw new Error("usage: bun netcompare.ts <export.net> - no export path given")
const exported = importNetlist(readFileSync(path, "utf8"))
const network = vcoCurrentDrive()
const designators = new Map(Object.entries(DESIGNATORS))
// `compareSheetToModel` keys its pin-number map by COMPONENT ID, not by kind; `pinNumbersFromTable`
// is the production builder for it, and it routes a multi-unit part (U2, three units) through its
// own `part.symbolPins` (design change C6) rather than through the per-kind table.
const pinNumbers = pinNumbersFromTable(network, PIN_NUMBERS)

const problems = compareSheetToModel(network, designators, pinNumbers, exported)
let differences = 0
for (const [what, lines] of [
  ["component identity", problems.componentIdentity],
  ["net membership", problems.netMembership],
  ["pin identity", problems.pinIdentity],
  ["values", problems.values],
] as const) {
  for (const line of lines) {
    differences++
    console.log(`${what}: ${line}`)
  }
}

// FOOTPRINTS ARE REPORTED AND DO NOT GATE, and the reason is a property of the drafting path
// rather than of this circuit: the copperhead intent carries a part's ref, lib id, value and
// group and NOTHING ELSE (`tools/draught/intent-from-network.ts`), so no drafted page here has
// ever carried a footprint. The staged preamp's page did not either - its hidden Footprint fields
// were added from the model when it was PROMOTED into `circuits/`, not when it was drafted
// (`drafted/transistor-preamp/transistor-preamp-staged/RECORD.md`). The count is printed on every
// run so a change in it is visible, and `RECORD.md` carries the list the page was committed with.
for (const line of problems.footprints) console.log(`footprint (reported, not gating): ${line}`)

const pins = Object.values(exported.nets).reduce((n, m) => n + m.length, 0)
console.log(
  `sheet: ${Object.keys(exported.nets).length} nets, ${pins} pins, ` +
  `${exported.components.length} components; ` +
  `${problems.footprints.length} footprint differences (reported, not gating); ` +
  `${problems.footprintsUndeclared.length} model components declare no footprint ` +
  `(compared against nothing, NOT a pass): ${problems.footprintsUndeclared.join(", ")}; ` +
  `binding differences ${differences}`,
)
process.exit(differences === 0 ? 0 : 1)
