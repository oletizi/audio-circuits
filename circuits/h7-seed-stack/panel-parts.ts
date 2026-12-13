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
 * `applySubstitutions` changes a part's form only: MPN, footprint, symbol and pads. Pins, nets, values and contacts are
 * untouched, so the stack stays canonically equal to the bench rig less its junctions (the test holds all 64 fits).
 */
import type { Component, Network } from "../../lib/model/index.ts"
import type { ControlFits } from "../h7-seed-bench/manifest.ts"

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
  /** Model pin to footprint pad, for every pin the part uses. A pin on no net in every fit may be absent. */
  readonly pads: Readonly<Record<string, string>>
}

/** A bench panel part that already fixes to the panel by a nut (or, for a lamp, by its stated leg length): kept. */
export interface AlreadyPanelMount {
  readonly mpn: string
  readonly footprint: string
  readonly source: string
  /** How it mounts through the panel onto a board parallel to it. */
  readonly mount: string
}

const AMPHENOL = "Amphenol Australia Entertainment Interconnect Catalogue, https://www.amphenol-sine.com/pdf/catalog/CAT-AUDIO.pdf (Jacks Technical Data Rev 7 - 04/2023, p. 137)"
const NKK = "NKK Series MB2000 Bushing Mount Miniature Pushbuttons (catalogue dated 05/07/21), https://www.nkkswitches.com/pdf/MB2000Bushing.pdf"
const MB2011 = "MB2011SS1G03"
const MB2011_FOOTPRINT = "h7_seed_stack:SW_NKK_MB2011_StraightPC"
const MB2011_SOURCE =
  `${NKK}: C74 ordering (2011 SPDT ON-(ON), S plunger, S1 bushing, G gold contacts, 03 straight PC), C75 poles and circuits ` +
  "(2 COM, 2-3 at rest, 2-1 pressed), C76 S1 bushing 1/4-40 with two hex nuts, panel up to 3.9 and cut-out 6.5, C77 terminals " +
  "03 single pole (3, 2, 1 in line at 4.7), C78 body 7.9 x 13.0, case 21.0 behind the bushing's 8.5"
/** The button's model pin 1 on COM (terminal 2), pin 2 on the pressed contact (terminal 1); terminal 3 (at rest) is unused. */
const MB2011_PADS = { "1": "2", "2": "1" } as const

export const PANEL_SUBSTITUTIONS: readonly PanelSubstitution[] = [
  {
    benchMpn: "NMJ6HCD2",
    mpn: "ACJS-MV-5",
    footprint: "h7_seed_stack:Jack_6.35mm_Amphenol_ACJS-MV-5_Vertical",
    symbol: "Connector_Audio:AudioJack3_SwitchTR",
    source:
      `${AMPHENOL}: p. 132 (1/4 in jack, vertical PCB mount, metal nut and insert; 16 x 16 body, 24 long, 7 of thread), p. 133 ` +
      "(panel cut-out 9.5), p. 134 schematic (1 sleeve, 3 tip, 2 tip normal, 4 ring, 5 ring normal), p. 135 PCB footprint",
    differsFromPedal:
      "The pedal's NMJ6HCD2 is a horizontal jack for a board at right angles to the panel, with a chrome ferrule; this one stands " +
      "up from a board parallel to the panel, in a plastic body with a metal nut. It has tip and ring normals but no sleeve " +
      "normal: the NMJ6HCD2's SN contact is unused in every jack of the circuit (on no net), so nothing is lost. Panel hole 9.5.",
    pads: { S: "1", TN: "2", T: "3", R: "4", RN: "5" },
  },
  {
    benchMpn: "PJ-057AH",
    mpn: "PJ-064A",
    footprint: "h7_seed_stack:BarrelJack_SameSky_PJ-064A_Vertical",
    symbol: "Connector:Barrel_Jack_Switch",
    source:
      "Same Sky PJ-064X data sheet, date 09/12/2024, rev 1.05, https://www.sameskydevices.com/product/resource/pj-064a.pdf: " +
      "p. 1 (panel mount, metal bushing, nut and washer supplied; 24 V, 5 A; PJ-064A has the 2.0 mm centre pin), p. 2 " +
      "(5/16-32 thread 5.70 long, flange 11.00, PCB LAYOUT TOP VIEW, schematic 1 centre pin, 2 sleeve spring, 3 switch; the " +
      "side view's labels disagree on which terminal is the centre pin, open in CR-STACK-PANEL-PARTS)",
    differsFromPedal:
      "The pedal's PJ-057AH is a plastic right-angle board jack with no bushing; this one has a 5/16-32 brass bushing and nut " +
      "through the panel and straight pins into a board parallel to it. Same 2.0 mm centre pin and 5.5 mm plug, same 24 V 5 A " +
      "rating and three contacts (centre, sleeve, switch), so the same plug fits both.",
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
    pads: { S: "1", T: "3", R: "4" },
  },
  {
    benchMpn: "USB4085-GF-A",
    mpn: "USB4115-03-C",
    footprint: "Connector_USB:USB_C_Receptacle_GCT_USB4115-03-C",
    symbol: "Connector:USB_C_Receptacle_USB2.0_16P",
    source:
      "GCT USB4115 drawing, revision B8 (17/12/25), https://gct.co/files/drawings/usb4115.pdf: p. 1 (USB Type C receptacle, " +
      "vertical, SMT, H 9.30; four plated shell stakes), p. 2 (pin table A1-A12, B1-B12, shell to GND; recommended PCB layout; " +
      "mating view with the panel 6.55 min above the board and the plug through the panel)",
    differsFromPedal:
      "The pedal's receptacle (USB_C_RECEPTACLE, no MPN) and the bench's USB4085 lie flat with the opening at the board edge; this " +
      "one stands up from a board parallel to the panel, behind a cut-out, and has NO nut: the controls board holds it. Its " +
      "signal tails are surface mount at 0.5 mm pitch (only the shell stakes go through), where the USB4085 is all through-hole. " +
      "It is a USB 3.2 part: the USB 2.0 contacts the circuit uses are all there, and the eight SuperSpeed contacts are unused.",
    pads: {
      A1: "A1", A4: "A4", A5: "A5", A6: "A6", A7: "A7", A8: "A8", A9: "A9", A12: "A12",
      B1: "B1", B4: "B4", B5: "B5", B6: "B6", B7: "B7", B8: "B8", B9: "B9", B12: "B12", SH: "SH",
    },
  },
  {
    benchMpn: "TC-6610-17-100G",
    mpn: MB2011,
    footprint: MB2011_FOOTPRINT,
    symbol: "Switch:SW_Push",
    source: MB2011_SOURCE,
    differsFromPedal:
      "The pedal's TC-6610-17-100G is a 6 x 6 tact switch on the board, pressed through the panel; this is a bushing-mount " +
      "pushbutton held by its own nuts, with a screw-on cap. It is changeover (SPDT) where the tact switch is one contact: the " +
      "circuit uses common and the pressed contact, and the rest contact is unused. Gold contacts for the logic-level current. " +
      "It takes a firmer press (9.32 N nominal, C72) over 1.80 travel.",
    pads: MB2011_PADS,
  },
  {
    benchMpn: "B3F-1000",
    mpn: MB2011,
    footprint: MB2011_FOOTPRINT,
    symbol: "Switch:SW_Push",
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
    mpn: "PTV09A-6 B10K",
    footprint: "h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical",
    source:
      "Bourns PTV09 Series, REV. 01/25, https://www.bourns.com/docs/Product-Datasheets/PTV09.pdf (sha256 411cdb6a...28558, the " +
      "owner's copy): p. 3 PTV09A-6 (horizontal/rear mount with metal threaded M9 x 0.75 bushing, 8.4 from the rear plane to the " +
      "front face, 5.0 of thread; hex nut and washer supplied), p. 1 recommended layout (horizontal/rear mount)",
    mount:
      "Already a rear-mount pot: its pins go into a board parallel to the panel and its M9 bushing through the panel, held by " +
      "the nut. The footprint is the box version's (CR-SEED-POT-PTV09), read from its library, not copied; its open axis-boss " +
      "question stays open with it.",
  },
  {
    mpn: "WP7113ID",
    footprint: "LED_THT:LED_D5.0mm",
    source:
      "Kingbright WP7113ID, spec DSAF0012 rev V.14A (01/08/2026), https://www.kingbrightusa.com/images/catalog/SPEC/WP7113ID.pdf: " +
      "p. 1 package (5 mm lens, 5.9 flange, 8.6 tall, leads 27 min at 2.54), p. 3 (keep 3 mm between the lens base and any lead bend)",
    mount:
      "A 5 mm lamp through a 5 mm panel hole, flange behind the panel, on straight leads up to 27 long into a board parallel " +
      "to the panel. No nut: its leg length sets it, as for the pedal, whose part this is.",
  },
]

function refuse(s: PanelSubstitution, what: string): never {
  throw new Error(
    `applySubstitutions: the substitution for "${s.benchMpn}" -> "${s.mpn}" ${what}. Fix its entry in ` +
      "circuits/h7-seed-stack/panel-parts.ts; not defaulted, because a substitution without its evidence or its difference " +
      "from the pedal is a part change nobody can check (CR-STACK-PANEL-PARTS)",
  )
}

function substitute(c: Component, s: PanelSubstitution): Component {
  for (const pins of [c.pins, ...c.units.map((u) => u.pins)]) {
    for (const [pin, conn] of Object.entries(pins)) {
      if (conn.kind === "net" && s.pads[pin] === undefined) refuse(s, `has no pad for ${c.id}'s pin "${pin}", which is on net ${conn.net}`)
    }
  }
  return { ...c, part: { ...c.part, mpn: s.mpn, footprint: s.footprint, symbol: s.symbol, pads: s.pads } }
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

/** The bench's button fit; it is in the circuit only where some control position takes the button fit. */
const BUTTON_FIT_MPN = "TC-6610-17-100G"

/** The table for one choice of fits: every entry, less the button fit's when no position takes it. */
export function substitutionsFor(fits: ControlFits): readonly PanelSubstitution[] {
  return fits.includes("button") ? PANEL_SUBSTITUTIONS : PANEL_SUBSTITUTIONS.filter((s) => s.benchMpn !== BUTTON_FIT_MPN)
}
