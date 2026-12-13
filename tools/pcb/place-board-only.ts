/**
 * BOARD-ONLY FOOTPRINTS - footprints that belong to the board and to no schematic symbol (a drilled mounting hole, a
 * panel's mouse bites) - written onto a board as text forms from their library files' own bytes
 * (`./footprint-instance.ts`), locked, with KiCad's "Not in schematic" attribute (`board_only`).
 *
 * WHY `board_only`. It is KiCad's own mechanism for exactly this: `kicad-cli pcb drc --schematic-parity` skips a
 * `board_only` footprint when it looks for extra footprints and for duplicate references
 * (`drc_test_provider_schematic_parity.cpp`, 10.0.5), so a hole with no symbol is not reported as a board/schematic
 * disagreement. The model-level check (`./board-model-check.ts`) exempts the same footprints by name, with a reason.
 *
 * Re-run safe: every form this writes carries a uuid derived from its reference, and `withoutBoardOnly` removes
 * exactly those before anything else touches the board, so the same input writes the same bytes.
 */
import fs from "node:fs"
import path from "node:path"
import { assertStillParses, withoutTopLevelForms, withTopLevelForms } from "./board-forms.ts"
import { derivedUuid, type BoardOnlyFootprintSpec } from "./board-geometry.ts"
import { footprintInstanceForm } from "./footprint-instance.ts"

const uuidOf = (ref: string): string => derivedUuid(`board-only:${ref}`)

/** `boardText` without the board-only footprints `specs` names (matched by their derived uuid), and how many went. */
export function withoutBoardOnly(boardText: string, where: string, specs: readonly BoardOnlyFootprintSpec[]): { readonly text: string; readonly removed: number } {
  const uuids = specs.map((s) => uuidOf(s.ref))
  return withoutTopLevelForms(boardText, where, (form, body) => form.name === "footprint" && uuids.some((u) => body.includes(`(uuid "${u}")`)))
}

/**
 * `boardText` with each spec's footprint added, read from `<libraries[nickname]>/<Name>.kicad_mod`. A nickname the
 * board does not declare, or a file that is not there, refuses: a footprint written from a guessed library is one the
 * board's fp-lib-table cannot resolve.
 */
export function withBoardOnly(
  boardText: string,
  where: string,
  specs: readonly BoardOnlyFootprintSpec[],
  libraries: Readonly<Record<string, string>>,
): string {
  const seen = new Set<string>()
  const forms = specs.map((s) => {
    if (seen.has(s.ref)) throw new Error(`${where}: board-only reference ${s.ref} is given twice`)
    seen.add(s.ref)
    const [nickname = "", name = ""] = s.footprint.split(":")
    const dir = libraries[nickname]
    if (dir === undefined) {
      throw new Error(`${where}: ${s.ref}'s footprint ${s.footprint} names library "${nickname}", which the board's projectLibraries do not declare (${Object.keys(libraries).join(", ") || "none"}).`)
    }
    const file = path.join(dir, `${name}.kicad_mod`)
    if (!fs.existsSync(file)) throw new Error(`${where}: ${s.ref}'s footprint file ${file} does not exist.`)
    return footprintInstanceForm(fs.readFileSync(file, "utf8"), file, {
      library: nickname, name, reference: s.ref, x: s.x, y: s.y, uuid: uuidOf(s.ref), locked: true, boardOnly: true,
    })
  })
  if (forms.length === 0) return boardText
  const text = withTopLevelForms(boardText, where, forms)
  assertStillParses(text, where)
  return text
}
