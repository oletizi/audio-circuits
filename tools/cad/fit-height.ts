/**
 * What sets a face control's height, and the range its pins allow (owner, docs/known-gaps.md G355).
 *
 * The jacks in their side holes set the board's height off the face (boardPose, place.ts); nothing
 * lifts a part to meet the face. A pot or toggle soldered to the board may sit anywhere from SEATED
 * (a pot's 2.0 lugs on their shoulders, Alpha's seating plane; a toggle's body on the board) up to
 * where its narrow pin tip still passes through the board by the minimum protrusion, and never
 * above its mounting face meeting the face's inner surface. Its `gap` is the distance from its
 * mounting face to the face's inner surface when seated.
 *
 * The rows that depend on the board's height stack what sets it: the casting's floor and body
 * height (A-5165 M and L), Tayda's side-hole position, the jack's axis height (Neutrik
 * ST-NMJ6HCD2 8.14), the board's thickness, and the jacks' radial float in their 12.5 side holes,
 * which is not known (no ferrule shank or nose diameter is recorded), so it is a MISSING
 * contributor on every such row and none of them can pass while it is.
 */
import { datumCite, datumOf, faceParts, JACK, panelAt, r3, type BaseCtx, type Datum, type FacePart } from "./fit-checks.ts"
import { stack } from "./tolerance.ts"

/** The contributors that set the board's height off the face, and the one that is missing. */
export function heightStack(c: BaseCtx): { stack: string[]; missing: string[] } {
  const h = datumOf(JACK, "axis_height")
  if (typeof h !== "number") throw new Error(h.missing)
  return { stack: ["a5165-general-0.0", "a5165-general-0.0", "tayda-drill-position-side", `iso2768m:${h}`, `pcbway-board-thickness:${c.boardThk}`], missing: [jackFloat(c)] }
}

/** The jacks' radial float in their side holes, as a MISSING contributor naming why. */
export function jackFloat(c: BaseCtx): string {
  const shank = datumOf(JACK, "ferrule_shank_dia")
  if (typeof shank === "number") {
    throw new Error(`${JACK} now records ferrule_shank_dia (${shank}): the jacks' radial float in their side holes, (hole - shank) / 2, belongs in the board-height stack as a contributor; add it in tools/cad/fit-height.ts (heightStack) rather than leaving it named missing`)
  }
  const holes = [...new Set(c.a.pose.fits.map((f) => c.holes.find((h) => h.line === f.hole)?.dia))].join(", ")
  return `the jacks' radial float in their ${holes} side holes, which moves the board's height off the face: ${shank.missing}; the ferrule shank or nose diameter would settle it`
}

/** A face control mounted by its own hardware (a pot or a toggle; not an LED held in a bezel). */
export interface Control {
  readonly part: FacePart
  /** Mounting face above the seat, seated (pots: 10.7; toggles: epoxy + body, the bushing shoulder). */
  readonly seatHeight: number
  readonly seatNote: string
  /** The narrow pin length below the seat (pots: the 5 tail beyond the shoulder; toggles: the 3.96 lugs). */
  readonly pin: number
  readonly pinName: string
  readonly thread: number
  readonly nut: number
  readonly washer: number
  /** Mounting face to the face's inner surface, seated, nominal. */
  readonly gap: number
  /** thread - face wall - washer - nut: the most gap that still leaves the top washer and nut their thread. */
  readonly topRoom: number
  readonly minProtrusion: Datum
}

function need(model: string, name: string): number {
  const d = datumOf(model, name)
  if (typeof d !== "number") throw new Error(`${d.missing}; a face control's mounting height cannot be worked out without it`)
  return d
}

function seat(model: string): { h: number; note: string; pin: number; pinName: string } {
  const mf = datumOf(model, "mounting_face_height")
  if (typeof mf === "number") return { h: mf, note: `mounting face ${mf} above the seating plane (${datumCite(model, "mounting_face_height")})`, pin: need(model, "lead_len"), pinName: "lead_len" }
  const body = datumOf(model, "body_height")
  const epoxy = datumOf(model, "epoxy_thk")
  if (typeof body === "number" && typeof epoxy === "number") return { h: body + epoxy, note: `bushing shoulder ${r3(body + epoxy)} above the board (epoxy ${epoxy} + body ${body}, ${datumCite(model, "body_height")})`, pin: need(model, "lug_len"), pinName: "lug_len" }
  throw new Error(`${model}: neither mounting_face_height nor body_height + epoxy_thk is recorded, so where its mounting face sits off the board is not known (tools/cad/generated-parts.ts)`)
}

/** Every pot and toggle on the face, with what sets its height. LEDs, held in bezels, are not here. */
export function controls(c: BaseCtx): Control[] {
  return faceParts(c).filter((p) => panelAt(c, p.line) === undefined).map((p) => {
    const s = seat(p.model)
    const thread = need(p.model, "thread_len")
    const nut = need(p.model, "nut_thk")
    const washer = need(p.model, "washer_thk")
    return {
      part: p,
      seatHeight: s.h,
      seatNote: s.note,
      pin: s.pin,
      pinName: s.pinName,
      thread,
      nut,
      washer,
      gap: c.faceInnerZ - (c.faceSeatZ + s.h),
      topRoom: thread - c.spec.floor_mm - washer - nut,
      minProtrusion: datumOf(p.model, "min_pin_protrusion"),
    }
  })
}

/**
 * The lifts two nuts can be fitted at, nominal: the lower nut needs gap - lift >= nut, the top washer
 * and nut need gap - lift <= topRoom, and the lift is never below seated. The pins' own upper bound
 * (the tip still through the board by the minimum) is not in it, since the minimum is not recorded.
 * null when no lift does.
 */
export function twoNutLifts(k: Control): { lo: number; hi: number } | null {
  const lo = Math.max(0, k.gap - k.topRoom)
  const hi = k.gap - k.nut
  return hi < lo ? null : { lo, hi }
}

/**
 * The owner's preferred build (G355: *"if there is room to fit a lower nut to the pots with the pots'
 * end pins fitted all the way into the board, that's the easiest way manufacture the board"*): every
 * control seated, a nut below the face and a washer and nut on top. A board moved `d` farther from
 * the face (d > 0) widens every gap by d; this is the range of d in which every control has room
 * for its lower nut and thread for its top washer and nut, nominal. Collisions at the seated height
 * between two parts on the board, and the pins' protrusion seated, are the same at every board
 * height and are not in it.
 */
export function boardWindow(ks: readonly Control[]): { lo: number; hi: number; per: { ref: string; lo: number; hi: number }[] } {
  const per = ks.map((k) => ({ ref: k.part.ref, lo: k.nut - k.gap, hi: k.topRoom - k.gap }))
  return { lo: Math.max(...per.map((p) => p.lo)), hi: Math.min(...per.map((p) => p.hi)), per }
}

/** The height stack's known total, for stating a window's width against it. */
export function heightStackMm(c: BaseCtx, extra: readonly string[] = []): number {
  return stack([...heightStack(c).stack, ...extra]).mm
}
