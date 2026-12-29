/**
 * WHAT EACH PART IS, AND THE ORDER THEY GO IN.
 *
 * A part's family comes from the footprint the board carries for it, and
 * **there is no "other" bucket**: a footprint family nobody has written down
 * here is refused by name. The failure that prevents is a part quietly
 * dropping out of the order of work, which on a populated board looks like a
 * missing component rather than like a missing rule.
 *
 * THE ORDER IS LOWEST BODY FIRST, which is the only reason the bands exist. A
 * part already fitted holds the board off the bench while you solder the next
 * one, so anything tall fitted early has to be worked around for the rest of
 * the build. That is a property of soldering through-hole parts and not a
 * judgement about this board.
 *
 * `tools/guide/checklist.ts` does the same job for the stripboard builds and
 * groups by the CIRCUIT's kinds, because a stripboard has no footprints. This
 * board does, and a footprint says what a part physically is - a 10.16 mm
 * axial resistor lying flat, a 6.3 mm radial can standing up - which is the
 * thing the order depends on. The two are deliberately not shared.
 */
import type { GuidePart } from "./build-guide-read.ts"
import { BuildGuideRefusal } from "./build-guide-read.ts"

export interface PartFamily {
  /** The band this part is fitted in. Lower sorts first. */
  readonly band: number
  /** The band's heading in the guide. */
  readonly bandName: string
  /** The band's name in a running sentence, already plural: "resistors", "IC socket". */
  readonly tally: string
  /** What the part physically is, in the words a build guide uses. */
  readonly what: string
  /**
   * How the band's parts sit on the board, phrased for the band's heading and
   * so written in the plural - the order of work names a group, never one part.
   */
  readonly mounting: string
  /** True when fitting it the wrong way round is possible and matters. */
  readonly keyed: boolean
  /** False for hardware that is not soldered at all. */
  readonly soldered: boolean
}

interface Rule {
  readonly prefix: string
  readonly suffix?: string
  readonly family: Omit<PartFamily, "what"> & { readonly what: string }
}

/**
 * The families this board is made of, each keyed on the footprint name the
 * board carries. The names are matched against the part after `Library:`.
 */
const RULES: readonly Rule[] = [
  {
    prefix: "R_Axial_",
    suffix: "_Horizontal",
    family: {
      band: 1,
      bandName: "Resistors",
      tally: "resistors",
      what: "axial resistor",
      mounting: "they lie flat on the board, leads bent down at each end",
      keyed: false,
      soldered: true,
    },
  },
  {
    prefix: "DIP-",
    family: {
      band: 2,
      bandName: "IC socket",
      tally: "IC socket",
      what: "dual-in-line IC",
      mounting: "the socket is what gets soldered; the IC goes into it once the board is finished",
      keyed: true,
      soldered: true,
    },
  },
  {
    prefix: "C_Disc_",
    family: {
      band: 3,
      bandName: "Ceramic capacitors",
      tally: "ceramic capacitors",
      what: "ceramic disc capacitor",
      mounting: "they stand upright, either way round",
      keyed: false,
      soldered: true,
    },
  },
  {
    prefix: "PinHeader_",
    family: {
      band: 4,
      bandName: "Header",
      tally: "pin header",
      what: "pin header",
      mounting: "plastic body flat against the board, pins through",
      keyed: true,
      soldered: true,
    },
  },
  {
    prefix: "CP_Radial_",
    family: {
      band: 5,
      bandName: "Electrolytic capacitors",
      tally: "electrolytic capacitors",
      what: "radial electrolytic capacitor",
      mounting: "they stand upright, and they are POLARISED - every row below says which way",
      keyed: true,
      soldered: true,
    },
  },
  {
    prefix: "MountingHole",
    family: {
      band: 6,
      bandName: "Mounting hardware",
      tally: "mounting holes",
      what: "M3 mounting hole",
      mounting: "not soldered - holes for screws",
      keyed: false,
      soldered: false,
    },
  },
]

/** The footprint name without its library nickname. */
export function footprintName(library: string): string {
  const colon = library.indexOf(":")
  return colon < 0 ? library : library.slice(colon + 1)
}

export function familyOf(part: GuidePart, where: string): PartFamily {
  const name = footprintName(part.library)
  for (const rule of RULES) {
    if (!name.startsWith(rule.prefix)) continue
    if (rule.suffix !== undefined && !name.endsWith(rule.suffix)) continue
    return rule.family
  }
  throw new BuildGuideRefusal(
    `${where}: ${part.ref} has footprint "${part.library}", which matches no family in ` +
      "tools/pcb/build-guide-parts.ts. A guide that fell back to a generic row would print a part with no " +
      `mounting and no place in the order of work. Add a rule for "${name}" rather than loosening the match.`,
  )
}

/** The bands in the order they are fitted, each with the parts that belong to it. */
export function bands(
  parts: readonly GuidePart[],
  where: string,
): readonly { readonly name: string; readonly family: PartFamily; readonly parts: readonly GuidePart[] }[] {
  const byBand = new Map<number, { family: PartFamily; parts: GuidePart[] }>()
  for (const part of parts) {
    const family = familyOf(part, where)
    const entry = byBand.get(family.band) ?? { family, parts: [] }
    entry.parts.push(part)
    byBand.set(family.band, entry)
  }
  return [...byBand.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, entry]) => ({
      name: entry.family.bandName,
      family: entry.family,
      parts: [...entry.parts].sort(byDesignator),
    }))
}

/** `C2` before `C10`: the letter, then the number as a number. */
export function byDesignator(a: GuidePart, b: GuidePart): number {
  const split = (ref: string): [string, number] => {
    const m = /^([A-Za-z]+)(\d+)$/.exec(ref)
    return m === null ? [ref, 0] : [m[1], Number(m[2])]
  }
  const [la, na] = split(a.ref)
  const [lb, nb] = split(b.ref)
  return la === lb ? na - nb : la.localeCompare(lb)
}
