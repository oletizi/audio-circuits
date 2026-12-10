/**
 * THE pt2399-core BUILD GUIDE, built from the fabricated board and the circuit
 * model rather than written down.
 *
 * **EVERY FIGURE IN THE OUTPUT IS A MEASUREMENT TAKEN ON THE RUN THAT PRINTS
 * IT.** Designators, values, hole spacings, which pad is positive, which way
 * the header's pin 1 faces, what is on each net, how close copper comes to a
 * mounting screw: all of it is read from
 * `circuits/pt2399-core/pt2399-core.kicad_pcb` and from
 * `circuits/pt2399-core/pt2399-core.ts`. `CLAUDE.md` is explicit about why a
 * guide is generated and not typed - *"a figure written down is a
 * transcription with a date on it"* - and this board has already been
 * re-laid-out once by hand since the model was transcribed.
 *
 * **THIS BUILDS A DOCUMENT, NOT A PAGE.** It returns `./build-guide-doc.ts`'s
 * blocks; `./build-guide-markdown.ts` and `./build-guide-html.ts` render them.
 * The first version of this file wrote markdown directly and grew a printable
 * sheet beside it, which is two generators over one board - the failure
 * `tools/guide/wire-links.ts` already records here, where two generated
 * documents disagreed about one part and each was internally consistent.
 *
 * **THE FITTING ORDER IS THE DOCUMENT'S SPINE AND IT CARRIES VALUES.** An
 * earlier draft listed bare designators per band and put values in a table
 * three sections away, so fitting R1 meant looking up what R1 is. Every row of
 * the checklist now carries the designator, the value and - for a part that can
 * go in backwards - which way, because that is the row the reader is on when
 * they need it.
 *
 * **IT STATES NO VOLTAGE IT CANNOT DERIVE.** `tools/guide/power-up.ts` is the
 * convention for a board that CAN state expected node voltages: the circuit
 * module exports `powerUpChecks()` and the figures come from an operating-point
 * simulation. This circuit exports none and cannot - there is no PT2399 SPICE
 * model in `lib/sim/models/`, which `circuits/pt2399-core/pt2399-core.ts`
 * records at length as the reason its parts list is bounded by the rail rather
 * than simulated. So the pre-power section is CONTINUITY ONLY, which an
 * ohmmeter settles. A guide printing "pin 2 should read about 2.5 V" would be
 * quoting a datasheet nobody transcribed.
 *
 * **IT GIVES NO VERDICT ON THE BOARD.** Where a measurement is open - the
 * copper now under the mounting washers, which the owner has not ruled on - the
 * guide prints the figure and the choice it implies, and nothing else.
 *
 * WHERE THE REST OF IT LIVES. `./build-guide-read.ts` turns the board into
 * parts, pads and the marks a builder can see; `./build-guide-parts.ts` says
 * what each footprint family is and the order the bands are fitted in;
 * `./build-guide-format.ts` holds the measurements and the wording they turn
 * into.
 */
import { bands, byDesignator, familyOf, footprintName } from "./build-guide-parts.ts"
import {
  bearing, busiestNet, centroid, joinedByResistors, leadSpanMm, mm, netLabel, roleOf, touchingPairs,
} from "./build-guide-format.ts"
import { facts, notice, para, plot, step, ticks } from "./build-guide-doc.ts"
import type { GuideBlock, GuideDocument, GuideSection } from "./build-guide-doc.ts"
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

const FRAME =
  "Directions are in the frame of the drawing: component side up, board portrait, silkscreen text upright. " +
  "In that view the four mounting holes are at the corners and J1 runs down the left-hand side."

/** The one part of a kind the sections below each speak about, or a refusal naming the count. */
function theOne(board: GuideBoard, where: string, what: string, why: string): GuidePart {
  const found = board.parts.filter((p) => familyOf(p, where).what === what)
  if (found.length !== 1) {
    throw new BuildGuideRefusal(`${where}: the board carries ${found.length} parts of kind "${what}". ${why}`)
  }
  return found[0]
}

/**
 * Which way a part goes in, for its own row in the checklist - or an empty cell
 * when it cannot go in wrong.
 *
 * A part that CAN go in wrong and carries no readable mark is refused rather
 * than left blank: a blank cell in this column reads as "either way round".
 */
function orientationOf(part: GuidePart, where: string): string {
  const family = familyOf(part, where)
  if (!family.keyed) return ""
  const key = part.plusPad ?? part.keyedPad
  if (key === null) {
    throw new BuildGuideRefusal(
      `${where}: ${part.ref} is a ${family.what}, which can be fitted the wrong way round, but the board carries ` +
        'neither a silkscreen "+" nor a pad drawn differently from its neighbours. The guide will not leave its ' +
        "orientation cell blank, because a blank cell in that column reads as \"either way round\".",
    )
  }
  const pad = part.pads.find((p) => p.number === key)
  if (pad === undefined) throw new BuildGuideRefusal(`${where}: ${part.ref} has no pad ${key}.`)
  const end = bearing(centroid(part), pad.centre)
  return part.plusPad === null ? `pin ${key} (square pad) to the ${end}` : `+ (square pad, marked) to the ${end}`
}

function gatherSection(board: GuideBoard, where: string, designators: Readonly<Record<string, string>>): GuideSection {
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
  return {
    title: "Parts to have in front of you",
    blocks: [
      para(
        `${tally}. The PT2399 goes in a DIP-16 socket, so what is soldered at U1 is the socket and the chip goes ` +
          "in at the end.",
      ),
      ticks(
        ["Value", "Qty", "Designators", "Hole spacing", "Footprint"],
        rows.map((r) => r.cells),
        "Hole spacing is measured off the board, not read off a catalogue page. Bend axial leads to it.",
      ),
      para(
        "`boards/pt2399-core/BOM.md` is the sourcing list for the same circuit - which parts have been chosen and " +
          "priced, and which have not. Regenerate it with `make bom`.",
      ),
    ],
  }
}

function fitSection(board: GuideBoard, where: string, designators: Readonly<Record<string, string>>): GuideSection {
  const blocks: GuideBlock[] = [
    para(
      "Lowest body first: a tall part fitted early holds the board off the bench and you work around it for the " +
        "rest of the build. Tick each part as it goes in. Directions are in the drawing's frame, as above.",
    ),
  ]
  let n = 1
  for (const band of bands(board.parts, where)) {
    if (!band.family.soldered) continue
    blocks.push(step(`${n}. ${band.name}`, `${band.family.mounting}.`))
    blocks.push(
      ticks(
        ["Ref", "Value", "What it is", "Which way round"],
        band.parts.map((p) => [p.ref, p.value, roleOf(p.ref, designators), orientationOf(p, where)]),
      ),
    )
    n += 1
  }
  const ic = theOne(board, where, "dual-in-line IC", "The last step names one chip.")
  blocks.push(step(`${n}. The chip`, "Last of all, after the continuity checks further down."))
  blocks.push(
    ticks(
      ["Ref", "Value", "What it is", "Which way round"],
      [[ic.ref, ic.value, roleOf(ic.ref, designators), `${orientationOf(ic, where)}; notch the same end`]],
    ),
  )
  return { title: "Fit the parts, in this order", blocks }
}

function pinoutSection(board: GuideBoard, where: string, ports: Readonly<Record<string, string>>): GuideSection {
  const header = theOne(
    board,
    where,
    "pin header",
    "This section names the one connector that takes the board's off-board nets; with none or several, say which by hand.",
  )
  const ic = theOne(board, where, "dual-in-line IC", "This section names one chip's pins.")
  const portOf = (net: string): string =>
    Object.entries(ports).find(([, n]) => n === net)?.[0] ?? "not a declared port"
  const headerRows = [...header.pads]
    .sort((a, b) => Number(a.number) - Number(b.number))
    .map((pad) => [
      pad.number,
      netLabel(pad.net),
      portOf(pad.net ?? ""),
      netMembers(board, pad.net ?? "")
        .filter((m) => m !== `${header.ref}.${pad.number}`)
        .join(", "),
    ])
  const icRows = [...ic.pads]
    .sort((a, b) => Number(a.number) - Number(b.number))
    .map((pad) => [pad.number, netLabel(pad.net)])
  const one = header.pads.find((p) => p.number === header.keyedPad)
  return {
    title: "Pinouts",
    blocks: [
      para(
        `\`${header.ref}\` is the only connection between this board and anything else. Pin 1 is the square pad, ` +
          `at the ${one === undefined ? "" : bearing(centroid(header), one.centre)} of the header.`,
      ),
      facts(["J1 pin", "Net", "Circuit port", "Everything else on that net"], headerRows),
      para(`\`${ic.ref}\` (${ic.value}), straight off the board:`),
      facts(["U1 pin", "Net"], icRows),
    ],
  }
}

function prePowerSection(board: GuideBoard, where: string, inputs: GuideInputs): GuideSection {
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
  const header = theOne(board, where, "pin header", "These checks are written from one header.")
  const headerPin = (net: string): string => {
    const pad = header.pads.find((p) => p.net === net)
    if (pad === undefined) throw new BuildGuideRefusal(`${where}: ${header.ref} has no pad on "${net}".`)
    return pad.number
  }
  /** Everything on a net EXCEPT the header pad being probed from - probing a pad against itself is not a check. */
  const reachedFrom = (net: string): readonly string[] =>
    netMembers(board, net).filter((m) => m !== `${header.ref}.${headerPin(net)}`)
  const shorted = joinedByResistors(board, supply, ground, where)
  return {
    title: "Before you power it up",
    blocks: [
      para(`All of these with the PT2399 **out of its socket** and nothing connected to ${header.ref}.`),
      ticks(
        ["Probe", "To", "What it should do"],
        [
          [
            `${header.ref}.${headerPin(supply)} (${supply})`,
            `${header.ref}.${headerPin(ground)} (${ground})`,
            shorted
              ? "a resistor path joins these two nets, so a low reading is expected"
              : "settle high - the electrolytics charge while you measure, so watch the reading climb rather " +
                "than reading it the instant you touch down. A dead short is a solder bridge",
          ],
          [
            `${header.ref}.${headerPin(supply)} (${supply})`,
            reachedFrom(supply).join(", "),
            `continuous to all ${reachedFrom(supply).length}`,
          ],
          [
            `${header.ref}.${headerPin(ground)} (${ground})`,
            reachedFrom(ground).join(", "),
            `continuous to all ${reachedFrom(ground).length}`,
          ],
        ],
      ),
      para(
        `Then fit the PT2399, apply ${inputs.rail.volts} V to ${header.ref} pin ${headerPin(supply)}, and check the ` +
          "current draw before you listen to anything.",
      ),
      notice(
        "There is no expected-voltage table here, and that is deliberate. This repository has a mechanism for one " +
          "(tools/guide/power-up.ts) and it takes its figures from a DC operating-point simulation. There is no " +
          "PT2399 model to simulate, which circuits/pt2399-core/pt2399-core.ts records in full. Printing node " +
          "voltages would mean quoting a datasheet nothing here has transcribed.",
      ),
    ],
  }
}

function hardwareSection(board: GuideBoard, inputs: GuideInputs): GuideSection {
  const rule = mountingHoleRule(inputs.rules, inputs.rulesPath)
  const measured = washerClearances(inputs.boardText, inputs.boardPath, board.outline, rule)
  const boardCentre: Pt = [(board.outline.x0 + board.outline.x1) / 2, (board.outline.y0 + board.outline.y1) / 2]
  // The measurement names its corners nw/ne/se/sw, a compass over a y-UP map.
  // This guide's frame is the drawing's, y DOWN, so "nw" would print beside a
  // hole the reader sees at the bottom. The corner is re-derived from the
  // hole's own measured centre instead of the two being reconciled by hand.
  //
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
  // opening is the pad's drawn size grown by the board's pad-to-mask clearance.
  const holePad = holeParts[0]?.pads[0]
  if (holePad === undefined) {
    throw new BuildGuideRefusal(`${inputs.boardPath}: the mounting holes carry no pad, so no mask opening is read.`)
  }
  const apertureMm = Math.min(...holePad.sizeMm) + 2 * board.padToMaskClearanceMm
  const maskSentence = holePad.layers.some((l) => l.endsWith(".Mask"))
    ? `The solder-mask opening at each hole is ${mm(apertureMm)} mm against a ${mm(holePad.drillMm ?? 0)} mm drill ` +
      `(pad ${mm(Math.min(...holePad.sizeMm))} mm, pad-to-mask clearance ${mm(board.padToMaskClearanceMm)} mm), so ` +
      `${apertureMm <= (holePad.drillMm ?? 0) + 1e-6 ? "nothing but the hole is uncovered" : "a ring of board is uncovered around the hole"}.`
    : "The mounting-hole pad is on no mask layer, so the mask is unbroken across it."
  return {
    title: "Mounting hardware",
    blocks: [
      para(
        `Four M3 holes, ${mm(rule.holeDiameterMm)} mm drill, one near each corner. The hardware the board was laid ` +
          `out for is an M3 screw with a ${mm(rule.envelopeDiameterMm)} mm flat washer, covering a ` +
          `${mm(rule.envelopeDiameterMm / 2)} mm radius around each hole.`,
      ),
      facts(
        ["Hole", "Corner", "Nearest copper", "What it is", "Against the washer"],
        rows,
        "How close copper comes to each hole, measured on this board (tools/pcb/washer-clearance.ts).",
      ),
      // THE FIGURES STAY AND THE QUESTION GOES, which is what an owner
      // declination does to a document. He was shown these measurements and
      // ruled, 2026-12-04: "don't worry about washer clearance for this
      // prototype board" (docs/known-gaps.md G340). So the guide keeps
      // reporting what it measured - the measurement is what a tool is for -
      // and stops putting a choice in front of a reader who would otherwise
      // re-raise a question he has answered.
      //
      // It is NOT generalised into "this never matters". The declination is
      // scoped to this board by the reason he gave, and a board going into an
      // enclosure is a question nobody has put to him.
      under.length === 0
        ? para("Nothing sits under the washers.")
        : notice(
            `Copper sits under the washer at ${under.length} of the ${measured.length} holes. ${maskSentence} So ` +
              "the copper under a washer is under mask rather than bare, and a washer bears on solder mask over " +
              "the ground plane. The owner has ruled that this is not a question for this board - it is a " +
              "prototype - so nothing above is a defect and nothing needs doing about it. On a board going into " +
              "an enclosure it would be worth settling, because a washer on mask over the ground plane is a " +
              "chassis-to-ground bond waiting to happen if the mask ever wears through.",
          ),
    ],
  }
}

function solderingSection(board: GuideBoard, where: string, boardText: string): GuideSection {
  const ground = busiestNet(board)
  const groundPads = board.parts.flatMap((p) => p.pads.filter((pad) => pad.net === ground)).length
  const touching = touchingPairs(boardText, where)
  return {
    title: "Two things about this board in particular",
    blocks: [
      para(
        `**Ground pads need more heat than the rest.** The back of the board is a ${ground} pour and the board is ` +
          `set to connect pads to it solidly rather than through thermal spokes, so each of the ${groundPads} ` +
          `${ground} pads is joined to the whole plane. Give them a longer dwell and expect the solder to take a ` +
          "moment to flow. A ground joint that looks dull beside its neighbours is usually just cold.",
      ),
      para(
        touching.length === 0
          ? "**No two part outlines overlap**, so nothing has to be fitted in a particular order just to fit."
          : "**These part outlines overlap**, so check the bodies clear each other as you fit them, and fit the " +
            `lower one first: ${touching.join("; ")}.`,
      ),
      para(
        "That is measured off the footprints' courtyards and nothing more. The 2 mm part-to-part spacing rule this " +
          "project applies to agent-placed boards was withdrawn for this board by its owner " +
          "(`docs/known-gaps.md` G316), so it is a measurement and not a pass.",
      ),
    ],
  }
}

export function buildGuideDocument(inputs: GuideInputs): GuideDocument {
  const where = inputs.boardPath
  const board = readGuideBoard(inputs.boardText, where)
  const width = board.outline.x1 - board.outline.x0
  const height = board.outline.y1 - board.outline.y0
  return {
    title: "pt2399-core build guide",
    meta: [
      ["Board", `${mm(width)} x ${mm(height)} mm, two layers, all through-hole`],
      ["Layout", "circuits/pt2399-core/pt2399-core.kicad_pcb"],
      ["Circuit", "circuits/pt2399-core/pt2399-core.ts"],
      ["Schematic", "circuits/pt2399-core/pt2399-core.kicad_sch"],
      ["Regenerate", "make build-guide-pt2399-core"],
    ],
    sections: [
      gatherSection(board, where, inputs.designators),
      // THE DRAWING TAKES ITS OWN SHEET, and it is placed here rather than
      // first because of what the board is shaped like. At 45 x 100 mm it is
      // more than twice as tall as it is wide, so a figure fitted to the page
      // width letterboxes: the page cannot hold it AND a title block, and
      // putting it first left an opening page carrying five lines and nothing
      // else. Measured, on this board, at two figure heights.
      //
      // It sits between the parts list and the checklist because that is where
      // it is used - every row of the checklist that follows names a direction
      // in this drawing's frame.
      {
        title: "The board",
        blocks: [
          para(FRAME),
          plot("Component side. Designators are silkscreened on the board itself."),
        ],
      },
      fitSection(board, where, inputs.designators),
      pinoutSection(board, where, inputs.ports),
      prePowerSection(board, where, inputs),
      hardwareSection(board, inputs),
      solderingSection(board, where, inputs.boardText),
    ],
  }
}
