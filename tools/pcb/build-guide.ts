/**
 * THE pt2399-core BUILD GUIDE, rendered from the fabricated board and the
 * circuit model rather than written down.
 *
 * **EVERY FIGURE IN THE OUTPUT IS A MEASUREMENT TAKEN ON THE RUN THAT PRINTS
 * IT.** Designators, values, which pad is positive, which way the header's
 * pin 1 faces, what is on each net, how close copper comes to a mounting
 * screw: all of it is read from `circuits/pt2399-core/pt2399-core.kicad_pcb`
 * and from `circuits/pt2399-core/pt2399-core.ts`. `CLAUDE.md` is explicit
 * about why a guide is generated and not typed - *"a figure written down is a
 * transcription with a date on it"* - and this board has already been
 * re-laid-out once by hand since the model was transcribed.
 *
 * **IT STATES NO VOLTAGE IT CANNOT DERIVE.** `tools/guide/power-up.ts` is the
 * convention for a board that CAN state expected node voltages: the circuit
 * module exports `powerUpChecks()` and the figures come from an operating-point
 * simulation. This circuit exports none and cannot - there is no PT2399 SPICE
 * model in `lib/sim/models/`, which `circuits/pt2399-core/pt2399-core.ts`
 * records at length as the reason its parts list is bounded by the rail rather
 * than simulated. So the pre-power section here is CONTINUITY ONLY: what the
 * netlist says must be joined and what it says must not be, both of which an
 * ohmmeter settles. A guide that printed "pin 2 should read about 2.5 V" would
 * be quoting a datasheet nobody transcribed.
 *
 * **IT GIVES NO VERDICT ON THE BOARD.** Where a measurement is open - the
 * copper now under the mounting washers, which the owner has not ruled on - the
 * guide prints the figure and the choice it implies, and nothing else. See
 * `./washer-clearance.ts`.
 *
 * The renderer is pure: it takes text in and returns text, so the test can
 * compare the committed document against a regeneration without touching
 * KiCad or the filesystem.
 *
 * WHERE THE REST OF IT LIVES. `./build-guide-read.ts` turns the board into
 * parts, pads and the marks a builder can see; `./build-guide-parts.ts` says
 * what each footprint family is and the order the bands are fitted in;
 * `./build-guide-format.ts` holds the measurements and the wording they turn
 * into. This file is the document's shape and nothing else - one function per
 * section, assembled by `renderBuildGuide`.
 */
import { bands, byDesignator, familyOf, footprintName } from "./build-guide-parts.ts"
import {
  bearing, busiestNet, centroid, joinedByResistors, leadSpanMm, mm, netLabel, roleOf, table, touchingPairs,
} from "./build-guide-format.ts"
import { netMembers, readGuideBoard } from "./build-guide-read.ts"
import type { GuideBoard, GuidePart } from "./build-guide-read.ts"
import { BuildGuideRefusal } from "./build-guide-read.ts"
import { mountingHoleRule } from "./mounting-hardware.ts"
import { washerClearances } from "./washer-clearance.ts"
import type { Pt } from "./pour-geometry.ts"

export interface GuideInputs {
  readonly boardText: string
  readonly boardPath: string
  /** `placement-rules.json`, parsed. The mounting-hole rule comes from it. */
  readonly rules: unknown
  readonly rulesPath: string
  /** Semantic id -> designator, from the circuit module. Reversed for the role column. */
  readonly designators: Readonly<Record<string, string>>
  /** Port name -> net name, from the circuit module. */
  readonly ports: Readonly<Record<string, string>>
  /** The port carrying the supply rail, and its voltage. */
  readonly rail: Readonly<{ port: string; volts: number }>
}

function partsSection(board: GuideBoard, where: string, designators: Readonly<Record<string, string>>): string {
  const groups = new Map<string, GuidePart[]>()
  for (const part of board.parts) {
    if (!familyOf(part, where).soldered) continue
    // JSON rather than a separator character: a value or a footprint name is
    // free to contain whatever a KiCad field contains, and CLAUDE.md is blunt
    // about what writing a control character into a source file costs.
    const key = JSON.stringify([part.value, footprintName(part.library)])
    groups.set(key, [...(groups.get(key) ?? []), part])
  }
  const rows = [...groups.entries()]
    .map(([key, parts]) => {
      const [value, footprint] = JSON.parse(key) as [string, string]
      const sorted = [...parts].sort(byDesignator)
      const span = leadSpanMm(sorted[0])
      return {
        band: familyOf(sorted[0], where).band,
        first: sorted[0],
        cells: [
          value,
          String(sorted.length),
          sorted.map((p) => p.ref).join(", "),
          span === null ? "-" : `${mm(span)} mm`,
          footprint,
        ],
      }
    })
    // Within a band, in designator order rather than by value: "100K, 10K, 15K,
    // 2.7K" is what sorting value strings produces, and it is an order nobody
    // reads a board in.
    .sort((a, b) => a.band - b.band || byDesignator(a.first, b.first))
  const tally = bands(board.parts, where)
    .filter((b) => b.family.soldered)
    .map((b) => `${b.parts.length} ${b.family.tally}`)
    .join(", ")
  const roles = board.parts
    .filter((p) => familyOf(p, where).soldered)
    .sort(byDesignator)
    .map((p) => [p.ref, p.value, roleOf(p.ref, designators)])
    .filter((r) => r[2] !== "")
  return [
    `${tally}. The PT2399 sits in a DIP-16 socket (\`boards/pt2399-core/bom.json\` carries the socket as an ` +
      "extra), so what gets soldered at U1 is the socket.",
    "",
    "**Hole spacing is measured off the board**, so it is what the holes actually are, not what a",
    "catalogue page says a part usually is. Bend axial leads to the spacing in the table.",
    "",
    table(["Value", "Qty", "Designators", "Hole spacing", "Footprint"], rows.map((r) => r.cells)),
    "",
    "`boards/pt2399-core/BOM.md` is the sourcing list for the same circuit, with the parts that have",
    "been chosen and priced and the ones that have not. Regenerate it with `make bom`.",
    "",
    "### What each one does",
    "",
    "From the circuit model's own names for them (`DESIGNATORS` in `circuits/pt2399-core/pt2399-core.ts`).",
    "",
    table(["Ref", "Value", "Role"], roles),
  ].join("\n")
}

function orderSection(board: GuideBoard, where: string): string {
  const lines: string[] = [
    "Lowest body first. A tall part fitted early props the board up off the bench and you end up",
    "working around it for the rest of the build.",
    "",
  ]
  let step = 1
  for (const band of bands(board.parts, where)) {
    if (!band.family.soldered) continue
    lines.push(`**${step}. ${band.name}** - ${band.family.mounting}.`)
    lines.push("")
    lines.push(`${band.parts.map((p) => `\`${p.ref}\``).join(", ")}`)
    lines.push("")
    step += 1
  }
  lines.push(
    `**${step}. The PT2399 goes into its socket last**, after everything is soldered and after the` +
      " continuity checks below. Its notch goes the same end as the socket's notch.",
  )
  return lines.join("\n")
}

function orientationSection(board: GuideBoard, where: string): string {
  const rows: string[][] = []
  for (const part of [...board.parts].sort(byDesignator)) {
    const family = familyOf(part, where)
    if (!family.keyed) continue
    const key = part.plusPad ?? part.keyedPad
    if (key === null) {
      throw new BuildGuideRefusal(
        `${where}: ${part.ref} is a ${family.what}, which can be fitted the wrong way round, but the board ` +
          "carries neither a silkscreen \"+\" nor a pad drawn differently from its neighbours. The guide will " +
          "not name an end it cannot read.",
      )
    }
    const pad = part.pads.find((p) => p.number === key)
    if (pad === undefined) throw new BuildGuideRefusal(`${where}: ${part.ref} has no pad ${key}.`)
    const marks: string[] = []
    if (part.plusPad !== null) marks.push("`+` on the silkscreen")
    if (part.keyedPad !== null) marks.push("square pad")
    rows.push([
      part.ref,
      part.value,
      part.plusPad !== null ? `pin ${key} (+)` : `pin ${key}`,
      marks.join(", "),
      bearing(centroid(part), pad.centre),
      netLabel(pad.net),
    ])
  }
  return [
    "These are the parts that can go in backwards. Everything else on the board is symmetrical and",
    "either way round is the same.",
    "",
    "Directions are in the frame of the plot: **component side up, board portrait, silkscreen text",
    "upright**. In that view the four mounting holes are at the corners and J1 runs down the left side.",
    "",
    table(["Ref", "Value", "Which pin", "How it is marked", "Which end of the part", "Net"], rows),
  ].join("\n")
}

function connectorSection(board: GuideBoard, where: string, ports: Readonly<Record<string, string>>): string {
  const headers = board.parts.filter((p) => familyOf(p, where).what === "pin header")
  if (headers.length !== 1) {
    throw new BuildGuideRefusal(
      `${where}: the board carries ${headers.length} pin headers. This section names the one connector that ` +
        "takes the board's five off-board nets; with none or several, say which by hand.",
    )
  }
  const header = headers[0]
  const portOf = (net: string): string =>
    Object.entries(ports).find(([, n]) => n === net)?.[0] ?? "not a declared port"
  const rows = [...header.pads]
    .sort((a, b) => Number(a.number) - Number(b.number))
    .map((pad) => [
      pad.number,
      netLabel(pad.net),
      portOf(pad.net ?? ""),
      netMembers(board, pad.net ?? "")
        .filter((m) => m !== `${header.ref}.${pad.number}`)
        .join(", "),
    ])
  const one = header.pads.find((p) => p.number === header.keyedPad)
  const where1 = one === undefined ? "" : bearing(centroid(header), one.centre)
  return [
    `\`${header.ref}\` is the only connection between this board and anything else. ` +
      `Pin 1 is the square pad, at the ${where1} of the header.`,
    "",
    table(["Pin", "Net", "Circuit port", "Everything else on that net"], rows),
  ].join("\n")
}

function icSection(board: GuideBoard, where: string): string {
  const ics = board.parts.filter((p) => familyOf(p, where).what === "dual-in-line IC")
  if (ics.length !== 1) {
    throw new BuildGuideRefusal(`${where}: the board carries ${ics.length} DIP parts; this section expects one.`)
  }
  const ic = ics[0]
  const rows = [...ic.pads]
    .sort((a, b) => Number(a.number) - Number(b.number))
    .map((pad) => [pad.number, netLabel(pad.net)])
  const one = ic.pads.find((p) => p.number === ic.keyedPad)
  return [
    `\`${ic.ref}\` (${ic.value}). Pin 1 is the square pad, at the ${one === undefined ? "" : bearing(centroid(ic), one.centre)}` +
      " of the footprint. Fit the socket with its notch at that end, and the chip with its notch the same way.",
    "",
    "What each pin is wired to, straight off the board:",
    "",
    table(["Pin", "Net"], rows),
  ].join("\n")
}

function prePowerSection(board: GuideBoard, where: string, inputs: GuideInputs): string {
  const supply = inputs.ports[inputs.rail.port]
  if (supply === undefined) {
    throw new BuildGuideRefusal(
      `${where}: the circuit declares no port "${inputs.rail.port}", which is the port its parts-list rail is ` +
        "declared on. The supply net is not guessed.",
    )
  }
  const ground = busiestNet(board)
  if (!Object.values(inputs.ports).includes(ground)) {
    throw new BuildGuideRefusal(
      `${where}: the net on the most pads is "${ground}", which is not one of the circuit's declared ports. On a ` +
        "board with a ground pour that net is ground; here it is not, so it is not reported as ground.",
    )
  }
  const headers = board.parts.filter((p) => familyOf(p, where).what === "pin header")
  if (headers.length !== 1) {
    throw new BuildGuideRefusal(`${where}: these checks are written from one header; the board carries ${headers.length}.`)
  }
  const header = headers[0]
  const headerPin = (net: string): string => {
    const pad = header.pads.find((p) => p.net === net)
    if (pad === undefined) throw new BuildGuideRefusal(`${where}: ${header.ref} has no pad on "${net}".`)
    return pad.number
  }
  /** Everything on a net EXCEPT the header pad being probed from - probing a pad against itself is not a check. */
  const reachedFrom = (net: string): readonly string[] =>
    netMembers(board, net).filter((m) => m !== `${header.ref}.${headerPin(net)}`)
  const shorted = joinedByResistors(board, supply, ground, where)
  return [
    `All of these are with the PT2399 **out of its socket** and nothing connected to ${header.ref}.`,
    "",
    `1. **\`${supply}\` to \`${ground}\`** - across ${header.ref} pins ` +
      `${headerPin(supply)} and ${headerPin(ground)}. ` +
      (shorted
        ? "A resistor path joins these two nets, so a low reading is expected here."
        : "No resistor on this board joins these two nets, so this should settle high - the electrolytics will " +
          "charge while you measure, so watch the reading climb rather than reading it the instant you touch down. " +
          "A dead short is a solder bridge."),
    `2. **Rail reaches the chip** - continuity from ${header.ref} pin ${headerPin(supply)} to the ` +
      `${reachedFrom(supply).length} other pads on \`${supply}\`: ${reachedFrom(supply).join(", ")}.`,
    `3. **Ground reaches the chip** - continuity from ${header.ref} pin ${headerPin(ground)} to the ` +
      `${reachedFrom(ground).length} other pads on \`${ground}\`: ${reachedFrom(ground).join(", ")}.`,
    "",
    `Then fit the PT2399, apply ${inputs.rail.volts} V to J1, and check the current before you listen to anything.`,
    "",
    "**There is no expected-voltage table in this guide, and that is deliberate.** The repository has a mechanism",
    "for one (`tools/guide/power-up.ts`), and it takes its figures from a DC operating-point simulation. There is",
    "no PT2399 model to simulate, which `circuits/pt2399-core/pt2399-core.ts` records in full. Printing node",
    "voltages here would mean quoting a datasheet nothing in this repository has transcribed.",
  ].join("\n")
}

function hardwareSection(board: GuideBoard, inputs: GuideInputs): string {
  const rule = mountingHoleRule(inputs.rules, inputs.rulesPath)
  const measured = washerClearances(inputs.boardText, inputs.boardPath, board.outline, rule)
  const boardCentre: Pt = [(board.outline.x0 + board.outline.x1) / 2, (board.outline.y0 + board.outline.y1) / 2]
  // The measurement names its corners nw/ne/se/sw, which is a compass over a
  // y-UP map. This guide's frame is the plot's, y DOWN, so "nw" would print
  // beside a hole a reader sees at the bottom. The corner is re-derived from
  // the hole's own measured centre instead of the two being reconciled by hand.
  // The measurement derives its hole centres from the approved rule, never from
  // the board - see washer-clearance.ts on why grading an artifact against
  // itself is no measurement. The DESIGNATOR, though, is what is silkscreened
  // beside the hole, so each measured centre is matched back to the footprint
  // standing on it. A centre with no footprint within a pad's width is refused:
  // a guide naming a hole that is not there is worse than one naming none.
  const holeParts = board.parts.filter((p) => !familyOf(p, inputs.boardPath).soldered)
  const designatorAt = (centre: Pt): string => {
    const near = holeParts.filter((p) => Math.hypot(p.origin[0] - centre[0], p.origin[1] - centre[1]) < 1)
    if (near.length !== 1) {
      throw new BuildGuideRefusal(
        `${inputs.boardPath}: the hole the rule puts at (${mm(centre[0])}, ${mm(centre[1])}) has ${near.length} ` +
          "mounting-hole footprints within 1 mm of it. The guide names holes by the designator printed beside " +
          "them and will not name one it cannot identify.",
      )
    }
    return near[0].ref
  }
  const rows = measured.map((m) => [
    designatorAt(m.centre),
    bearing(boardCentre, m.centre),
    `${mm(m.gapMm)} mm`,
    m.nearest,
    `${m.marginMm < 0 ? "inside" : "clear of"} the washer by ${mm(Math.abs(m.marginMm))} mm`,
  ])
  const under = measured.filter((m) => m.marginMm < 0)
  // What is actually exposed at a hole, measured rather than asserted: the mask
  // opening is the pad's drawn size grown by the board's pad-to-mask clearance,
  // and the copper that matters is whatever lies outside it. On this board the
  // mounting-hole pad is non-plated, so the opening is bare laminate and the
  // pour beyond it is under mask - but that is a reading of these two figures,
  // not a sentence about electrolytic-free hardware in general.
  const holePad = holeParts[0]?.pads[0]
  if (holePad === undefined) {
    throw new BuildGuideRefusal(`${inputs.boardPath}: the mounting holes carry no pad, so no mask opening is read.`)
  }
  const masked = holePad.layers.some((l) => l.endsWith(".Mask"))
  const apertureMm = Math.min(...holePad.sizeMm) + 2 * board.padToMaskClearanceMm
  const maskSentence = masked
    ? `The solder-mask opening at each hole is ${mm(apertureMm)} mm against a ${mm(holePad.drillMm ?? 0)} mm ` +
      `drill (pad ${mm(Math.min(...holePad.sizeMm))} mm, pad-to-mask clearance ` +
      `${mm(board.padToMaskClearanceMm)} mm), so ${apertureMm <= (holePad.drillMm ?? 0) + 1e-6 ? "nothing but the hole is uncovered" : "a ring of board is uncovered around the hole"}.`
    : "The mounting-hole pad is on no mask layer, so the mask is unbroken across it."
  return [
    `Four M3 holes, ${mm(rule.holeDiameterMm)} mm drill, one near each corner. The hardware the board was laid out for`,
    `is an M3 screw with a ${mm(rule.envelopeDiameterMm)} mm flat washer, which covers a ` +
      `${mm(rule.envelopeDiameterMm / 2)} mm radius around each hole.`,
    "",
    "**How close copper comes to each hole, measured on this board** (`tools/pcb/washer-clearance.ts`):",
    "",
    table(["Hole", "Corner", "Nearest copper", "What it is", "Against the washer"], rows),
    "",
    under.length === 0
      ? "Nothing sits under the washers."
      : `Copper sits under the washer at ${under.length} of the ${measured.length} holes. ${maskSentence} The ` +
        "copper under the washer is therefore under mask rather than bare: a washer bears on solder mask over the " +
        "ground plane. Whether that is wanted depends on the enclosure - it is a chassis-to-ground bond waiting " +
        "to happen if the mask ever wears through, which is what you want if the enclosure is meant to be bonded " +
        "to ground and not what you want if it is meant to be isolated. A nylon or shoulder washer at these " +
        "holes settles it either way. " +
        "The keepouts that previously held copper clear of this area were removed when the board was hand-laid; " +
        "`tests/pcb/settled-mounting-holes.test.ts` re-measures the figures above on every run.",
  ].join("\n")
}

function solderingSection(board: GuideBoard, where: string, boardText: string): string {
  const ground = busiestNet(board)
  const groundPads = board.parts.flatMap((p) => p.pads.filter((pad) => pad.net === ground)).length
  const touching = touchingPairs(boardText, where)
  return [
    `**Ground pads need more heat than the rest.** The back of the board is a ${ground} pour, and the board is set`,
    `to connect pads to it solidly rather than through thermal spokes, so each of the ${groundPads} ${ground} pads`,
    "is joined to the whole plane. They sink heat accordingly: give them a longer dwell and expect the solder to",
    "take a moment to flow. A ground joint that looks dull next to its neighbours is usually just cold.",
    "",
    touching.length === 0
      ? "**No two part outlines overlap**, so nothing has to be fitted in a particular order just to fit."
      : "**These part outlines overlap**, so check the bodies clear each other as you fit them, and fit the lower " +
        `one first: ${touching.join("; ")}.`,
    "",
    "That is measured off the footprints' courtyards and nothing more. The 2 mm part-to-part spacing rule this",
    "project applies to agent-placed boards was withdrawn for this board by its owner (`docs/known-gaps.md` G315),",
    "so what is above is a measurement and not a pass.",
    "",
    "The schematic for this circuit is `circuits/pt2399-core/pt2399-core.kicad_sch`.",
  ].join("\n")
}

export function renderBuildGuide(inputs: GuideInputs): string {
  const where = inputs.boardPath
  const board = readGuideBoard(inputs.boardText, where)
  const width = board.outline.x1 - board.outline.x0
  const height = board.outline.y1 - board.outline.y0
  return [
    "# pt2399-core - build guide",
    "",
    "**This file is generated. Do not edit it.** Every designator, value, hole spacing, net and clearance below",
    "is read off `circuits/pt2399-core/pt2399-core.kicad_pcb` - the board that was sent to the fabricator - and",
    "off `circuits/pt2399-core/pt2399-core.ts`, the circuit model, on the run that wrote it. Regenerate with:",
    "",
    "```",
    "make build-guide-pt2399-core",
    "```",
    "",
    "That target also writes a 1:1 printable assembly plot to `build/pcb/pt2399-core/assembly-top.pdf`, straight from",
    "the same board with the pinned `kicad-cli`. Print it and keep it beside you; the designators below are the",
    "ones silkscreened on the board itself.",
    "",
    `The board is ${mm(width)} x ${mm(height)} mm, two layers, all through-hole.`,
    "",
    "## 1. What you are fitting",
    "",
    partsSection(board, where, inputs.designators),
    "",
    "## 2. Order of work",
    "",
    orderSection(board, where),
    "",
    "## 3. Which way round",
    "",
    orientationSection(board, where),
    "",
    "## 4. The IC",
    "",
    icSection(board, where),
    "",
    "## 5. J1 - everything that leaves the board",
    "",
    connectorSection(board, where, inputs.ports),
    "",
    "## 6. Before you power it up",
    "",
    prePowerSection(board, where, inputs),
    "",
    "## 7. Mounting hardware",
    "",
    hardwareSection(board, inputs),
    "",
    "## 8. Soldering this board in particular",
    "",
    solderingSection(board, where, inputs.boardText),
    "",
  ].join("\n")
}
