/**
 * The closed vocabulary of roles a passive position can take, each with the floor it
 * puts under every part fitted there. Spec section 2 of
 * docs/superpowers/specs/2026-12-27-part-selection-design.md is the source of the table.
 *
 * A role is a floor, not the whole requirement: a position may add constraints of its own
 * (tools/bom/requirements.ts), and its requirement is the intersection.
 */
import { CLASS_2, DIELECTRIC_LIST } from "./catalog.ts"
import type { Dielectric } from "./catalog.ts"

export type Role = "audio-precision" | "audio-coupling" | "supply" | "control" | "precision-reference"

export const ROLE_LIST: readonly Role[] = [
  "audio-precision", "audio-coupling", "supply", "control", "precision-reference",
]

export interface RoleRequirement {
  readonly capacitor: {
    readonly dielectrics: readonly Dielectric[]
    readonly maxTolerancePercent: number
  }
  /** Absent means the role puts no bound on a resistor's tolerance. */
  readonly resistorMaxTolerancePercent?: number
  /** What the role protects, in one sentence. */
  readonly protects: string
}

const NON_CLASS_2: readonly Dielectric[] = DIELECTRIC_LIST.filter((dielectric) => !CLASS_2.has(dielectric))
const PRECISION_CAPACITOR = { dielectrics: ["C0G", "film"] as const, maxTolerancePercent: 5 }

export const ROLES: Readonly<Record<Role, RoleRequirement>> = {
  "audio-precision": {
    capacitor: PRECISION_CAPACITOR,
    resistorMaxTolerancePercent: 1,
    protects:
      "Filter corners, EQ curves, gain and oscillator timing in the audio path: a drifting or " +
      "voltage-dependent value moves the response and adds distortion.",
  },
  "audio-coupling": {
    capacitor: { dielectrics: NON_CLASS_2, maxTolerancePercent: 100 },
    resistorMaxTolerancePercent: 5,
    protects:
      "Coupling and DC blocking in the audio path: class-2 ceramics change capacitance with signal " +
      "voltage and add distortion, so they are excluded. The capacitor tolerance bound is written " +
      "as 100 because the spec's table states no tolerance for this role: a coupling value sets only a " +
      "low-frequency corner well below the audio band.",
  },
  supply: {
    capacitor: { dielectrics: DIELECTRIC_LIST, maxTolerancePercent: 20 },
    resistorMaxTolerancePercent: 5,
    protects:
      "Decoupling, bulk and smoothing on a rail: any dielectric serves. The spec's resistor cell " +
      "reads 'n/a or <= 5 %' and is written as the looser-to-state bound, 5.",
  },
  control: {
    capacitor: { dielectrics: DIELECTRIC_LIST, maxTolerancePercent: 20 },
    resistorMaxTolerancePercent: 5,
    protects:
      "Expression input, pull-ups, LED current, sensing, slow signals and debounce: values here set " +
      "thresholds and currents, not the audio response.",
  },
  "precision-reference": {
    capacitor: PRECISION_CAPACITOR,
    resistorMaxTolerancePercent: 1,
    protects:
      "Voltage references and dividers whose ratio sets a threshold the circuit depends on: " +
      "capacitors as audio-precision, resistors tight enough to hold the ratio.",
  },
}
