/**
 * Tayda panel parts that mount through the 125B's walls, recorded as datums only.
 *
 * No solid exists for any of them: taydaelectronics.com refuses automated requests
 * (HTTP 403) and no manufacturer document was found, so `model` is null and `missing`
 * names what is not known. A datum is recorded only when a file in THIS repository
 * states it, and its cite names that file and quotes the line. A fit check reads a
 * datum through `panelDatum`, which returns a reason instead of a number when the
 * datum is absent, so the check reports "not run" and never passes on a guess.
 */

export interface PanelDatum {
  readonly name: string
  readonly mm: number
  /** The repository file that states it, with the quoted line. */
  readonly cite: string
}

export interface PanelPart {
  readonly name: string
  readonly tayda: string
  readonly datums: readonly PanelDatum[]
  readonly model: null
  /** The datums no public document gives, and why. */
  readonly missing: string
}

const WHY = "taydaelectronics.com returned HTTP 403 to automated fetches and no manufacturer document for the part was found"
const CSV = "docs/soundsketch/bom/hand-built-parts.csv"
const README = "docs/soundsketch/drill/README.md"

export const PANEL_PARTS: readonly PanelPart[] = [
  {
    name: "led-bezel-5mm",
    tayda: "A-660",
    model: null,
    datums: [
      { name: "hole_needed", mm: 7.7, cite: `${CSV}, A-660 line: "7.7mm mounting hole"; ${README}, parts table: "Tayda A-660 5 mm bezel, needs 7.7 mm"` },
    ],
    missing: `bezel outer diameter, body length, thread length, nut and washer thickness, rubber base thickness: ${WHY}`,
  },
  {
    name: "led-bezel-3mm",
    tayda: "A-661",
    model: null,
    datums: [],
    missing: `every dimension, including the mounting hole (no repository file states one for A-661): ${WHY}`,
  },
  {
    name: "dc-jack-2.1mm-a2237",
    tayda: "A-2237",
    model: null,
    datums: [
      { name: "cutout_needed", mm: 12, cite: `${CSV}, A-2237 line: "12mm panel cutout"; ${README}, parts table: "Tayda A-2237, needs a 12 mm cutout"` },
    ],
    missing: `thread diameter, body length, bushing length, nut thickness, lug envelope: ${WHY}`,
  },
  {
    name: "dc-jack-2.1mm-a6729",
    tayda: "A-6729",
    model: null,
    datums: [],
    missing: `every dimension (no repository file states one for A-6729): ${WHY}`,
  },
  {
    name: "footswitch-a7904",
    tayda: "A-7904",
    model: null,
    datums: [
      { name: "thread_dia", mm: 12, cite: `${README}, parts table: "Tayda A-7904, 12 mm thread"` },
    ],
    missing: `bushing length, nut thickness, body size, lug envelope, shaft height: ${WHY}`,
  },
]

/** The datum's value, or `{ notRun }` giving the reason it is absent; a check given `notRun` reports "not run", never a pass. */
export function panelDatum(part: PanelPart, name: string): number | { notRun: string } {
  const d = part.datums.find((x) => x.name === name)
  if (d === undefined) {
    return { notRun: `${part.tayda} (${part.name}) has no datum "${name}"; missing: ${part.missing}` }
  }
  return d.mm
}
