/** Colours and styles for ./front-row-moved.ts, matching ../seed-vs-hung-boards/ where the same thing is drawn. */
import type { Pt, Style } from "../pot-legs-at-seed/svg.ts"

export type Map2 = (a: number, b: number) => Pt

export const STYLE = {
  seed: "#2f7d3a",
  hungInk: "#3b5775",
  red: "#c62828",
  pad: "#b07a1a",
  ghost: "#9a9a9a",
  front: "#6a3d9a",
  rear: "#8a5a2b",
  /** A pot leg standing inside another pot's can: a collision, marked apart from the copper figures (red). */
  clash: "#d1007a",
  hung: { stroke: "#3b5775", width: 1.6, fill: "#9fb6d1", opacity: 0.35 } satisfies Style,
  socket: { stroke: "#555555", width: 1, fill: "#cfcfcf", opacity: 0.9 } satisfies Style,
} as const
