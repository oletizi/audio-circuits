/**
 * The h7 Seed stack's panel parts (plan 1 Task 2; CR-STACK-PANEL-PARTS in docs/h7-seed-stack/decisions.md; spec decision
 * "Panel parts may change form, not function").
 *
 * The bench wires its panel parts to junctions, and several are right-angle parts for a board at right angles to the panel.
 * The stack fixes each to an aluminium front panel by its nut, legs soldered into the controls board parallel to the panel.
 * Each `PanelSubstitution` names the bench part it replaces, the part chosen, its footprint (on disk: KiCad's library or
 * `./footprints.pretty/`), its symbol, the data sheet page that shows it panel-mounts and its pinout, the model pin to
 * footprint pad map, and how it differs from the final pedal's part. `ALREADY_PANEL_MOUNT` names the bench panel parts that
 * already mount that way and are kept.
 *
 * `applySubstitutions` changes a part's form: MPN, footprint, symbol and pads. Nets, values and contacts are untouched. Its
 * pins are untouched but for the two representation changes `STACK_REPRESENTATION_CHANGES` names (plan 2 decisions 7 and
 * 11): the ACJS-MV-5 has no sleeve-normal contact, so its `SN` pin, NC in every fit, is dropped; and the MB2011 is drawn as
 * the changeover switch it is, so it gains a pin `3` for its rest terminal, NC in every fit. So the stack stays canonically
 * equal to the bench rig less its junctions but for those two NC pins (the test holds all 64 fits and holds each pin NC).
 *
 * PAD NAMES FOLLOW THE SYMBOL (plan 2 decision 8): a stack footprint's pads carry the symbol's pin numbers, so a
 * substitution's `pads` is model pin to symbol pin number, which is also the footprint pad.
 */
import { NC } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import type { ControlFits } from "../h7-seed-bench/manifest.ts"
import { BUTTON_KEPT, CONTROL_POT } from "../h7-seed-bench/parts.ts"
import { POTENTIOMETER_PIN_NUMBERS } from "../h7-platform/pedal-parts.ts"

/** The MPN a bench part spec names; refuses a spec without one rather than matching nothing. */
function requireMpn(mpn: string | undefined, name: string): string {
  if (mpn === undefined) {
    throw new Error(`panel-parts.ts: the bench part ${name} (circuits/h7-seed-bench/parts.ts) has no MPN, so no stack entry can name it; give it one there`)
  }
  return mpn
}

export interface PanelSubstitution {
  /** The part it replaces, as circuits/h7-seed-bench/parts.ts names it. */
  readonly benchMpn: string
  readonly mpn: string
  /** "Library:Name", resolvable on disk. */
  readonly footprint: string
  readonly symbol: string
  /** Data sheet, revision and page for the mounting and the pinout. */
  readonly source: string
  /** Plain words; "" is refused. */
  readonly differsFromPedal: string
  /**
   * Model pin to the symbol's pin number, which is also the footprint pad (decision 8), for every pin the part uses. A pin
   * on no net in every fit may be absent.
   */
  readonly pads: Readonly<Record<string, string>>
}

/**
 * A pin the stack's part has and the bench's does not ("added"), or the bench's has and the stack's does not ("dropped").
 * Each is NC: unconnected before (dropped) or after (added), in every fit; `applySubstitutions` refuses one that is not.
 */
export interface RepresentationChange {
  /** The stack part's MPN. */
  readonly componentMpn: string
  readonly pin: string
  readonly change: "dropped" | "added"
}

/** A bench panel part that already fixes to the panel by a nut (or, for a lamp, by its stated leg length): kept. */
export interface AlreadyPanelMount {
  readonly mpn: string
  /** "Library:Name", resolvable on disk from KiCad's library or `./footprints.pretty/`; given to the part in the stack. */
  readonly footprint: string
  readonly source: string
  /** How it mounts through the panel onto a board parallel to it. */
  readonly mount: string
  /** Model pin to footprint pad, for every pin the part uses; given to the part in the stack. */
  readonly pads: Readonly<Record<string, string>>
}

const AMPHENOL = "Amphenol Australia Entertainment Interconnect Catalogue, https://www.amphenol-sine.com/pdf/catalog/CAT-AUDIO.pdf (Jacks Technical Data Rev 7 - 04/2023, p. 137)"
const NKK = "NKK Series MB2000 Bushing Mount Miniature Pushbuttons (catalogue dated 05/07/21), https://www.nkkswitches.com/pdf/MB2000Bushing.pdf"
const MB2011 = "MB2011SS1G03"
const MB2011_FOOTPRINT = "h7_seed_stack:SW_NKK_MB2011_StraightPC"
const MB2011_SOURCE =
  `${NKK}: C74 ordering (2011 SPDT ON-(ON), S plunger, S1 bushing, G gold contacts, 03 straight PC), C75 poles and circuits ` +
  "(2 COM, 2-3 at rest, 2-1 pressed), C76 S1 bushing 1/4-40 with two hex nuts, panel up to 3.9 and cut-out 6.5, C77 terminals " +
  "03 single pole (3, 2, 1 in line at 4.7), C78 body 7.9 x 13.0, case 21.0 behind the bushing's 8.5"
/**
 * The button's model pin 1 on COM (terminal 2), pin 2 on the pressed contact (terminal 1), and pin 3 on the rest terminal
 * (terminal 3), NC (decision 11). `Switch:SW_SPDT` numbers its pins as NKK numbers the terminals (on disk: A 1, B 2, C 3).
 */
const MB2011_PADS = { "1": "2", "2": "1", "3": "3" } as const
const MB2011_SYMBOL = "Switch:SW_SPDT"
const ACJS_MV_5 = "ACJS-MV-5"

/**
 * The stack's only pin-level differences from the bench (plan 2 decisions 7 and 11), both NC in every fit: the ACJS-MV-5
 * has no sleeve-normal contact and `Connector_Audio:AudioJack3_SwitchTR` no SN pin, so `SN` is dropped; the MB2011's rest
 * terminal is a real contact on a footprint pad, so `SW_SPDT`'s pin `3` is added for it.
 */
export const STACK_REPRESENTATION_CHANGES: readonly RepresentationChange[] = [
  { componentMpn: ACJS_MV_5, pin: "SN", change: "dropped" },
  { componentMpn: MB2011, pin: "3", change: "added" },
]

export const PANEL_SUBSTITUTIONS: readonly PanelSubstitution[] = [
  {
    benchMpn: "NMJ6HCD2",
    mpn: ACJS_MV_5,
    footprint: "h7_seed_stack:Jack_6.35mm_Amphenol_ACJS-MV-5_Vertical",
    symbol: "Connector_Audio:AudioJack3_SwitchTR",
    source:
      `${AMPHENOL}: p. 132 (1/4 in jack, vertical PCB mount, metal nut and insert; 16 x 16 body, 24 long, 7 of thread), p. 133 ` +
      "(panel cut-out 9.5), p. 134 schematic (1 sleeve, 3 tip, 2 tip normal, 4 ring, 5 ring normal), p. 135 PCB footprint",
    differsFromPedal:
      "The pedal's NMJ6HCD2 is a horizontal jack for a board at right angles to the panel, with a chrome ferrule; this one stands " +
      "up from a board parallel to the panel, in a plastic body with a metal nut. It has tip and ring normals but no sleeve " +
      "normal: the NMJ6HCD2's SN contact is unused in every jack of the circuit (on no net), so nothing is lost. Panel hole 9.5.",
    pads: { S: "S", TN: "TN", T: "T", R: "R", RN: "RN" },
  },
  {
    benchMpn: "PJ-057AH",
    mpn: "PJ-011A",
    footprint: "h7_seed_stack:BarrelJack_SameSky_PJ-011A_Vertical",
    symbol: "Connector:Barrel_Jack_Switch",
    source:
      "Same Sky PJ-011A data sheet, date 08/10/2026, rev 1.09, https://www.sameskydevices.com/product/resource/pj-011a.pdf: " +
      "p. 1 (2.0 mm centre pin, 5.0 A, vertical orientation, threaded panel mount; 24 V), p. 2 (M13 x 1.0 thread 9.00 long, " +
      "flange 15.80, nut 2.50; schematic 1 centre pin, 2 sleeve spring, 3 switch; the section view runs the centre pin to the " +
      "tab on the axis and the spring to the bottom flat tab, which the bottom-view layout numbers 1 and 2; terminal 2 is the " +
      "thinner phosphor-bronze part, the spring's, in the material table)",
    differsFromPedal:
      "The pedal's PJ-057AH is a plastic right-angle board jack with no thread; this one has an M13 threaded body held by a nut " +
      "through the panel and short pins straight into a board parallel to it. Same 2.0 mm centre pin and 5.5 mm plug, same " +
      "24 V rating (5.0 A here, 5.0 A there) and the same three contacts (centre, sleeve, switch), so the same plug fits both.",
    pads: { "1": "1", "2": "2", "3": "3" },
  },
  {
    benchMpn: "SJ1-3523N",
    mpn: "ACJS-MV35-3",
    footprint: "h7_seed_stack:Jack_3.5mm_Amphenol_ACJS-MV35-3_Vertical",
    symbol: "Connector_Audio:AudioJack3",
    source:
      `${AMPHENOL}: p. 129 (3.5 mm jack, vertical PCB mount, metal thread, M6 x 0.5 metal nut 2.5 thick, metal washer), p. 133 ` +
      "(panel cut-out more than 6), p. 134 schematic (1 sleeve, 3 tip, 4 ring; no switch), p. 135 PCB footprint (shared with the ACJS-MV)",
    differsFromPedal:
      "The pedal has no MIDI jack: its MIDI is an unfitted 1 x 4 header (CR-SEED-MIDI-JACK). The bench's SJ1-3523N is a " +
      "right-angle 3.5 mm TRS jack; this is a 3.5 mm TRS jack that stands up from a board parallel to the panel and is held by an M6 nut. Same three contacts, no switch.",
    pads: { S: "S", T: "T", R: "R" },
  },
  {
    benchMpn: requireMpn(BUTTON_KEPT.mpn, "BUTTON_KEPT"),
    mpn: MB2011,
    footprint: MB2011_FOOTPRINT,
    symbol: MB2011_SYMBOL,
    source: MB2011_SOURCE,
    differsFromPedal:
      "The pedal's TC-6610-17-100G is a 6 x 6 tact switch on the board, pressed through the panel; this is a bushing-mount " +
      "pushbutton held by its own nuts, with a screw-on cap. It is changeover (SPDT) where the tact switch is one contact: the " +
      "circuit uses common and the pressed contact, and the rest contact is drawn and unconnected. Gold contacts for the logic-level current. " +
      "It takes a firmer press (9.32 N nominal, C72) over 1.80 travel.",
    pads: MB2011_PADS,
  },
  {
    benchMpn: "B3F-1000",
    mpn: MB2011,
    footprint: MB2011_FOOTPRINT,
    symbol: MB2011_SYMBOL,
    source: MB2011_SOURCE,
    differsFromPedal:
      "The pedal's footswitch is a Schurter LSH 1301.9314.24 stomped by a foot; the bench's B3F-1000 is a 6 x 6 tact switch. This " +
      "is a finger pushbutton on the panel, the same part as the control buttons: momentary, the circuit using common and the " +
      "pressed contact. It is not built to be stood on.",
    pads: MB2011_PADS,
  },
]

export const ALREADY_PANEL_MOUNT: readonly AlreadyPanelMount[] = [
  {
    mpn: requireMpn(CONTROL_POT.mpn, "CONTROL_POT"),
    footprint: "h7_seed_stack:Potentiometer_Bourns_PTV09A-6_Single_Vertical",
    source:
      "Bourns PTV09 Series, REV. 01/25, https://www.bourns.com/docs/Product-Datasheets/PTV09.pdf (sha256 411cdb6a...28558, the " +
      "same bytes as the owner's copy): p. 3 PTV09A-6, horizontal/rear mount w/metal threaded bushing (M9 x 0.75, 5.0 of " +
      "thread, 8.4 from the rear plane to the front face) and its Mounting Hardware drawing (hex nut 11.0 across flats, 2.0 " +
      "thick; washer 15.0 OD, 0.4 thick); p. 1 Hardware: one flat washer and one hex nut supplied with the bushing version; " +
      "p. 1 recommended PCB layout (horizontal/rear mount)",
    mount:
      "Already a rear-mount pot: its pins go into a board parallel to the panel and its M9 bushing through the panel, held by " +
      "the nut. The footprint is the box version's (CR-SEED-POT-PTV09), copied byte for byte into the stack's library " +
      "(`COPIED_FOOTPRINTS`, ./footprints.ts) so the stack reads no box-version library; its open axis-boss question comes with it.",
    pads: POTENTIOMETER_PIN_NUMBERS,
  },
  {
    mpn: "WP7113ID",
    footprint: "LED_THT:LED_D5.0mm",
    // KiCad's Device:LED puts K on pin 1 and A on pin 2 (Device.kicad_sym, read on disk); LED_D5.0mm's square pad is 1.
    pads: { cathode: "1", anode: "2" },
    source:
      "Kingbright WP7113ID, spec DSAF0012 rev V.14A (01/08/2026), https://www.kingbrightusa.com/images/catalog/SPEC/WP7113ID.pdf: " +
      "p. 1 package (5 mm lens, 5.9 flange, 8.6 tall, leads 27 min at 2.54), p. 3 (keep 3 mm between the lens base and any lead bend)",
    mount:
      "A 5 mm lamp through a 5 mm panel hole, flange behind the panel, on straight leads up to 27 long into a board parallel " +
      "to the panel. No nut: its leg length sets it, as for the pedal, whose part this is.",
  },
]

/**
 * A bench panel part that stays on the controls board unchanged, reached through the panel by a bulkhead: a socket fixed in
 * the panel with a short lead that plugs into the board part. The bulkhead is a cable assembly, not a circuit part, so the
 * model does not change: the board part keeps every net it has.
 */
export interface PanelFeedthrough {
  /** The board part it reaches, as circuits/h7-seed-bench/parts.ts names it; kept on the board, through-hole. */
  readonly benchMpn: string
  readonly mpn: string
  /** Data sheet, revision and page for the mounting and the lead. */
  readonly source: string
  readonly differsFromPedal: string
  /** What the data sheet says, or does not say, about how the lead carries each net; and the check that settles what it does not. */
  readonly wiring: string
}

export const PANEL_FEEDTHROUGHS: readonly PanelFeedthrough[] = [
  {
    benchMpn: "USB4085-GF-A",
    mpn: "NAUSBC-5G-FL10",
    source:
      "Neutrik NAUSBC-5G data sheet (no revision printed; its page stamp is the date it was generated for download), " +
      "https://www.neutrik.com/en/product/nausbc-5g.pdf: p. 1 (D-shape panel " +
      "mount, front or rear, integrated fly-lead patch cable; FL10 is the 10 cm lead, female chassis socket to male plug), p. 2 " +
      "(5 A per contact, 20 V, USB 3.2 Gen 1x1); 2D drawing 20006447 (Neutrik, approved 16.04.2025): flange 26 x 31, body 29.4 behind " +
      "it, panel cut-out (rear side) at least 24 across with two screw holes at least 3.2, 19 x 24 apart; the lead ends in a " +
      "USB-C plug",
    differsFromPedal:
      "The pedal's USB-C receptacle (USB_C_RECEPTACLE, no MPN) sits at the board edge in the enclosure wall. Here the bench's " +
      "through-hole USB4085 stays on the controls board, and a D-shape USB-C socket screwed into the panel reaches it through " +
      "a 10 cm lead plugged into it. The circuit is the bench's: the same receptacle, its CC resistors, VBUS and shield, unchanged.",
    wiring:
      "NOT STATED. Neither the data sheet nor the 2D drawing says how the lead carries CC1, CC2 (VCONN), SBU or the shield " +
      "between the panel socket and the plug. D+ and D- reach the USB4085 in either orientation. VBUS and GND are carried " +
      "(5 A per contact). The CC pull-downs stay on the board, in the model. If the lead carries only one CC line, a host sees " +
      "them in some plug orientations and not others. The check: with the lead plugged into the board, measure from the panel " +
      "socket's A5 and B5 contacts to ground in both orientations of the lead's plug (each should read the board's pull-down), " +
      "and plug a host in both ways. The shell is polyamide, so the panel is not grounded through it.",
  },
]

function refuse(s: PanelSubstitution, what: string): never {
  throw new Error(
    `applySubstitutions: the substitution for "${s.benchMpn}" -> "${s.mpn}" ${what}. Fix its entry in ` +
      "circuits/h7-seed-stack/panel-parts.ts; not defaulted, because a substitution without its evidence or its difference " +
      "from the pedal is a part change nobody can check (CR-STACK-PANEL-PARTS)",
  )
}

/** The first pin of `c` on a net that `pads` gives no pad, with its net; undefined when every used pin has one. */
function unpaddedPin(c: Component, pads: Readonly<Record<string, string>>): string | undefined {
  for (const pins of [c.pins, ...c.units.map((u) => u.pins)]) {
    for (const [pin, conn] of Object.entries(pins)) {
      if (conn.kind === "net" && pads[pin] === undefined) return `${c.id}'s pin "${pin}", which is on net ${conn.net}`
    }
  }
  return undefined
}

/**
 * `c` with the representation changes for `mpn` made: a dropped pin removed, an added pin declared NC beside the part's other
 * pins. Refuses a dropped pin `c` lacks or has on a net, an added pin `c` already has, and an added pin on a part whose pins
 * are not in one place.
 */
function withRepresentationChanges(c: Component, mpn: string, s: PanelSubstitution): Component {
  let out = c
  for (const r of STACK_REPRESENTATION_CHANGES.filter((x) => x.componentMpn === mpn)) {
    const groups = [out.pins, ...out.units.map((u) => u.pins)]
    const held = groups.map((pins) => pins[r.pin]).find((conn) => conn !== undefined)
    if (r.change === "dropped") {
      if (held === undefined) refuse(s, `drops pin "${r.pin}" from ${c.id}, which has no such pin`)
      if (held.kind !== "nc") refuse(s, `drops pin "${r.pin}" from ${c.id}, which is on net ${held.net}: only an NC pin may be dropped`)
      const drop = (pins: Component["pins"]) => Object.fromEntries(Object.entries(pins).filter(([p]) => p !== r.pin))
      out = { ...out, pins: drop(out.pins), units: out.units.map((u) => ({ ...u, pins: drop(u.pins) })) }
    } else {
      if (held !== undefined) refuse(s, `adds pin "${r.pin}" to ${c.id}, which already has it`)
      const unit = out.units[0]
      if (Object.keys(out.pins).length > 0 || out.units.length !== 1 || unit === undefined) {
        refuse(s, `adds pin "${r.pin}" to ${c.id}, whose pins are not all in one unit, so where it goes is not known`)
      }
      out = { ...out, units: [{ ...unit, pins: { ...unit.pins, [r.pin]: NC } }] }
    }
  }
  return out
}

function substitute(c: Component, s: PanelSubstitution): Component {
  const changed = withRepresentationChanges(c, s.mpn, s)
  const missing = unpaddedPin(changed, s.pads)
  if (missing !== undefined) refuse(s, `has no pad for ${missing}`)
  return { ...changed, part: { ...changed.part, mpn: s.mpn, footprint: s.footprint, symbol: s.symbol, pads: s.pads } }
}

/** `network` with every part whose MPN a table entry names given that entry's form. Refuses an entry it cannot apply. */
export function applySubstitutions(network: Network, table: readonly PanelSubstitution[]): Network {
  const byMpn = new Map<string, PanelSubstitution>()
  for (const s of table) {
    if (s.source.trim() === "") refuse(s, "has an empty source")
    if (s.differsFromPedal.trim() === "") refuse(s, "has an empty differsFromPedal")
    if (!network.components.some((c) => c.part?.mpn === s.benchMpn)) refuse(s, `names "${s.benchMpn}", which is not in the network`)
    if (byMpn.has(s.benchMpn)) refuse(s, "is listed twice")
    byMpn.set(s.benchMpn, s)
  }
  return {
    ...network,
    components: network.components.map((c) => {
      const s = byMpn.get(c.part?.mpn ?? "")
      return s === undefined ? c : substitute(c, s)
    }),
  }
}

/**
 * `network` with every kept panel part given its recorded footprint and pads; its MPN and symbol are unchanged. Refuses an
 * entry without its evidence, naming an MPN not in the network, or with no pad for a pin the part uses.
 */
export function applyKeptForms(network: Network, kept: readonly AlreadyPanelMount[]): Network {
  const fail = (a: AlreadyPanelMount, what: string): never => {
    throw new Error(
      `applyKeptForms: the kept part "${a.mpn}" ${what}. Fix its entry in ALREADY_PANEL_MOUNT, circuits/h7-seed-stack/panel-parts.ts; ` +
        "not defaulted, because a part with no footprint or pad map cannot be placed on the controls board (CR-STACK-PANEL-PARTS)",
    )
  }
  const byMpn = new Map<string, AlreadyPanelMount>()
  for (const a of kept) {
    if (a.source.trim() === "") fail(a, "has an empty source")
    if (a.mount.trim() === "") fail(a, "has an empty mount")
    if (!network.components.some((c) => c.part?.mpn === a.mpn)) fail(a, "is not in the network")
    if (byMpn.has(a.mpn)) fail(a, "is listed twice")
    byMpn.set(a.mpn, a)
  }
  return {
    ...network,
    components: network.components.map((c) => {
      const a = byMpn.get(c.part?.mpn ?? "")
      if (a === undefined) return c
      const missing = unpaddedPin(c, a.pads)
      if (missing !== undefined) fail(a, `has no pad for ${missing}`)
      return { ...c, part: { ...c.part, footprint: a.footprint, pads: a.pads } }
    }),
  }
}

/** The bench's two control-position fits; each is in the circuit only where some position takes it. */
const BUTTON_FIT_MPN = requireMpn(BUTTON_KEPT.mpn, "BUTTON_KEPT")
const POT_FIT_MPN = requireMpn(CONTROL_POT.mpn, "CONTROL_POT")

/** The substitution table for one choice of fits: every entry, less the button fit's when no position takes it. */
export function substitutionsFor(fits: ControlFits): readonly PanelSubstitution[] {
  return fits.includes("button") ? PANEL_SUBSTITUTIONS : PANEL_SUBSTITUTIONS.filter((s) => s.benchMpn !== BUTTON_FIT_MPN)
}

/** The kept parts for one choice of fits: every entry, less the pot fit's when no position takes it. */
export function keptFor(fits: ControlFits): readonly AlreadyPanelMount[] {
  return fits.includes("pot") ? ALREADY_PANEL_MOUNT : ALREADY_PANEL_MOUNT.filter((a) => a.mpn !== POT_FIT_MPN)
}
