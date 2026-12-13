/**
 * Draws the h7 Seed stack's bus pinout (plan 1 Task 7) as `pinout.svg` and `pinout.png`, from
 * `circuits/h7-seed-stack/bus.ts` and `descriptions.ts` alone. Run: `bun docs/h7-seed-stack/bus-pinout/render.ts`.
 *
 * What is drawn: the header seen from the front of a board, as its two physical parts side by side (`BUS_HEADER_PARTS`),
 * each part's pins in two columns running down the page (odd pins left, even pins right, pin 1 at the top, drawn as a
 * square), each pin a box holding its bus number, with the net name and a plain-words line beside it. A pin box's
 * fill is its net's class (`NET_CLASSES`); a reserved pin is an empty dashed box marked spare. A key names the classes.
 *
 * The PNG is the SVG converted by ImageMagick (`magick`) with metadata stripped. Nothing here judges the drawing.
 */
import { spawnSync } from "node:child_process"
import { writeFileSync } from "node:fs"
import { BUS_HEADER, BUS_HEADER_PARTS, BUS_PINS, NET_CLASSES, busPinPlacement } from "../../../circuits/h7-seed-stack/bus.ts"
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
const TOP = 260
const PART_W = 2 * LABEL_W + 2 * BOX + BOX_GAP
/** ImageMagick density for the PNG (it takes SVG as 96 dpi, so 1.125x): the smallest text, 14 units, comes out about 15.75 px. */
const PNG_DENSITY = 108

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

function partSvg(partIndex: number, originX: number): string {
  const part = BUS_HEADER_PARTS[partIndex]
  const pins = BUS_PINS.filter((p) => busPinPlacement(p.pin).part === partIndex + 1)
  const first = pins[0].pin
  const last = pins[pins.length - 1].pin
  const leftBoxX = originX + LABEL_W
  const rightBoxX = leftBoxX + BOX + BOX_GAP
  const height = part.columns * ROW_H
  const parts: string[] = [
    `<text x="${originX + PART_W / 2}" y="${TOP - 52}" text-anchor="middle" font-size="22" font-weight="bold" fill="#000000" ${FONT}>Part ${partIndex + 1}: ${esc(part.mpn)}</text>`,
    `<text x="${originX + PART_W / 2}" y="${TOP - 28}" text-anchor="middle" font-size="16" fill="#000000" ${FONT}>bus pins ${first} to ${last}; the part numbers them 1 to ${pins.length}; odd pins left, even pins right</text>`,
    `<rect x="${leftBoxX - 6}" y="${TOP - 6}" width="${2 * BOX + BOX_GAP + 12}" height="${height + 12}" rx="6" fill="none" stroke="#000000" stroke-width="2"/>`,
  ]
  for (const p of pins) {
    const local = busPinPlacement(p.pin).pin
    const row = Math.floor((local - 1) / 2)
    const odd = local % 2 === 1
    parts.push(pinSvg(p.pin, p.net, odd ? leftBoxX : rightBoxX, TOP + row * ROW_H, odd ? "left" : "right", local === 1))
  }
  return parts.join("")
}

function keySvg(width: number): string {
  const entries: string[] = []
    let x = MARGIN
  const y = 104
  for (const c of CLASS_ORDER) {
    const s = CLASS_STYLES[c]
    entries.push(
      `<rect x="${x}" y="${y}" width="28" height="28" rx="6" fill="${s.fill}"/>` +
        `<text x="${x + 38}" y="${y + 14}" font-size="16" font-weight="bold" fill="#000000" ${FONT}>${s.name}</text>` +
        `<text x="${x + 38}" y="${y + 33}" font-size="14" fill="#222222" ${FONT}>${esc(s.means)}</text>`,
    )
    x += 330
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

export function renderPinoutSvg(): string {
  const width = 2 * MARGIN + BUS_HEADER_PARTS.length * PART_W + (BUS_HEADER_PARTS.length - 1) * PART_GAP
  const tallest = Math.max(...BUS_HEADER_PARTS.map((p) => p.columns))
  const height = TOP + tallest * ROW_H + MARGIN + 30
  const body: string[] = [
    `<rect width="${width}" height="${height}" fill="#ffffff"/>`,
    `<text x="${MARGIN}" y="40" font-size="28" font-weight="bold" fill="#000000" ${FONT}>h7 Seed stack: bus header pinout</text>`,
    `<text x="${MARGIN}" y="66" font-size="16" fill="#000000" ${FONT}>The header as seen from the front of a board: ${BUS_HEADER_PARTS.length} parts side by side, ${BUS_HEADER.rows} pins across; bus pin 1 is the square pin at the top of part 1. Each board carries every pin.</text>`,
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
  writeFileSync(svgPath, renderPinoutSvg())
  const r = spawnSync("magick", ["-density", String(PNG_DENSITY), "-background", "white", svgPath, "-strip", pngPath], { encoding: "utf8" })
  if (r.status !== 0) {
    throw new Error(`pinout render: magick failed converting ${svgPath} to ${pngPath} (status ${r.status}): ${r.stderr}; install ImageMagick with an SVG delegate`)
  }
}

if (import.meta.main) main()
