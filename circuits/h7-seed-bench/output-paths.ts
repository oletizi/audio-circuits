/**
 * The analysis networks and level paths for the h7 Seed bench board's audio output (h7 Seed prototype plan, Task 8): the
 * output block as `audioOutBlock()` builds it, each selector's shunt set, and around it only what the codec side
 * presents and the jack's load. Networks for `levels.ts` and `nodal.ts` to solve, not board parts: nothing added here
 * is on the board. Ruling CR-SEED-AUDIO-OUT in docs/h7-seed-prototype/decisions.md.
 *
 * - The jack's load: 10 kOhm on FX_OUT_x, the load analog.md section 7.2 states the output level into (the K_BYP_OUT NO
 *   contact between FX_OUT_x and the jack, at most 100 mOhm, bypass-relay.md:122, is not modelled).
 * - The Seed Rev5's output network (SCH-R5 sheet 4, DS105 p. 15 "Schematic 4 of 4", read from its 105 ppi raster):
 *   CODEC_LOUT, C54 2.2 uF, a node with R29 47 kOhm to AGND, R30 100 Ohm to AUDIO_OUT_L (pin 18); C55, R28 and R31
 *   for R. The WM8731's line output is taken as an ideal source at SEED_CODEC_LOUT_x: its data sheet (Rev 4.0 p. 8)
 *   states the line output into 10 kOhm and 50 pF and gives no output resistance.
 * - Rev7: unpublished (contract S-11). The path drives the header itself, and the level there is a provisional figure:
 *   the PCM3060's single-ended full scale (`CODEC_PATHS["seed-rev7"]`) times Rev5's codec-to-header gain +/-1 dB, as
 *   CR-SEED-REV7-PROVISIONAL bounds the input side.
 * - The board codec (board-codec configuration): the full design's difference amplifiers (`diffBlock`, as Task 6 built
 *   them), their VOUTx+ legs driven and each VOUTx- leg driven in antiphase by an analysis inverter (two 10 kOhm and an
 *   ideal op-amp), so the DAC's differential output, SLAS533B p. 4's 1.6 VCC, is half on each leg.
 */
import { circuit } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { capacitor, resistor, singleOpamp } from "../h7-platform/pedal/build.ts"
import { AUDIO_OUT_PORTS, VBIAS_OUT_DIVIDER, audioOutBlock, audioOutNets } from "./blocks/audio-out.ts"
import { diffBlock } from "./blocks/codec-path.ts"
import type { Channel } from "./input-paths.ts"
import { CODEC_PATHS } from "./levels.ts"
import type { CodecPathKey, Figure, LevelPath } from "./levels.ts"
import { stageGain } from "./nodal.ts"
import { PCM3060_INPUT_CURRENT_MAX_A } from "./overdrive.ts"
import { fittedNetwork } from "./population.ts"
import type { Configuration, PopulationManifest } from "./population.ts"
import { TLC2272, VA_RESISTORS, vaProtoMax } from "./supplies.ts"

const CHANNELS: readonly Channel[] = ["L", "R"]

/** analog.md:203 (section 7.2): 7.59 Vp-p into 10 kOhm at the jack, from full scale (AN-D1; the analog-interface table, :84). */
export const JACK_OUTPUT_VPP: { readonly status: "verified"; readonly value: number; readonly source: string } = {
  status: "verified", value: 7.59, source: "analog.md:203 (section 7.2, 7.59 Vp-p into 10 kOhm); analog.md:84 (the analog-interface table)",
}

/** The load the output level is stated into (analog.md:203). */
export const JACK_LOAD_OHMS = 10e3

/** What the Seed side of the analysis network carries: Rev5's published output network, or nothing (the header driven). */
export type OutputSeedLoad = "seed-rev5" | "none"

/** The WM8731's line output in the Rev5 analysis network: the driven source net. */
export function seedCodecOutPin(x: Channel): string {
  return `SEED_CODEC_LOUT_${x}`
}

const MANIFEST: PopulationManifest = {
  notFitted: { "seed-default": [], "board-codec": [] },
  alternatives: [],
  choices: { "seed-default": {}, "board-codec": {} },
  selectors: {
    "seed-default": [{ header: "sel_out_l", side: "seed" }, { header: "sel_out_r", side: "seed" }],
    "board-codec": [{ header: "sel_out_l", side: "codec" }, { header: "sel_out_r", side: "codec" }],
  },
  usbLinks: { "seed-default": "off", "board-codec": "off" },
}

const ANALYSIS = "analysis part, not a board part (output-paths.ts header)"
const SCH_R5 = "SCH-R5 sheet 4 (DS105 p. 15, Schematic 4 of 4)"

function rev5Network(x: Channel): Component[] {
  const lc = x.toLowerCase()
  const node = `SEED_OUT_NODE_${x}`
  const [c, r1, r2] = x === "L" ? ["C54", "R29", "R30"] : ["C55", "R28", "R31"]
  return [
    capacitor(`seed_cout_${lc}`, "2.2u", seedCodecOutPin(x), node, {}, `${ANALYSIS}: ${SCH_R5}, ${c} 2.2 uF`),
    resistor(`seed_rbleed_${lc}`, "47k", node, "GND", {}, `${ANALYSIS}: ${SCH_R5}, ${r1} 47 kOhm to AGND`),
    resistor(`seed_rout_${lc}`, "100", node, audioOutNets(x).header, {}, `${ANALYSIS}: ${SCH_R5}, ${r2} 100 Ohm to AUDIO_OUT_${x}`),
  ]
}

/** A unity inverter driving VOUTx- in antiphase to VOUTx+: the DAC's differential output, half on each leg. */
function dacInverter(x: Channel): Component[] {
  const lc = x.toLowerCase()
  const mid = `DAC_INV_${x}`
  return [
    resistor(`dac_ri_${lc}`, "10k", `VOUT${x}+`, mid, {}, `${ANALYSIS}: the DAC's antiphase leg`),
    resistor(`dac_rf_${lc}`, "10k", mid, `VOUT${x}-`, {}, `${ANALYSIS}: the DAC's antiphase leg`),
    singleOpamp(`dac_inv_${lc}`, { "in+": "GND", "in-": mid, out: `VOUT${x}-` }, { "v+": "VA_PROTO", "v-": "GND" }, {}, `${ANALYSIS}: the DAC's antiphase leg`),
  ]
}

/** The analysis network for one configuration: the output block, its shunts set, the codec side and the jack loads. */
export function outputAnalysis(config: Configuration, load: OutputSeedLoad): Network {
  const b = circuit()
  for (const c of audioOutBlock().components) b.add(c)
  const ports = new Set(AUDIO_OUT_PORTS)
  for (const x of CHANNELS) {
    b.add(resistor(`jack_load_${x.toLowerCase()}`, JACK_LOAD_OHMS, audioOutNets(x).fx, "GND", {}, `${ANALYSIS}: ${JACK_OUTPUT_VPP.source}`))
    if (load === "seed-rev5") {
      for (const c of rev5Network(x)) b.add(c)
      // The analysis source: the net the WM8731's line output drives, a port so the one-pin net is declared.
      ports.add(seedCodecOutPin(x))
    }
  }
  if (config === "board-codec") {
    const diff = diffBlock()
    b.include("diff", diff, Object.fromEntries(Object.keys(diff.ports).map((p) => [p, p])))
    for (const x of CHANNELS) for (const c of dacInverter(x)) b.add(c)
  }
  for (const p of ports) b.port(p, p)
  return fittedNetwork(b.done(), MANIFEST, config)
}

/** Rev5's gain from the WM8731's line output to the header at 1 kHz, into this board's level stage. */
export function rev5CodecToHeaderGain(): number {
  return stageGain(outputAnalysis("seed-default", "seed-rev5"), seedCodecOutPin("L"), audioOutNets("L").header, 0.5)
}

const REV7_GAIN_MARGIN_DB = 1
const REV7_SETTLE =
  "bring-up on a Rev7 Seed (Task 12): the 1 kHz level at pin 18/19 with the Seed's codec at full scale, unloaded and into this board's level stage; " +
  "or an Electrosmith statement of Rev7's output network"

function rev7SourceVpp(): Figure {
  const out = CODEC_PATHS["seed-rev7"].outFullScaleVpp
  if (out.status !== "provisional") {
    throw new Error("output-paths: Rev7's output full scale is expected to be provisional (CR-SEED-REV7-PROVISIONAL); if it is now verified, rebuild this figure from it")
  }
  const g = rev5CodecToHeaderGain()
  return {
    status: "provisional",
    low: out.low * g * 10 ** (-REV7_GAIN_MARGIN_DB / 20),
    high: out.high * g * 10 ** (REV7_GAIN_MARGIN_DB / 20),
    basis: `${out.basis}; times Rev5's codec-to-header gain (${g.toFixed(4)}, ${SCH_R5}) +/-1 dB, Rev7's output network being unpublished (CR-SEED-REV7-PROVISIONAL)`,
    settledBy: `${REV7_SETTLE}; ${out.settledBy}`,
  }
}

const UNITY: Figure = { status: "verified", value: 1, source: "the jack is FX_OUT_x through the K_BYP_OUT NO contact (bypass-relay.md section 2.1), not modelled" }

/** The codec-to-jack output path for one codec and channel. */
export function outputPath(codec: CodecPathKey, x: Channel): LevelPath {
  const fx = audioOutNets(x).fx
  if (codec === "seed-rev5") {
    return {
      name: `output ${codec} ${x}`, network: outputAnalysis("seed-default", "seed-rev5"), from: seedCodecOutPin(x), to: fx,
      sourceVpp: CODEC_PATHS["seed-rev5"].outFullScaleVpp, beyondGain: UNITY, targetVpp: JACK_OUTPUT_VPP,
    }
  }
  if (codec === "seed-rev7") {
    return {
      name: `output ${codec} ${x}`, network: outputAnalysis("seed-default", "none"), from: audioOutNets(x).header, to: fx,
      sourceVpp: rev7SourceVpp(), beyondGain: UNITY, targetVpp: JACK_OUTPUT_VPP,
    }
  }
  const diff = CODEC_PATHS.board.outFullScaleVpp
  if (diff.status !== "verified") throw new Error("output-paths: the board codec's output full scale is expected to be verified (levels.ts)")
  return {
    name: `output ${codec} ${x}`, network: outputAnalysis("board-codec", "none"), from: `VOUT${x}+`, to: fx,
    sourceVpp: { status: "verified", value: diff.value / 2, source: `${diff.source}; half on each leg, the analysis inverter driving VOUT${x}- in antiphase` },
    beyondGain: UNITY, targetVpp: JACK_OUTPUT_VPP,
  }
}

/**
 * The common output follower's guaranteed swing on VA_PROTO = `va`, about VBIAS_OUT (CR-SEED-AUDIO-OUT): up to the
 * lower of the input's VDD+ - 1.5 V (SLOS190H p. 5) and the output's -1 mA row (p. 8), down to the output's 500 uA row,
 * with VBIAS_OUT spread by its two 1 % resistors and the TLC2272A's offset. `stageHeadroom` (`supplies.ts`) is the
 * same method for a stage centred on VMID_PROTO.
 */
export function biasedFollowerVpp(va: number): number {
  const tol = VA_RESISTORS.tolerance.value
  const { topOhms, bottomOhms } = VBIAS_OUT_DIVIDER
  const ratio = (top: number, bottom: number) => bottom / (top + bottom)
  const vbHi = va * ratio(topOhms * (1 - tol), bottomOhms * (1 + tol)) + TLC2272.vioMax.value
  const vbLo = va * ratio(topOhms * (1 + tol), bottomOhms * (1 - tol)) - TLC2272.vioMax.value
  const up = va - Math.max(TLC2272.vicrBelowTop.value, TLC2272.vohDrop1mA.value) - vbHi
  const down = vbLo - TLC2272.volRise500uA.value
  return 2 * Math.min(up, down)
}

/**
 * The largest step the power-down pop can put on the jack on this board (CR-SEED-BYPASS): C_DC holds the follower's
 * DC, VBIAS_OUT, against the jack's 0 V; when the follower's output collapses to 0 V that whole voltage steps onto
 * FX_OUT_x, and with no power-fail release nothing opens the relay first. Taken at VBIAS_OUT's highest for VA_PROTO =
 * `va`: the divider's 1 % resistors at their limits, plus the TLC2272A's offset. An upper bound: the full design's
 * time-domain figure (4.10 V into 10 kOhm from a 4.27 V mid-rail, analog.md:233) comes in under its own DC level.
 */
export function powerDownStepV(va: number): number {
  const tol = VA_RESISTORS.tolerance.value
  const { topOhms, bottomOhms } = VBIAS_OUT_DIVIDER
  const b = bottomOhms * (1 + tol)
  return (va * b) / (topOhms * (1 - tol) + b) + TLC2272.vioMax.value
}

export interface SeedOutPinBound {
  readonly amps: number
  readonly seriesOhms: number
  /** The rating it is compared with, or null where the data sheet states none. */
  readonly ratingA: number | null
  readonly detail: string
}

function rOlin(): number {
  const p = audioOutBlock().components.find((c) => c.id === "r_olin_l")?.parameters
  if (p === undefined || !("ohms" in p)) {
    throw new Error("output-paths: audioOutBlock has no r_olin_l resistor; the bound is R_OLIN's, so it is not defaulted (blocks/audio-out.ts)")
  }
  return p.ohms
}

/**
 * The largest current our side can put into the Seed's output pin (CR-SEED-SEED-OUT-COUPLING). C_SO settles to
 * VMID_PROTO less the pin's DC; when the level stage's inverting node leaves VMID_PROTO (power-down, when every rail
 * collapses to 0 V, or the stage unpowered), that step reaches the pin through C_SO, and only R_OLIN limits it, with the
 * pin taken as held at its rail. VMID_PROTO's highest is VA_PROTO's maximum through the 1 % divider.
 */
export function seedOutPinCurrent(codec: "seed-rev5" | "seed-rev7"): SeedOutPinBound {
  const r = rOlin()
  const step = (vaProtoMax() * (1 + VA_RESISTORS.tolerance.value)) / 2
  const amps = step / r
  const ratingA = codec === "seed-rev7" ? PCM3060_INPUT_CURRENT_MAX_A : null
  return {
    amps, seriesOhms: r, ratingA,
    detail: `${codec}: ${(amps * 1e3).toFixed(3)} mA for a ${step.toFixed(2)} V step through R_OLIN ${r} Ohm; ` +
      (ratingA === null ? "the WM8731 data sheet rates no pin current" : `against the PCM3060's +/-${ratingA * 1e3} mA (SLAS533B p. 2, any pin except supplies)`),
  }
}
