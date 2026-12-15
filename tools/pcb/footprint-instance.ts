/**
 * TURN A `.kicad_mod` INTO A BOARD `(footprint ...)` INSTANCE, from the library
 * file's own bytes.
 *
 * READ, NOT RETYPED, and that is the whole reason this exists. A hand-written
 * copy of a footprint inside a fixture or a tool can carry a different
 * courtyard from the library file while every test that reads the library goes
 * on passing - and a courtyard is exactly what the mounting-hole envelope gate
 * compares. This repository has twice shipped a footprint name that does not
 * exist; a footprint whose geometry silently disagrees with its library would
 * be the same failure with nothing to sweep it against.
 *
 * WHAT THE CONVERSION ACTUALLY IS. A `.kicad_mod` and a board footprint are the
 * same form with three differences, and nothing else is touched:
 *
 *  - the library file's `(version ...)` / `(generator ...)` /
 *    `(generator_version ...)` belong to the FILE and not to the instance;
 *  - an instance carries a `(uuid ...)`, an `(at x y)` and optionally
 *    `(locked yes)`, none of which a library file has;
 *  - the name becomes `Library:Name`, and `REF**` becomes a real designator.
 *
 * Children are copied as TEXT and re-indented from library depth to board
 * depth: a library file indents a footprint's children once and a board indents
 * them twice. See `indented` for why that is not one tab added to every line.
 */
import { parseSexpr } from "../../lib/kicad/sexpr.ts"
import { topLevelForms } from "./board-forms.ts"

export interface FootprintInstanceOptions {
  /** The library nickname, as an `fp-lib-table` defines it. */
  readonly library: string
  /** The footprint name, which must be the one the file declares. */
  readonly name: string
  readonly reference: string
  readonly x: number
  readonly y: number
  /** Degrees, KiCad's sense. Omitted rather than written as 0, as KiCad does. */
  readonly rotation?: number
  readonly uuid: string
  readonly locked: boolean
  /**
   * KiCad's "Not in schematic" attribute (`board_only`). A part with no
   * schematic symbol - a mounting hole, a fiducial - is reported by
   * `kicad-cli pcb drc --schematic-parity` as an extra footprint unless it
   * carries this. It is a per-INSTANCE decision, so it is a parameter here and
   * not a property of the library file.
   *
   * MEASURED, not assumed, by `integration/pcb/mounting-envelope-drc.test.ts`: on
   * KiCad 10.0.5 a mounting hole without it produces one parity finding,
   * `Extra footprint`, and with it produces none. `tools/pcb/drc-policy.ts`
   * tolerates zero parity findings at any severity, so a hole placed without
   * this attribute fails `make parity-pt2399-core`.
   */
  readonly boardOnly: boolean
  /**
   * Move the `Reference` label to this y offset in the footprint's own frame,
   * leaving its x and its angle alone.
   *
   * A per-INSTANCE silkscreen position, which is what KiCad expects to differ
   * from a library copy: the moved-label board draws no `lib_footprint_mismatch`
   * at all, while rotating the footprint to achieve the same thing does. See
   * `./mounting-hardware.ts`'s `inwardLabelOffsetY` for the measurement.
   */
  readonly referenceOffsetY?: number
}

/** Children of a `.kicad_mod` root that describe the FILE rather than the part. */
const FILE_ONLY = new Set(["version", "generator", "generator_version"])

/**
 * A footprint origin, in the spelling a board carries it in: six decimal places.
 *
 * **NOT COSMETIC, AND MEASURED.** `pcbnew` and the routing engine both write a
 * footprint's `(at x y)` with six decimals, and the engine rewrites EVERY
 * footprint when it re-places a board - the locked mounting holes included. So
 * a tool that emitted `(at 14 14)` produced a board that, once the engine had
 * been over it, read `(at 14.000000 14.000000)`, and re-running the documented
 * `make geometry-pt2399-core` then rewrote those four lines back. Four hunks of
 * churn, a dirty tree, and `tests/pcb/settled-geometry.test.ts`'s mutation going
 * red for a reason unrelated to what it checks - so the documented regeneration
 * path broke the suite, which is a trap rather than an inconvenience.
 *
 * Writing the board's own spelling makes the geometry step byte-idempotent, and
 * `integration/pcb/mounting-hole-placement.test.ts` pins that against the committed
 * board. If a KiCad or engine release changes the format, that test goes red and
 * names it instead of the churn reappearing silently.
 */
function coord(value: number): string {
  return value.toFixed(6)
}

/**
 * One copied child form, re-indented from library depth to board depth.
 *
 * **THE FIRST LINE NEEDS TWO TABS AND THE REST NEED ONE, which is why this is
 * not `map(line => "\t" + line)`.** `topLevelForms` returns a span that STARTS
 * AT THE `(`, so the form's opening line arrives with no leading whitespace
 * while its continuation lines keep the library file's own indentation. Adding
 * one tab to every line therefore put each child's opening line at depth 1 and
 * its children at depth 3 - a form that reads as mis-nested to anyone scanning
 * the committed board, and flatly contradicting this module's own stated
 * contract. KiCad parses it either way and rewrites it on save, so this was
 * cosmetic; the docstring saying otherwise was not.
 */
function indented(body: string): string {
  return body
    .split("\n")
    .map((line, index) => (index === 0 ? `\t\t${line}` : `\t${line}`))
    .join("\n")
}

export function footprintInstanceForm(
  libraryText: string,
  where: string,
  opts: FootprintInstanceOptions,
): string {
  const root = parseSexpr(libraryText)
  if (root.name !== "footprint") {
    throw new Error(`${where}: the root form is "${root.name}", not "footprint" - this is not a .kicad_mod`)
  }
  if (root.atoms[0] !== opts.name) {
    throw new Error(
      `${where}: the file declares footprint ${JSON.stringify(root.atoms[0])}, but an instance of ` +
        `"${opts.name}" was asked for. Refused rather than relabelled: the name is how the board, ` +
        "the fp-lib-table entry and the tests refer to the same geometry.",
    )
  }
  const at =
    opts.rotation === undefined || opts.rotation === 0
      ? `(at ${coord(opts.x)} ${coord(opts.y)})`
      : `(at ${coord(opts.x)} ${coord(opts.y)} ${Number(opts.rotation.toFixed(4))})`
  const lines: string[] = [`(footprint "${opts.library}:${opts.name}"`]
  if (opts.locked) lines.push("\t\t(locked yes)")
  lines.push(`\t\t(uuid "${opts.uuid}")`)
  lines.push(`\t\t${at}`)

  let sawReference = false
  let sawAttr = false
  for (const form of topLevelForms(libraryText, where)) {
    if (FILE_ONLY.has(form.name)) continue
    let body = libraryText.slice(form.start, form.end)
    if (form.name === "property" && /^\(property\s+"Reference"/.test(body)) {
      if (!body.includes('"REF**"')) {
        throw new Error(
          `${where}: the Reference property's value is not "REF**", so this function cannot tell ` +
            `which atom to replace with "${opts.reference}". A library footprint's reference is ` +
            "REF** by KiCad's own convention; one that is not has been edited by hand.",
        )
      }
      body = body.replace('"REF**"', `"${opts.reference}"`)
      if (opts.referenceOffsetY !== undefined) {
        const at = /\(at\s+(-?[\d.]+)\s+-?[\d.]+(\s+-?[\d.]+)?\)/
        // MATCHED, not compared against the result. An earlier version of this
        // guard tested whether the replacement changed the text, which fires
        // falsely for a hole whose inward offset already equals the library's -
        // two of the four, every run.
        if (!at.test(body)) {
          throw new Error(
            `${where}: the Reference property has no (at x y [angle]) form to move, so ` +
              `referenceOffsetY ${String(opts.referenceOffsetY)} would have been silently ignored - ` +
              "and a label left where it was is exactly the silkscreen clipped by the board edge " +
              "that this option exists to prevent.",
          )
        }
        body = body.replace(
          at,
          (_whole, x: string, angle: string | undefined) =>
            `(at ${x} ${Number(opts.referenceOffsetY?.toFixed(4))}${angle ?? ""})`,
        )
      }
      sawReference = true
    }
    if (form.name === "attr") {
      sawAttr = true
      if (opts.boardOnly && !body.includes("board_only")) body = body.replace("(attr ", "(attr board_only ")
    }
    lines.push(indented(body))
  }
  if (!sawReference) {
    throw new Error(`${where}: no (property "Reference" ...) form to rename to "${opts.reference}".`)
  }
  // A footprint with no (attr ...) at all is through-hole-by-default and is
  // included in position files and the BOM. The ONLY case this function can do
  // anything about is `boardOnly`, which needs a form to add the flag to; for
  // everything else there is nothing to say that the library file does not
  // already say, so there is no branch for it.
  //
  // THE CONDITION HERE WAS `!sawAttr && (opts.boardOnly || opts.library !== "")`
  // WITH THE SAME `boardOnly` TEST NESTED INSIDE IT. The second disjunct made
  // the outer branch reachable with `boardOnly` false, where the body did
  // nothing at all - a condition that reads as a guard and is not one, and it
  // contradicted its own comment. Flattened to the one case that acts.
  if (!sawAttr && opts.boardOnly) {
    throw new Error(
      `${where}: boardOnly was asked for but the file has no (attr ...) form to add it to. ` +
        "Add one to the library footprint rather than having this function invent attributes.",
    )
  }
  lines.push("\t)")
  return lines.join("\n")
}
