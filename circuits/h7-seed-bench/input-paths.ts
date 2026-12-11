/**
 * The analysis networks and level paths for the h7 Seed bench board's audio input (h7 Seed prototype plan, Task 7):
 * the input block as `audioInBlock()` builds it, with each selector's shunt set, and around it only what the codec
 * side presents. These are networks for `levels.ts` and `nodal.ts` to solve, not board parts: the loads below are
 * each codec's input as its source states it, and none is on the board.
 *
 * - The Seed's input, at SEED_AUDIO_IN_x:
 *   - Rev5 (SCH-R5 sheet 4, DS105 p. 15): R24 0R, C35 DNI, C33 2.2 uF into the WM8731's LLINEIN, whose input
 *     resistance is 20 kOhm minimum at 0 dB gain (WM8731 Rev 4.0 p. 7), returned to its VMID, decoupled to AGND
 *     (AC ground at 1 kHz).
 *   - Rev7: unpublished (contract S-11). A resistance straight to AC ground at the pin, at either end of
 *     `REV7_INPUT_OHMS`: the PCM3060's 10 kOhm typical input impedance (SLAS533B p. 3) over the 7-13 kOhm spread the
 *     full design takes for it (analog.md:190), with nothing between, which draws more than any network that adds
 *     series impedance. A provisional stand-in (CR-SEED-REV7-PROVISIONAL) for the op-amp load and C_SEED's corner,
 *     never a gain figure: the gain beyond the header is `CODEC_PATHS["seed-rev7"].headerToCodecGain`. A coupling
 *     capacitor of Rev7's own, if it has one, adds a corner this cannot bound.
 * - The board codec's path (its ADC drivers on the selectors' codec side) is not on this board (the owner's G343;
 *   CR-BENCH-G343), so there is no board-codec input path; the analysis has the Seed side only.
 */
import { circuit } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { capacitor, resistor } from "../h7-platform/pedal/build.ts"
import { audioInBlock, audioInNets, AUDIO_IN_PORTS } from "./blocks/audio-in.ts"
import { CODEC_PATHS, JACK_FULL_SCALE_VPP } from "./levels.ts"
import type { CodecPathKey, LevelPath } from "./levels.ts"
import { fittedNetwork } from "./population.ts"
import type { PopulationManifest } from "./population.ts"

export const INPUT_CHANNELS = ["L", "R"] as const
export type Channel = (typeof INPUT_CHANNELS)[number]
export type SeedLoad = "seed-rev5" | "seed-rev7-low" | "seed-rev7-high"

/** Rev7's input stand-in, ohms: analog.md:190's 7-13 kOhm spread of the PCM3060's 10 kOhm typical (SLAS533B p. 3). */
export const REV7_INPUT_OHMS = { low: 7e3, high: 13e3 } as const

/** The net that is the codec chip's input pin in the analysis network for `load`. */
export function seedCodecPin(load: SeedLoad, x: Channel): string {
  return load === "seed-rev5" ? `SEED_CODEC_LIN_${x}` : audioInNets(x).header
}

/** Only the selectors: everything in an analysis network is fitted. */
const MANIFEST: PopulationManifest = {
  notFitted: { "seed-default": [] },
  alternatives: [],
  choices: { "seed-default": {} },
  selectors: { "seed-default": [{ header: "sel_in_l", side: "seed" }, { header: "sel_in_r", side: "seed" }] },
  usbLinks: { "seed-default": "off" },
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
  const ohms = load === "seed-rev7-low" ? REV7_INPUT_OHMS.low : REV7_INPUT_OHMS.high
  return [resistor(`seed_rin_${lc}`, ohms, header, "GND", {}, `${ANALYSIS}: SLAS533B p. 3 / analog.md:190, ${ohms} Ohm, nothing between (CR-SEED-REV7-PROVISIONAL)`)]
}

/** The analysis network: the input block, its shunts on the Seed side, and the Seed's load. */
export function inputAnalysis(load: SeedLoad): Network {
  const b = circuit()
  for (const c of audioInBlock().components) b.add(c)
  for (const x of INPUT_CHANNELS) for (const c of seedLoad(load, x)) b.add(c)
  for (const p of AUDIO_IN_PORTS) b.port(p, p)
  return fittedNetwork(b.done(), MANIFEST, "seed-default")
}

/** The selector centre's net once its shunt is set: `fittedNetwork` names the joined net after the Seed side. */
export function commonNet(x: Channel): string {
  return audioInNets(x).seedSide
}

/** The jack-to-codec input path for one codec and channel. */
export function inputPath(codec: CodecPathKey, x: Channel): LevelPath {
  const figures = CODEC_PATHS[codec]
  return {
    name: `input ${codec} ${x}`,
    network: inputAnalysis(codec === "seed-rev5" ? "seed-rev5" : "seed-rev7-low"),
    from: `FX_IN_${x}`,
    to: audioInNets(x).header,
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
