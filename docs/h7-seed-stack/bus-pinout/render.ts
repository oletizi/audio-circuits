/**
 * Draws the h7 Seed stack's bus pinout (plan 1 Task 7) as `pinout.svg` and `pinout.png`, from
 * `circuits/h7-seed-stack/bus.ts` and `descriptions.ts` alone. Run: `bun docs/h7-seed-stack/bus-pinout/render.ts`.
 *
 * What is drawn: the header seen from the front of a board, as its two physical parts side by side (`BUS_HEADER_PARTS`:
 * G360's audio socket and digital socket), each titled with its role, each part's pins in two columns running down the
 * page (odd pins left, even pins right, the part's pin 1 at the top, drawn as a square), each pin a box holding its bus
 * number, with the net name and a plain-words line beside it. A pin box's fill is its net's class (`NET_CLASSES`); a
 * reserved pin is an empty dashed box marked spare. A black bar and a line of text mark the end of each part that faces
 * the other part (`facingEnd`). A key names the classes.
 *
 * The PNG is the SVG screenshotted by headless Chrome at the SVG's own size. Nothing here judges the drawing.
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import {
  AUDIO_DIRECTION, AUDIO_SUPPLIES, BUS_HEADER, BUS_HEADER_PARTS, BUS_PINS, NET_CLASSES, OWNER_ORDERING_WORDS, SWITCHED_CURRENT_SUPPLIES,
  busPinPlacement,
} from "../../../circuits/h7-seed-stack/bus.ts"
import { ESQ_BODY_LENGTH, MODULE_WIDTH, bodyGap, partSpacingColumns } from "../../../circuits/h7-seed-stack/layout/anchors.ts"
import { neighbourPins } from "../../../tools/stack/bus-rules.ts"
import type { BusLineClass } from "../../../tools/stack/bus-rules.ts"
import { NET_DESCRIPTIONS } from "./descriptions.ts"

const OUT_DIR = "docs/h7-seed-stack/bus-pinout"
const FONT = "font-family=\"Helvetica, Arial, sans-serif\""
const LABEL_W = 500
const BOX = 56
const BOX_GAP = 10
const ROW_H = 46
const PART_GAP = 60
const MARGIN = 30
/** The note under the title: one line each, 22 apart, from y 66. */
const NOTE_LINE_H = 22
const NOTE_LINES = 9
/** How far the key and the parts sit below where they sat with a one-line note. */
const NOTE_SHIFT = (NOTE_LINES - 1) * NOTE_LINE_H
const TOP = 260 + NOTE_SHIFT
/** The band above and below a part's pins where its facing end is marked. */
const FACE_H = 44
const PART_W = 2 * LABEL_W + 2 * BOX + BOX_GAP
const CHROME = "google-chrome"

interface ClassStyle {
  readonly fill: string
  readonly text: string
  readonly name: string
  readonly means: string
}
const CLASS_ORDER: readonly BusLineClass[] = ["ground", "supply", "audio", "switching", "slow"]
const CLASS_STYLES: Readonly<Record<BusLineClass, ClassStyle>> = {
  ground: { fill: "#333333", text: "#ffffff", name: "Ground", means: "the 0 V return" },
  supply: { fill: "#b8312f", text: "#ffffff", name: "Supply", means: "power rails and references" },
  audio: { fill: "#1f6fb5", text: "#ffffff", name: "Audio", means: "signal lines and their centre voltage" },
  switching: { fill: "#e08e0b", text: "#000000", name: "Switching", means: "relay drive, LEDs, MIDI, USB, spare Seed pins" },
  slow: { fill: "#2e8b57", text: "#ffffff", name: "Slow", means: "knobs, buttons, footswitches, sensing" },
}

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function descriptionOf(net: string): string {
  const d = NET_DESCRIPTIONS[net]
  if (d === undefined) {
    throw new Error(
      `pinout render: bus net "${net}" has no plain-words description; add one to NET_DESCRIPTIONS in ` +
        "docs/h7-seed-stack/bus-pinout/descriptions.ts, written from the net's pins in the model. Not defaulted: the owner reads that line",
    )
  }
  return d
}

function classOf(net: string): BusLineClass {
  const c = NET_CLASSES[net]
  if (c === undefined) {
    throw new Error(`pinout render: bus net "${net}" has no class in NET_CLASSES (circuits/h7-seed-stack/bus.ts); add it there`)
  }
  return c
}

/** One pin: its box, its number, and (net name, description) or the spare mark, on the side of the box away from the part's middle. */
function pinSvg(pin: number, net: string | null, boxX: number, y: number, side: "left" | "right", square: boolean): string {
  const rx = square ? 0 : 12
  const cy = y + ROW_H / 2
  const textX = side === "left" ? boxX - 12 : boxX + BOX + 12
  const anchor = side === "left" ? "end" : "start"
  if (net === null) {
    return (
      `<rect x="${boxX}" y="${y + 3}" width="${BOX}" height="${ROW_H - 6}" rx="${rx}" fill="#ffffff" stroke="#555555" stroke-width="2" stroke-dasharray="6 4"/>` +
      `<text class="pin" data-pin="${pin}" x="${boxX + BOX / 2}" y="${cy + 5}" text-anchor="middle" font-size="16" font-weight="bold" fill="#000000" ${FONT}>${pin}</text>` +
      `<text class="spare-mark" x="${textX}" y="${cy + 5}" text-anchor="${anchor}" font-size="16" font-style="italic" fill="#000000" ${FONT}>spare: reserved, no net</text>`
    )
  }
  const style = CLASS_STYLES[classOf(net)]
  return (
    `<rect x="${boxX}" y="${y + 3}" width="${BOX}" height="${ROW_H - 6}" rx="${rx}" fill="${style.fill}"/>` +
    `<text class="pin" data-pin="${pin}" x="${boxX + BOX / 2}" y="${cy + 5}" text-anchor="middle" font-size="16" font-weight="bold" fill="${style.text}" ${FONT}>${pin}</text>` +
    `<text x="${textX}" y="${y + 19}" text-anchor="${anchor}" font-size="16" font-weight="bold" fill="#000000" ${FONT}>${esc(net)}</text>` +
    `<text x="${textX}" y="${y + 38}" text-anchor="${anchor}" font-size="14" fill="#222222" ${FONT}>${esc(descriptionOf(net))}</text>`
  )
}

/** The facing-end mark: a bar across the part's pin boxes and a line saying which part it faces, at `barY`. */
function facingMark(originX: number, barY: number, textY: number, other: string): string {
  const x0 = originX + LABEL_W - 6
  const w = 2 * BOX + BOX_GAP + 12
  return (
    `<rect class="facing-end" x="${x0}" y="${barY}" width="${w}" height="8" fill="#000000"/>` +
    `<text x="${originX + PART_W / 2}" y="${textY}" text-anchor="middle" font-size="16" font-weight="bold" fill="#000000" ${FONT}>this end faces the ${esc(other)}</text>`
  )
}

const roleName = (i: number): string => `${BUS_HEADER_PARTS[i].role} socket`

function partSvg(partIndex: number, originX: number): string {
  const part = BUS_HEADER_PARTS[partIndex]
  const pins = BUS_PINS.filter((p) => busPinPlacement(p.pin).part === partIndex + 1)
  const first = pins[0].pin
  const last = pins[pins.length - 1].pin
  const leftBoxX = originX + LABEL_W
  const rightBoxX = leftBoxX + BOX + BOX_GAP
  const pinsTop = TOP + FACE_H
  const height = part.columns * ROW_H
  const others = BUS_HEADER_PARTS.map((_, i) => i).filter((i) => i !== partIndex)
  if (others.length !== 1) {
    throw new Error(`pinout render: the facing-end mark names the one other part, and the header has ${BUS_HEADER_PARTS.length} parts; draw the mark per neighbour before rendering this header`)
  }
  const other = roleName(others[0])
  const parts: string[] = [
    `<text x="${originX + PART_W / 2}" y="${TOP - 52}" text-anchor="middle" font-size="22" font-weight="bold" fill="#000000" ${FONT}>Part ${partIndex + 1}, the ${esc(roleName(partIndex))}: ${esc(part.mpn)}</text>`,
    `<text x="${originX + PART_W / 2}" y="${TOP - 28}" text-anchor="middle" font-size="16" fill="#000000" ${FONT}>bus pins ${first} to ${last}; the part numbers them 1 to ${pins.length}; odd pins left, even pins right</text>`,
    `<rect x="${leftBoxX - 6}" y="${pinsTop - 6}" width="${2 * BOX + BOX_GAP + 12}" height="${height + 12}" rx="6" fill="none" stroke="#000000" stroke-width="2"/>`,
  ]
  if (part.facingEnd === "first-column") parts.push(facingMark(originX, pinsTop - 16, pinsTop - 24, other))
  else parts.push(facingMark(originX, pinsTop + height + 8, pinsTop + height + 38, other))
  for (const p of pins) {
    const local = busPinPlacement(p.pin).pin
    const row = Math.floor((local - 1) / 2)
    const odd = local % 2 === 1
    parts.push(pinSvg(p.pin, p.net, odd ? leftBoxX : rightBoxX, pinsTop + row * ROW_H, odd ? "left" : "right", local === 1))
  }
  return parts.join("")
}

function keySvg(width: number): string {
  const entries: string[] = []
  let x = MARGIN
  const y = 104 + NOTE_SHIFT
  for (const c of CLASS_ORDER) {
    const s = CLASS_STYLES[c]
    entries.push(
      `<rect x="${x}" y="${y}" width="28" height="28" rx="6" fill="${s.fill}"/>` +
        `<text x="${x + 38}" y="${y + 14}" font-size="16" font-weight="bold" fill="#000000" ${FONT}>${s.name}</text>` +
        `<text x="${x + 38}" y="${y + 33}" font-size="14" fill="#222222" ${FONT}>${esc(s.means)}</text>`,
    )
    x += 370
  }
  entries.push(
    `<rect x="${x}" y="${y}" width="28" height="28" rx="6" fill="#ffffff" stroke="#555555" stroke-width="2" stroke-dasharray="6 4"/>` +
      `<text x="${x + 38}" y="${y + 14}" font-size="16" font-weight="bold" fill="#000000" ${FONT}>Spare</text>` +
      `<text x="${x + 38}" y="${y + 33}" font-size="14" fill="#222222" ${FONT}>reserved, carries no net</text>`,
  )
  return (
    `<text x="${MARGIN}" y="${y - 12}" font-size="16" font-weight="bold" fill="#000000" ${FONT}>Key to the pin colours</text>` +
    entries.join("") +
    `<line x1="${MARGIN}" y1="${y + 52}" x2="${width - MARGIN}" y2="${y + 52}" stroke="#999999" stroke-width="1"/>`
  )
}

const endName = (i: number): string =>
  BUS_HEADER_PARTS[i].facingEnd === "first-column" ? `the ${roleName(i)}'s column 1` : `the ${roleName(i)}'s last column`

/** Each along-row pair of audio nodes on one side of the Seed (same direction, different node), from `bus.ts`. */
function sameSidePairs(): string {
  const node = (net: string): string => net.replace(/_[LR]$/, "")
  const netAt = new Map(BUS_PINS.map((p) => [p.pin, p.net]))
  const pairs: string[] = []
  for (const p of BUS_PINS) {
    const dir = p.net === null ? undefined : AUDIO_DIRECTION[p.net]
    if (p.net === null || dir === undefined || dir === "bias") continue
    for (const m of neighbourPins(p.pin, BUS_HEADER)) {
      const other = netAt.get(m)
      if (m < p.pin || Math.abs(m - p.pin) !== 2 || other === undefined || other === null) continue
      if (AUDIO_DIRECTION[other] === dir && node(other) !== node(p.net)) pairs.push(`${p.net} / ${other}`)
    }
  }
  if (pairs.length === 0) return "none"
  return list(pairs)
}

/** The two ESQ bodies end to end at the anchors' spacing (F-226 body lengths), to 0.1 mm. */
function headerSpan(): string {
  if (BUS_HEADER_PARTS.length !== 2) throw new Error("pinout render: the span note reads two header parts")
  const [a, b] = BUS_HEADER_PARTS
  return (ESQ_BODY_LENGTH.value(a.columns) + bodyGap(partSpacingColumns()) + ESQ_BODY_LENGTH.value(b.columns)).toFixed(1)
}

const list = (nets: readonly string[]): string =>
  nets.length <= 1 ? (nets[0] ?? "") : `${nets.slice(0, -1).join(", ")} and ${nets[nets.length - 1]}`
const onBus = (net: string): boolean => BUS_PINS.some((p) => p.net === net)
const switchedSupplies = [...SWITCHED_CURRENT_SUPPLIES].filter(onBus).sort()
const audioByClassSupplies = [...AUDIO_SUPPLIES].filter((n) => onBus(n) && NET_CLASSES[n] === "audio").sort()

/** The note under the title: what is drawn, which ends face, the reading it rests on, and why grounds are where they are. */
function noteLines(): readonly string[] {
  if (switchedSupplies.length === 0 || audioByClassSupplies.length === 0) {
    throw new Error("pinout render: the note names the switched-current supplies and the audio-class audio supplies, and bus.ts has none of one; rewrite the note before rendering")
  }
  if (BUS_HEADER_PARTS.length !== 2) {
    throw new Error(`pinout render: the note names two facing ends, and the header has ${BUS_HEADER_PARTS.length} parts; rewrite the note before rendering this header`)
  }
  const lines = [
    `The header as seen from the front of a board: ${BUS_HEADER_PARTS.length} sockets split by function, ${BUS_HEADER.rows} pins across; each socket's pin 1 is the square pin at its top. Each board carries every pin.`,
    `A black bar marks the end of each socket that faces the other: ${endName(0)} faces ${endName(1)}. The sockets' poses on the boards are not fixed yet.`,
    `This is a reading of the owner's "${OWNER_ORDERING_WORDS}": audio signals and switching pins at the far ends, slow pins and the steady supplies toward the facing ends.`,
    `${list(switchedSupplies)}, drawn as supplies, carry switched current, so they are ordered with the switching pins: farther from the facing end than every slow pin and steady supply. ${list(audioByClassSupplies)}, drawn in the audio colour, is placed as an audio supply, toward the audio socket's facing end.`,
    "Each audio pin has its own ground across the row (the owner's choice, option A): inputs on the odd row, outputs on the even, so on a ribbon every audio wire has ground beside it.",
    "Each USB data pair has ground on both sides: ground, signal, signal, ground.",
    "Input and output are read relative to the Seed (the controller's reading): no Seed input sits beside a Seed output, which would close a loop through the Seed's processing that can carry gain.",
    `On one side of the Seed, a stage's input still sits beside its own output on the opposite channel, across a relay or a level stage (crosstalk between channels, not a loop): ${sameSidePairs()}.`,
    `End to end the two sockets span about ${headerSpan()} mm, wider than the ${MODULE_WIDTH.value} mm module board, so their poses are redone after this verdict; the facing ends assume the sockets sit in line or face each other.`,
  ]
  if (lines.length !== NOTE_LINES) throw new Error(`pinout render: the note has ${lines.length} lines and NOTE_LINES says ${NOTE_LINES}; make them agree so the key clears it`)
  return lines
}

export function renderPinoutSvg(): string {
  const width = 2 * MARGIN + BUS_HEADER_PARTS.length * PART_W + (BUS_HEADER_PARTS.length - 1) * PART_GAP
  const tallest = Math.max(...BUS_HEADER_PARTS.map((p) => p.columns))
  const height = TOP + FACE_H + tallest * ROW_H + FACE_H + MARGIN
  const body: string[] = [
    `<rect width="${width}" height="${height}" fill="#ffffff"/>`,
    `<text x="${MARGIN}" y="40" font-size="28" font-weight="bold" fill="#000000" ${FONT}>h7 Seed stack: bus header pinout</text>`,
    ...noteLines().map(
      (line, i) => `<text class="note" x="${MARGIN}" y="${66 + i * NOTE_LINE_H}" font-size="16" fill="#000000" ${FONT}>${esc(line)}</text>`,
    ),
  ]
  body.push(keySvg(width))
  BUS_HEADER_PARTS.forEach((_, i) => body.push(partSvg(i, MARGIN + i * (PART_W + PART_GAP))))
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<title>h7 Seed stack bus header pinout</title>` +
    body.join("\n") +
    `</svg>\n`
  )
}

function main(): void {
  const svgPath = `${OUT_DIR}/pinout.svg`
  const pngPath = `${OUT_DIR}/pinout.png`
  const svg = renderPinoutSvg()
  writeFileSync(svgPath, svg)
  const size = /<svg [^>]*width="(\d+)" height="(\d+)"/.exec(svg)
  if (size === null) throw new Error("pinout render: the SVG states no width and height, so the screenshot has no size to take")
  const profile = mkdtempSync(join(tmpdir(), "pinout-chrome-"))
  try {
    if (existsSync(pngPath)) rmSync(pngPath)
    const r = spawnSync(CHROME, [
      "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", `--user-data-dir=${profile}`,
      `--window-size=${size[1]},${size[2]}`, `--screenshot=${resolve(pngPath)}`, `file://${resolve(svgPath)}`,
    ], { encoding: "utf8" })
    if (r.status !== 0 || !existsSync(pngPath)) {
      throw new Error(`pinout render: ${CHROME} did not screenshot ${svgPath} to ${pngPath} (status ${r.status}): ${r.stderr}; install Google Chrome, which renders the PNG headless`)
    }
  } finally {
    rmSync(profile, { recursive: true, force: true })
  }
}

if (import.meta.main) main()
