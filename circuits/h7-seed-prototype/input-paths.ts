/**
 * The analysis networks and level paths for the Seed prototype's audio input (h7 Seed prototype plan, Task 7):
 * the input block as `audioInBlock()` builds it, with each selector's shunt set, and around it only what the codec
 * side presents. These are networks for `levels.ts` and `nodal.ts` to solve, not board parts: the loads below are
 * each codec's input as its source states it, and none is on the board.
 *
 * - The Seed's input, at SEED_AUDIO_IN_x:
 *   - Rev5 (SCH-R5 sheet 4, DS105 p. 15): R24 0R, C35 DNI, C33 2.2 uF into the WM8731's LLINEIN, whose input
 *     resistance is 20 kOhm minimum at 0 dB gain (WM8731 Rev 4.0 p. 7), returned to its VMID, decoupled to AGND
 *     (AC ground at 1 kHz).
 *   - Rev7: unpublished (contract S-11). For the op-amp load only, 10 kOhm straight to AC ground: the PCM3060's
 *     typical input impedance (SLAS533B p. 3) with nothing between, which draws more than any network that adds
 *     series impedance. A provisional stand-in (CR-SEED-REV7-PROVISIONAL), never a gain figure: the gain beyond the
 *     header is `CODEC_PATHS["seed-rev7"].headerToCodecGain`.
 * - The board codec (board-codec configuration only): the full design's ADC drivers, `adcDrvBlock()` unchanged,
 *   their inputs on CODEC_IN_x as `codec-path.ts` binds them, and the PCM3060's VINL/VINR loaded by its 10 kOhm
 *   typical input impedance (SLAS533B p. 3) to VCOM, AC ground.
 */
import { circuit } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { adcDrvBlock } from "../h7-platform/pedal/adc-drv.ts"
import { capacitor, resistor } from "../h7-platform/pedal/build.ts"
import { audioInBlock, audioInNets, AUDIO_IN_PORTS } from "./blocks/audio-in.ts"
import { CODEC_PATHS, JACK_FULL_SCALE_VPP } from "./levels.ts"
import type { CodecPathKey, LevelPath } from "./levels.ts"
import { fittedNetwork } from "./population.ts"
import type { Configuration, PopulationManifest } from "./population.ts"

export const INPUT_CHANNELS = ["L", "R"] as const
export type Channel = (typeof INPUT_CHANNELS)[number]
export type SeedLoad = "seed-rev5" | "seed-rev7"

/** Only the selectors: everything in an analysis network is fitted. */
const MANIFEST: PopulationManifest = {
  notFitted: { "seed-default": [], "board-codec": [] },
  alternatives: [],
  choices: { "seed-default": {}, "board-codec": {} },
  selectors: {
    "seed-default": [{ header: "sel_in_l", side: "seed" }, { header: "sel_in_r", side: "seed" }],
    "board-codec": [{ header: "sel_in_l", side: "codec" }, { header: "sel_in_r", side: "codec" }],
  },
  usbLinks: { "seed-default": "off", "board-codec": "off" },
}

const ANALYSIS = "analysis load, not a board part (input-paths.ts header)"

function seedLoad(load: SeedLoad, x: Channel): Component[] {
  const lc = x.toLowerCase()
  const header = audioInNets(x).header
  if (load === "seed-rev5") {
    const pin = `SEED_CODEC_LIN_${x}`
    return [
      capacitor(`seed_c33_${lc}`, "2.2u", header, pin, {}, `${ANALYSIS}: SCH-R5 sheet 4, C33 / C54 2.2 uF`),
      resistor(`seed_rinline_${lc}`, "20k", pin, "GND", {}, `${ANALYSIS}: WM8731 Rev 4.0 p. 7, RINLINE 20 kOhm minimum`),
    ]
  }
  return [resistor(`seed_rin_${lc}`, "10k", header, "GND", {}, `${ANALYSIS}: SLAS533B p. 3, 10 kOhm typical, nothing between (CR-SEED-REV7-PROVISIONAL)`)]
}

/** The analysis network for one configuration: the input block, its shunts set, and the codec side's loads. */
export function inputAnalysis(config: Configuration, load: SeedLoad): Network {
  const b = circuit()
  for (const c of audioInBlock().components) b.add(c)
  for (const x of INPUT_CHANNELS) for (const c of seedLoad(load, x)) b.add(c)
  const ports = new Set(AUDIO_IN_PORTS)
  if (config === "board-codec") {
    b.include("adc", adcDrvBlock(), { IN_FOLLOW_L: "CODEC_IN_L", IN_FOLLOW_R: "CODEC_IN_R", VINL: "VINL", VINR: "VINR", "5V_A": "5V_A", GND: "GND" })
    for (const x of INPUT_CHANNELS) {
      b.add(resistor(`codec_rin_${x.toLowerCase()}`, "10k", `VIN${x}`, "GND", {}, `${ANALYSIS}: SLAS533B p. 3, input impedance 10 kOhm typical, to VCOM`))
    }
    ports.add("5V_A")
  }
  for (const p of ports) b.port(p, p)
  return fittedNetwork(b.done(), MANIFEST, config)
}

/** The selector centre's net once its shunt is set: `fittedNetwork` names the joined net after the side. */
export function commonNet(config: Configuration, x: Channel): string {
  const n = audioInNets(x)
  return config === "seed-default" ? n.seedSide : n.codecSide
}

/** The jack-to-codec input path for one codec and channel. */
export function inputPath(codec: CodecPathKey, x: Channel): LevelPath {
  const figures = CODEC_PATHS[codec]
  const board = codec === "board"
  return {
    name: `input ${codec} ${x}`,
    network: board ? inputAnalysis("board-codec", "seed-rev5") : inputAnalysis("seed-default", codec),
    from: `FX_IN_${x}`,
    to: board ? `VIN${x}` : audioInNets(x).header,
    sourceVpp: JACK_FULL_SCALE_VPP,
    beyondGain: figures.headerToCodecGain,
    targetVpp: figures.inFullScaleVpp,
    pin: { biasV: figures.pinBiasV, absMax: figures.pinAbsMax },
  }
}

/** The network with every trimmer's resistance times `k`: its tolerance (Piher PT6 p. 1, +/-20 %). */
export function scaleTrimmers(network: Network, k: number): Network {
  return {
    ...network,
    components: network.components.map((c): Component => {
      const p = c.parameters
      return c.kind === "potentiometer" && "taper" in p ? { ...c, parameters: { ...p, ohms: p.ohms * k } } : c
    }),
  }
}
