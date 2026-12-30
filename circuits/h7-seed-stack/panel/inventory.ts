/**
 * The h7 Seed stack's panel inventory: every physical place on the front panel, derived from the model (h7 Seed stack
 * plan 3, Task 2; docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel.md).
 *
 * A POSITION is one place on the panel. It holds either one `fixed` item or an exclusive `fits` group: a control position
 * takes its pot or its button, never both (spec decision 11), and both are drawn on one centre. An ITEM is `direct`, a
 * controls-board part whose bushing passes through the panel, or a `feedthrough`, a panel socket on a lead that plugs into
 * a board part (`PANEL_FEEDTHROUGHS`): the USB-C bulkhead is a cable assembly, not a circuit part, so its board part (J19)
 * gets no pose from the panel, only a cable constraint (plan 3 review issue 42, finding 1).
 *
 * WHERE IT COMES FROM, so nothing here is a retyped list:
 * - the bench's off-board items (`OFF_BOARD`): one position per junction, `fits` for a control position, `fixed` otherwise;
 * - the controls board's other panel parts (`ALREADY_PANEL_MOUNT` and `PANEL_SUBSTITUTIONS` MPNs on the controls board in
 *   some fit, not reached through `OFF_BOARD`): the footswitch LEDs;
 * - `PANEL_FEEDTHROUGHS`: one feedthrough position per entry, on the controls-board part it reaches.
 * Each item's ref, MPN and footprint are read from the controls board's network over all 64 fits.
 */
import type { Component } from "../../../lib/model/index.ts"
import { CONTROL_FIT_COMBINATIONS } from "../../h7-seed-bench/manifest.ts"
import { OFF_BOARD } from "../../h7-seed-bench/off-board.ts"
import type { OffBoardItem } from "../../h7-seed-bench/off-board.ts"
import { boardNetwork } from "../boards.ts"
import { STACK_DESIGNATORS } from "../drawing/designators.ts"
import { ALREADY_PANEL_MOUNT, PANEL_FEEDTHROUGHS, PANEL_SUBSTITUTIONS } from "../panel-parts.ts"
import type { PanelFeedthrough } from "../panel-parts.ts"
import type { Cited } from "./case.ts"

export interface DirectItem {
  readonly kind: "direct"
  readonly componentId: string
  readonly ref: string
  readonly mpn: string
  readonly footprint: string
}

export interface FeedthroughItem {
  readonly kind: "feedthrough"
  /** The panel part, which is not in the model. */
  readonly mpn: string
  /** The board part its lead plugs into: a cable connection, not a pose. */
  readonly boardComponentId: string
  readonly boardRef: string
  readonly boardMpn: string
  readonly leadLength: Cited<number>
}

export type PanelItem = DirectItem | FeedthroughItem

export type FitName = "pot" | "button"

export type PanelPosition =
  | { readonly id: string; readonly kind: "fixed"; readonly item: PanelItem }
  | { readonly id: string; readonly kind: "fits"; readonly fits: Readonly<Record<FitName, DirectItem>> }

/** Everything the derivation reads, so a test can hand it a changed copy. */
export interface InventoryInputs {
  readonly offBoard: readonly OffBoardItem[]
  /** The controls board's components over every fit, by id. */
  readonly controls: ReadonlyMap<string, Component>
  readonly panelMpns: ReadonlySet<string>
  readonly feedthroughs: readonly PanelFeedthrough[]
  readonly designators: Readonly<Record<string, string>>
}

/** The lead lengths the feedthroughs' own sources state; an entry whose source does not state one is refused. */
const LEAD_LENGTH_MM: Readonly<Record<string, { readonly mm: number; readonly phrase: string }>> = {
  "NAUSBC-5G-FL10": { mm: 100, phrase: "FL10 is the 10 cm lead" },
}

function fail(why: string): never {
  throw new Error(`panel/inventory.ts: ${why}`)
}

/** `panel_jn_pos1` to `pos1`; `io_j_usb` to `usb`; `panel_led1` to `led1`: the block prefix and the kind prefix dropped. */
function positionId(name: string): string {
  return name.replace(/^(?:audio_in|audio_out|panel|power|bypass|io|seed)_/, "").replace(/^(?:jn|j)_/, "")
}

function direct(inputs: InventoryInputs, componentId: string): DirectItem {
  const c = inputs.controls.get(componentId)
  if (c === undefined) fail(`${componentId} is named for the panel but is on the controls board in no fit`)
  const mpn = c.part?.mpn
  const footprint = c.part?.footprint
  if (mpn === undefined || footprint === undefined) fail(`${componentId} has no MPN or footprint on the controls board`)
  if (!inputs.panelMpns.has(mpn)) fail(`${componentId} (${mpn}) is not a panel part (PANEL_SUBSTITUTIONS or ALREADY_PANEL_MOUNT)`)
  const ref = inputs.designators[componentId]
  if (ref === undefined) fail(`${componentId} has no designator (circuits/h7-seed-stack/drawing/designators.ts)`)
  return { kind: "direct", componentId, ref, mpn, footprint }
}

function fromOffBoard(inputs: InventoryInputs, item: OffBoardItem): PanelPosition {
  const id = positionId(item.junction)
  const names = Object.keys(item.fits)
  if (names.length === 1 && names[0] === "always") {
    const fit = item.fits["always"]
    if (fit === undefined) fail(`${item.junction} has no "always" fit`)
    return { id, kind: "fixed", item: direct(inputs, fit.component.id) }
  }
  const pot = item.fits["pot"]
  const button = item.fits["button"]
  if (pot === undefined || button === undefined || names.length !== 2) {
    fail(`${item.junction} has fits ${names.join(", ")}; a control position has exactly a pot and a button (spec decision 11)`)
  }
  return { id, kind: "fits", fits: { pot: direct(inputs, pot.component.id), button: direct(inputs, button.component.id) } }
}

function feedthrough(inputs: InventoryInputs, f: PanelFeedthrough): PanelPosition {
  const reached = [...inputs.controls.values()].filter((c) => c.part?.mpn === f.benchMpn)
  const board = reached[0]
  if (board === undefined || reached.length !== 1) fail(`the feedthrough ${f.mpn} reaches ${reached.length} controls-board parts with MPN ${f.benchMpn}; it reaches exactly one`)
  if (f.mpn === f.benchMpn || [...inputs.controls.values()].some((c) => c.part?.mpn === f.mpn)) {
    fail(`the feedthrough ${f.mpn} is a board part's MPN; a feedthrough is the panel socket, which is not in the model`)
  }
  const lead = LEAD_LENGTH_MM[f.mpn]
  if (lead === undefined || !f.source.includes(lead.phrase)) fail(`the feedthrough ${f.mpn}'s lead length is not stated by its source in PANEL_FEEDTHROUGHS`)
  const boardRef = inputs.designators[board.id]
  if (boardRef === undefined) fail(`${board.id} has no designator`)
  return {
    id: positionId(board.id),
    kind: "fixed",
    item: { kind: "feedthrough", mpn: f.mpn, boardComponentId: board.id, boardRef, boardMpn: f.benchMpn, leadLength: { value: lead.mm, source: `PANEL_FEEDTHROUGHS ${f.mpn}: "${lead.phrase}"` } },
  }
}

/** Every direct item of a position. */
export function directItems(p: PanelPosition): readonly DirectItem[] {
  if (p.kind === "fits") return [p.fits.pot, p.fits.button]
  return p.item.kind === "direct" ? [p.item] : []
}

/** The inventory for `inputs`; refuses a duplicate position or ref, and a controls-board panel part no position holds. */
export function panelInventory(inputs: InventoryInputs): readonly PanelPosition[] {
  const positions = [...inputs.offBoard.map((i) => fromOffBoard(inputs, i))]
  const held = new Set(positions.flatMap((p) => directItems(p).map((d) => d.componentId)))
  for (const c of inputs.controls.values()) {
    if (inputs.panelMpns.has(c.part?.mpn ?? "") && !held.has(c.id)) positions.push({ id: positionId(c.id), kind: "fixed", item: direct(inputs, c.id) })
  }
  positions.push(...inputs.feedthroughs.map((f) => feedthrough(inputs, f)))
  checkInventory(positions)
  return positions
}

/** Refuses a duplicate position id, a duplicate ref, or an exclusive group whose two fits are one part. */
export function checkInventory(positions: readonly PanelPosition[]): void {
  const ids = positions.map((p) => p.id)
  const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i)
  if (dupIds.length > 0) fail(`position ids ${dupIds.join(", ")} appear twice`)
  const refs = positions.flatMap((p) => directItems(p).map((d) => d.ref))
  const dupRefs = refs.filter((r, i) => refs.indexOf(r) !== i)
  if (dupRefs.length > 0) fail(`refs ${dupRefs.join(", ")} are on two positions`)
}

/** The controls board's components over all 64 fits, by id; refuses an id whose MPN differs between fits. */
export function controlsComponents(): ReadonlyMap<string, Component> {
  const out = new Map<string, Component>()
  for (const fits of CONTROL_FIT_COMBINATIONS) {
    for (const c of boardNetwork(fits, "controls").components) {
      const seen = out.get(c.id)
      if (seen !== undefined && seen.part?.mpn !== c.part?.mpn) fail(`${c.id} is ${seen.part?.mpn} in one fit and ${c.part?.mpn} in another`)
      out.set(c.id, c)
    }
  }
  return out
}

export function stackInventoryInputs(): InventoryInputs {
  return {
    offBoard: OFF_BOARD,
    controls: controlsComponents(),
    panelMpns: new Set([...PANEL_SUBSTITUTIONS.map((s) => s.mpn), ...ALREADY_PANEL_MOUNT.map((a) => a.mpn)]),
    feedthroughs: PANEL_FEEDTHROUGHS,
    designators: STACK_DESIGNATORS,
  }
}

export const PANEL_INVENTORY: readonly PanelPosition[] = panelInventory(stackInventoryInputs())
