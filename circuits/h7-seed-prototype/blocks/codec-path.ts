/**
 * The board codec's path (h7 Seed prototype plan, Task 6): on the board as surface-mount footprints, not
 * fitted in the Seed default (spec "The audio paths": "Not fitted on the prototype; the footprints are there
 * so the parts can be fitted later"). Rulings: CR-SEED-CODEC-PATH-SUPPLY, CR-SEED-PF-TRIP and
 * CR-SEED-CODEC-PATH-FOOTPRINTS (this task), on CR-SEED-CODEC-FOOTPRINTS (Task 4), in
 * docs/h7-seed-prototype/decisions.md.
 *
 * Included unchanged, each under the prefix the full pedal gives it (circuits/h7-platform/pedal-board.ts) and
 * each port bound to the net of its own name, as the pedal binds them:
 * - `codec`, `codec_sup`, `sai_iso` (circuits/h7-platform/pedal/), footprinted from Task 4's
 *   CODEC_PATH_BLOCK_FOOTPRINTS. One exception to the identity binding: codec_sup's PF_TRIP is on GND, its
 *   inactive level (CR-SEED-PF-TRIP): Q_PFR's gate (codec-sup.ts, q_pfr pin 1) low holds the reset released;
 *   PF_TRIP is "high when tripped" (power.md:142), and the prototype has no supervisor to drive it. Since Task 10
 *   the net is renamed GND inside the block rather than its port bound to GND (`withPfTripOnGround`), so the
 *   block's page carries one label for GND; the connectivity is the same.
 * - `adc_drv` (circuits/h7-platform/pedal/adc-drv.ts), the full design's ADC drivers, which are analog.md
 *   sections 6.1 and 6.5 transcribed, on 5V_A with a VBIAS_x node per channel; its IN_FOLLOW_x inputs are
 *   bound to CODEC_IN_x, the codec side of the input selectors.
 *
 * Built here:
 * - `supply`: the codec path's 5V_A, the full design's LDO from VIN_9V (`ldo5v`, ldo-vmid.ts; power.md:474)
 *   and R_5VA, the 0805 0 ohm to 5V_A_CODEC (power.md:489; schematic-checklist.md:138, PWR-15). The full
 *   design's ldo_vmid test pad is not carried: this block does not include ldo_vmid.
 * - `diff`: the two difference amplifiers, analog.md section 7.1, wired as out.ts wires them (AIO-13 to AIO-15)
 *   and stopping at the op-amp output, which is CODEC_OUT_x: the DC block, R_S, C_O and R_B of sections
 *   7.3-7.4 are the common output stage's (Task 8). On VA_PROTO, with R_G returning to VMID_PROTO
 *   (CR-SEED-CODEC-PATH-SUPPLY), where the full design has VIN_A and VMID_x.
 */
import { circuit } from "../../../lib/model/index.ts"
import type { Connection, Network } from "../../../lib/model/index.ts"
import { CAPACITOR, RESISTOR } from "../../h7-platform/parts.ts"
import { C10U_50V, OPA1688 } from "../../h7-platform/pedal-parts.ts"
import { adcDrvBlock } from "../../h7-platform/pedal/adc-drv.ts"
import { block, capacitor, dualOpamp, resistor } from "../../h7-platform/pedal/build.ts"
import { codecSupBlock } from "../../h7-platform/pedal/codec-sup.ts"
import { codecBlock } from "../../h7-platform/pedal/codec.ts"
import { ldo5v } from "../../h7-platform/pedal/ldo-vmid.ts"
import { contractNet } from "../../h7-platform/pedal/nets.ts"
import { saiIsoBlock } from "../../h7-platform/pedal/sai-iso.ts"
import { CODEC_PATH_BLOCK_FOOTPRINTS, CODEC_PATH_PACKAGES as P } from "../parts.ts"
import { withFootprints } from "../footprints.ts"

const GND = contractNet("GND")
const VIN_9V = "VIN_9V"
const V5A = "5V_A"
const V5A_CODEC = "5V_A_CODEC"
const VA = "VA_PROTO"
const VMID = "VMID_PROTO"
const SUPPLY_RULING = "CR-SEED-CODEC-PATH-SUPPLY"

/** The codec path's own 5V_A: the full design's TPS7A4901 LDO on VIN_9V, and R_5VA. */
function supplyBlock(): Network {
  return block([
    ...ldo5v(VIN_9V, V5A),
    resistor("r_5va", "0", V5A, V5A_CODEC, RESISTOR,
      "power.md:489 (R_5VA, 0805 0 ohm fitted between the LDO output and the codec VCC decoupling); schematic-checklist.md:138 (PWR-15)"),
  ], [VIN_9V, V5A, V5A_CODEC, GND])
}

/** One difference amplifier's passives, channel x: out.ts's ids and wiring, values from analog.md section 7.1. */
function diffChannel(x: "L" | "R") {
  const lc = x.toLowerCase()
  const n = { plus: `VOUT${x}+`, minus: `VOUT${x}-`, ap: `OUT_AP_${x}`, am: `OUT_AM_${x}`, inv: `OUT_INV_${x}`, ni: `OUT_NI_${x}`, out: `CODEC_OUT_${x}` }
  const CA = "analog.md:197 (C_A 10 uF 50 V X7R, both legs AC-coupled); schematic-checklist.md:163 (AIO-13)"
  const LEGS = "analog.md:198 (inverting leg from VOUT+, non-inverting leg from VOUT-); schematic-checklist.md:165 (AIO-15)"
  const AMP = "analog.md:198 (R1 = R2 = 20.0 kOhm; R_F = R_G = 19.1 kOhm 0.1 % 25 ppm; C_F = C_G = 47 pF C0G +/-2 %); schematic-checklist.md:164 (AIO-14)"
  return [
    capacitor(`c_ap_${lc}`, "10u", n.plus, n.ap, CAPACITOR, `${CA}; ${LEGS}`),
    capacitor(`c_am_${lc}`, "10u", n.minus, n.am, CAPACITOR, `${CA}; ${LEGS}`),
    resistor(`r_d1_${lc}`, "20.0k", n.ap, n.inv, RESISTOR, `${AMP}; ${LEGS}`),
    resistor(`r_d2_${lc}`, "20.0k", n.am, n.ni, RESISTOR, `${AMP}; ${LEGS}`),
    resistor(`r_fo_${lc}`, "19.1k", n.inv, n.out, RESISTOR, AMP),
    capacitor(`c_fo_${lc}`, "47p", n.inv, n.out, CAPACITOR, AMP),
    resistor(`r_go_${lc}`, "19.1k", n.ni, VMID, RESISTOR, `${AMP}; R_G to VMID_PROTO, not VMID_x: ${SUPPLY_RULING}`),
    capacitor(`c_go_${lc}`, "47p", n.ni, VMID, CAPACITOR, `${AMP}; C_G to VMID_PROTO: ${SUPPLY_RULING}`),
  ]
}

/**
 * The two difference amplifiers, U_OUT one whole OPA1688 dual (A = L, B = R, schematic-checklist.md:149). Exported
 * for Task 8's output analysis (`../output-paths.ts`), which solves them with the common output stage.
 */
export function diffBlock(): Network {
  return block([
    ...diffChannel("L"),
    ...diffChannel("R"),
    dualOpamp("u_out",
      { "in+": "OUT_NI_L", "in-": "OUT_INV_L", out: "CODEC_OUT_L" }, { "in+": "OUT_NI_R", "in-": "OUT_INV_R", out: "CODEC_OUT_R" },
      { "v+": VA, "v-": GND }, OPA1688,
      `analog.md:138 (U_OUT, OPA1688IDR); on VA_PROTO, not VIN_A: ${SUPPLY_RULING}; schematic-checklist.md:149 (A = L, B = R); parts.md:105`),
    capacitor("c_uout_hf", "100n", VA, GND, CAPACITOR, "schematic-checklist.md:132 (PWR-11, V+ with 100 nF + 10 uF 50 V to GND)"),
    capacitor("c_uout_bulk", "10u", VA, GND, C10U_50V, "schematic-checklist.md:132 (PWR-11); parts.md:57 (the op-amp decoupling)"),
  ], ["VOUTL+", "VOUTL-", "VOUTR+", "VOUTR-", "CODEC_OUT_L", "CODEC_OUT_R", VA, VMID, GND])
}

/**
 * Footprints for the parts this task places (CR-SEED-CODEC-PATH-FOOTPRINTS), from Task 4's named packages.
 * Sizes: a 10 uF X7R at 1206 (parts.md:57, :83); 100 nF at 0805 (parts.md:82); 10 nF at 0805 (parts.md:84);
 * a 0.1 % resistor at 0805 (analog.md:163); R_5VA at 0805 (power.md:489); other resistors and the small C0G
 * parts at 0603 (CR-SEED-CODEC-FOOTPRINTS' default for parts the documents give no size).
 */
const SUPPLY_FOOTPRINTS: Readonly<Record<string, string>> = {
  u_ldo: P.ldoDgn8,
  r_ldot: P.resistor0603, r_ldob: P.resistor0603,
  c_lin: P.capacitor1206, c_lout: P.capacitor1206,
  c_nr: P.capacitor0805, c_ff: P.capacitor0805,
  r_5va: P.resistor0805,
}

function perChannel(entries: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(Object.entries(entries).flatMap(([id, fp]) => [[`${id}_l`, fp], [`${id}_r`, fp]]))
}

const ADC_DRV_FOOTPRINTS: Readonly<Record<string, string>> = {
  ...perChannel({
    c_ac: P.electrolyticFtB, r_in: P.resistor0603, r_fa: P.resistor0603, c_fa: P.capacitor0603,
    r_vbias_top: P.resistor0805, r_vbias_bot: P.resistor0805, c_vbias: P.capacitor1206, r_o: P.resistor0603, c_vin: P.capacitor0603,
  }),
  u_adc: P.opampSoic8, c_uadc_hf: P.capacitor0805, c_uadc_bulk: P.capacitor1206,
}

const DIFF_FOOTPRINTS: Readonly<Record<string, string>> = {
  ...perChannel({
    c_ap: P.capacitor1206, c_am: P.capacitor1206, r_d1: P.resistor0805, r_d2: P.resistor0805,
    r_fo: P.resistor0805, c_fo: P.capacitor0603, r_go: P.resistor0805, c_go: P.capacitor0603,
  }),
  u_out: P.opampSoic8, c_uout_hf: P.capacitor0805, c_uout_bulk: P.capacitor1206,
}

/** The full-design blocks included unchanged, by the prefix the full pedal gives each. */
export const CODEC_PATH_REUSED: ReadonlyArray<{ readonly prefix: string; readonly build: () => Network; readonly footprints: Readonly<Record<string, string>> }> = [
  { prefix: "codec", build: codecBlock, footprints: CODEC_PATH_BLOCK_FOOTPRINTS.codec },
  { prefix: "codec_sup", build: codecSupBlock, footprints: CODEC_PATH_BLOCK_FOOTPRINTS.codecSup },
  { prefix: "sai_iso", build: saiIsoBlock, footprints: CODEC_PATH_BLOCK_FOOTPRINTS.saiIso },
  { prefix: "adc_drv", build: adcDrvBlock, footprints: ADC_DRV_FOOTPRINTS },
]

/** Port bindings that are not identity: the prototype's own net for a reused block's port. */
const REBIND: Readonly<Record<string, string>> = {
  /** The ADC drivers' inputs are the codec side of the input selectors. */
  IN_FOLLOW_L: "CODEC_IN_L",
  IN_FOLLOW_R: "CODEC_IN_R",
}

const PORTS: readonly string[] = [
  "CODEC_IN_L", "CODEC_IN_R", "CODEC_OUT_L", "CODEC_OUT_R",
  contractNet("CODEC_DOUT"), contractNet("CODEC_DIN"), contractNet("CODEC_LRCK"), contractNet("CODEC_BCK"),
  "3V3_D", VIN_9V, VA, VMID, GND,
]

function bindings(network: Network): Record<string, string> {
  return Object.fromEntries(Object.keys(network.ports).map((port) => [port, REBIND[port] ?? port]))
}

/**
 * CR-SEED-PF-TRIP: codec_sup's PF_TRIP net renamed to GND inside the block, and the port dropped, so Q_PFR's
 * gate sits on GND. Done here rather than by binding the PF_TRIP port to GND because a block whose PF_TRIP and
 * GND ports both bind to GND would carry two hierarchical labels for one net on its page, which
 * `drawingPagesFromNetwork` refuses (Task 10). The connectivity is the binding's, pin for pin.
 */
function withPfTripOnGround(network: Network): Network {
  if (network.ports.PF_TRIP !== "PF_TRIP" || network.ports.GND !== GND) {
    throw new Error(
      "codec-path.ts: codecSupBlock() no longer has ports PF_TRIP and GND on nets of those names; CR-SEED-PF-TRIP ties " +
        "PF_TRIP to GND by renaming that net, so re-read codec-sup.ts and restate the tie. Not defaulted: a guessed net would float Q_PFR's gate",
    )
  }
  const onGround = (pins: Readonly<Record<string, Connection>>): Record<string, Connection> =>
    Object.fromEntries(Object.entries(pins).map(([pin, c]) => [pin, c.kind === "net" && c.net === "PF_TRIP" ? { kind: "net", net: GND } : c]))
  const { PF_TRIP: _dropped, ...ports } = network.ports
  return {
    ...network,
    ports,
    components: network.components.map((c) => ({ ...c, pins: onGround(c.pins), units: c.units.map((u) => ({ ...u, pins: onGround(u.pins) })) })),
  }
}

/** One codec-path block as a board includes it: its prefix, its footprinted network, and its port bindings. */
export interface CodecPathPart {
  readonly prefix: string
  readonly network: Network
  readonly bindings: Readonly<Record<string, string>>
}

/**
 * The codec path's six blocks, each to be `include()`d directly by a board: include() refuses a network that
 * itself holds blocks, so the board (Task 10) includes these rather than `codecPathBlock()`.
 */
export function codecPathParts(): readonly CodecPathPart[] {
  const reused = CODEC_PATH_REUSED.map(({ prefix, build, footprints }) => {
    const built = withFootprints(build(), footprints)
    return { prefix, network: prefix === "codec_sup" ? withPfTripOnGround(built) : built }
  })
  const own = [
    { prefix: "supply", network: withFootprints(supplyBlock(), SUPPLY_FOOTPRINTS) },
    { prefix: "diff", network: withFootprints(diffBlock(), DIFF_FOOTPRINTS) },
  ]
  return [...reused, ...own].map(({ prefix, network }) => ({ prefix, network, bindings: bindings(network) }))
}

export function codecPathBlock(): Network {
  const builder = circuit()
  for (const { prefix, network, bindings: bound } of codecPathParts()) builder.include(prefix, network, bound)
  for (const p of PORTS) builder.port(p, p)
  return builder.done()
}
