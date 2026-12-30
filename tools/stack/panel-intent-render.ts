/**
 * The picture of the panel criteria shown to the owner (plan 3 Task 4, Step 5): the intent's zones over the panel outline
 * at the intent's starting width, the mounting slots, the rail keep-out bands and the rail aperture, and beside them a
 * table of every rule's figure and its source. It draws the criteria only; no position is placed.
 *
 *   bun tools/stack/panel-intent-render.ts <out.svg> <out.png>
 *
 * The PNG is a headless Chrome screenshot of the SVG at `PX_PER_MM`, which `renderIntentPng` runs. ImageMagick's own SVG
 * renderer was tried first and dropped the panel outline, the slots and the dashed lines, and garbled the small text.
 */
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import { PANEL_CLASSES, PANEL_CRITERIA_DIR, frontGapFor, loadIntent, loadRules } from "./panel-rules.ts"
import type { PanelIntent, PanelRules } from "./panel-rules.ts"
import { holeOnlyParts, zoneRect } from "./panel-check.ts"
import { PANEL_PART_FRONTS } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"

type Case = typeof PANEL_CASE

/** Pixels per millimetre in the PNG: 8 is about 203 dpi. */
export const PX_PER_MM = 8

/** The SVG's size in pixels, for the screenshot window. */
export function svgPixelSize(svg: string): { readonly w: number; readonly h: number } {
  const m = /<svg[^>]* width="([\d.]+)" height="([\d.]+)"/.exec(svg)
  if (m === null) throw new Error("panel-intent-render: the SVG has no pixel width and height")
  return { w: Math.ceil(Number(m[1])), h: Math.ceil(Number(m[2])) }
}

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const n = (v: number): string => String(Math.round(v * 1000) / 1000)

/** Splits `text` into lines of at most `width` characters at spaces. */
function wrap(text: string, width: number): string[] {
  const lines: string[] = []
  let line = ""
  for (const word of text.split(/\s+/)) {
    if (line !== "" && line.length + 1 + word.length > width) {
      lines.push(line)
      line = word
    } else line = line === "" ? word : `${line} ${word}`
  }
  if (line !== "") lines.push(line)
  return lines
}

interface Row {
  readonly rule: string
  readonly figure: string
  readonly source: string
}

function ruleRows(rules: PanelRules, intent: PanelIntent): Row[] {
  const mm = (v: number): string => `${n(v)} mm`
  return [
    { rule: "Edge margin", figure: mm(rules.edgeMargin.value), source: rules.edgeMargin.source },
    { rule: "Back gap (behind the panel)", figure: `at least ${mm(rules.backGap.value)}`, source: rules.backGap.source },
    { rule: "Inside the rail aperture by", figure: mm(rules.apertureMargin.value), source: rules.apertureMargin.source },
    { rule: "LED to its footswitch", figure: `at most ${mm(rules.ledToFootswitch.max.value)}`, source: rules.ledToFootswitch.max.source },
    { rule: "Pot and button fits share a centre", figure: `within ${mm(rules.concentricTolerance.value)}`, source: rules.concentricTolerance.source },
    { rule: "Widest panel", figure: `${n(rules.maxWidthHp.value)} HP`, source: rules.maxWidthHp.source },
    { rule: "Narrowest panel tried", figure: `${n(intent.widthHpStart.value)} HP`, source: intent.widthHpStart.source },
    { rule: "US Letter page margin", figure: mm(rules.printableMargin.value), source: rules.printableMargin.source },
    { rule: "Placement grid", figure: mm(rules.grid.value), source: rules.grid.source },
    { rule: "Rows level, columns plumb, grid spacing even", figure: `within ${mm(rules.alignTolerance.value)}`, source: rules.alignTolerance.source },
    { rule: "Behind the panel, from its side edges", figure: `at least ${mm(rules.backEdgeMargin.value)}`, source: rules.backEdgeMargin.source },
    { rule: "Each LED nearer its own footswitch than the other", figure: rules.ledNearerOwnFootswitch.value === 1 ? "required" : "not required", source: rules.ledNearerOwnFootswitch.source },
  ]
}

/**
 * The criteria author's estimates (E1...) and owner questions (Q1...) from CRITERIA-NOTES.md section 3, so the picture
 * carries every figure no source prints and every question the criteria leave open. Refuses a notes file with neither.
 */
export function notesForOwner(notes: string): { readonly estimates: readonly string[]; readonly questions: readonly string[] } {
  const estimates = [...notes.matchAll(/^\| (E\d+) \| ([^|]+)\| ([^|]+)\| ([^|]+)\|/gm)].map((m) => `${m[1]}: ${(m[2] ?? "").trim()}, ${(m[3] ?? "").trim()}; drives ${(m[4] ?? "").trim()}`)
  const questions: string[] = []
  let current: string | undefined
  for (const line of notes.split("\n")) {
    const q = /^- \*\*(Q\d+)\.\*\* (.*)$/.exec(line)
    if (q !== null) {
      if (current !== undefined) questions.push(current)
      current = `${q[1]}. ${q[2] ?? ""}`
    } else if (current !== undefined && /^\s+\S/.test(line)) {
      current = `${current} ${line.trim().replace(/^- /, "")}`
    } else if (current !== undefined && /^(#|\*\*|- \*\*[^Q])/.test(line)) {
      questions.push(current)
      current = undefined
    }
  }
  if (current !== undefined) questions.push(current)
  if (estimates.length === 0 || questions.length === 0) throw new Error("panel-intent-render: CRITERIA-NOTES.md has no E-numbered estimates table or no Q-numbered owner questions in section 3")
  return { estimates, questions }
}

/** The SVG text of the criteria picture. Millimetres; the panel at 1:1 on the left, the table on the right. */
export function intentSvg(rules: PanelRules, intent: PanelIntent, panelCase: Case = PANEL_CASE, owner?: ReturnType<typeof notesForOwner>): string {
  const hp = intent.widthHpStart.value
  const width = panelCase.widthForHp(hp)
  const height = panelCase.height.value
  const pad = 12
  const tableX = pad + width + 16
  const tableW = 200
  const rows = ruleRows(rules, intent)
  // DejaVu Sans averages about 0.55 of its size per character; lines are wrapped to the column they sit in.
  const fits = (columnMm: number, size: number): number => Math.floor(columnMm / (size * 0.56))
  const leftCol = width + 10
  const zoneLines = intent.zones.map((z) => ({ z, why: wrap(`${z.id}: ${z.positions.join(", ")} (${z.layout}${z.columns === undefined ? "" : `, ${z.columns} columns`}). ${z.why}`, fits(leftCol, 2.5)) }))
  const out: string[] = []
  const text = (x: number, y: number, s: string, size: number, extra = ""): void => {
    out.push(`<text x="${n(x)}" y="${n(y)}" font-family="DejaVu Sans, sans-serif" font-size="${n(size)}" ${extra}>${esc(s)}</text>`)
  }
  // The panel.
  const ox = pad
  const oy = pad + 10
  text(ox, pad + 4, `Panel at ${n(hp)} HP (${n(width)} x ${n(height)} mm), front view, 1:1 in mm`, 4)
  const kt = panelCase.railKeepout.value.top
  const kb = panelCase.railKeepout.value.bottom
  out.push(`<rect x="${n(ox)}" y="${n(oy)}" width="${n(width)}" height="${n(kt)}" fill="#ddd"/>`)
  out.push(`<rect x="${n(ox)}" y="${n(oy + height - kb)}" width="${n(width)}" height="${n(kb)}" fill="#ddd"/>`)
  const apTop = (height - panelCase.railAperture.value) / 2
  out.push(`<line x1="${n(ox)}" y1="${n(oy + apTop)}" x2="${n(ox + width)}" y2="${n(oy + apTop)}" stroke="#888" stroke-width="0.3" stroke-dasharray="2,1.5"/>`)
  out.push(`<line x1="${n(ox)}" y1="${n(oy + height - apTop)}" x2="${n(ox + width)}" y2="${n(oy + height - apTop)}" stroke="#888" stroke-width="0.3" stroke-dasharray="2,1.5"/>`)
  out.push(`<rect x="${n(ox)}" y="${n(oy)}" width="${n(width)}" height="${n(height)}" fill="none" stroke="#000" stroke-width="0.5"/>`)
  for (const s of panelCase.mountingSlots(hp)) {
    out.push(`<rect x="${n(ox + s.centre.x - s.length / 2)}" y="${n(oy + s.centre.y - s.width / 2)}" width="${n(s.length)}" height="${n(s.width)}" rx="${n(s.width / 2)}" fill="none" stroke="#000" stroke-width="0.3"/>`)
  }
  const em = rules.edgeMargin.value
  out.push(`<rect x="${n(ox + em)}" y="${n(oy)}" width="${n(width - 2 * em)}" height="${n(height)}" fill="none" stroke="#c00" stroke-width="0.25" stroke-dasharray="1,1"/>`)
  const palette = ["#1f77b4", "#2ca02c", "#9467bd", "#ff7f0e", "#17becf", "#8c564b", "#e377c2"]
  intent.zones.forEach((z, i) => {
    const r = zoneRect(z, width, rules)
    const colour = palette[i % palette.length] ?? "#1f77b4"
    out.push(`<rect x="${n(ox + r.minX)}" y="${n(oy + r.minY)}" width="${n(r.maxX - r.minX)}" height="${n(r.maxY - r.minY)}" fill="${colour}" fill-opacity="0.15" stroke="${colour}" stroke-width="0.4"/>`)
    text(ox + r.minX + 1, oy + r.minY + 4, z.id, 3.2, `fill="${colour}"`)
    z.positions.forEach((p, k) => text(ox + r.minX + 1, oy + r.minY + 8 + k * 3, `${k + 1}. ${p}`, 2.4))
  })
  const legendY = oy + height + 7
  let y = legendY
  for (const l of wrap("Grey bands: rail keep-out. Dashed grey: rail aperture behind the panel. Dashed red: edge margin. Rounded: mounting slots.", fits(leftCol, 2.6))) {
    text(ox, y, l, 2.6)
    y += 3.3
  }
  y += 4
  text(ox, y, "Zones, in placement order", 3.4, 'font-weight="bold"')
  y += 5
  for (const { why } of zoneLines) {
    for (const l of why) {
      text(ox, y, l, 2.5)
      y += 3.2
    }
    y += 1.5
  }
  if (owner !== undefined) {
    y += 4
    text(ox, y, "Estimates no source prints", 3.4, 'font-weight="bold"')
    y += 5
    for (const e of owner.estimates) {
      wrap(e, fits(leftCol, 2.5)).forEach((l, j) => {
        text(ox + (j === 0 ? 0 : 3), y, l, 2.5)
        y += 3.2
      })
      y += 0.8
    }
    y += 4
    text(ox, y, "Questions the criteria leave to you", 3.4, 'font-weight="bold"')
    y += 5
    for (const q of owner.questions) {
      wrap(q, fits(leftCol, 2.5)).forEach((l, j) => {
        text(ox + (j === 0 ? 0 : 3), y, l, 2.5)
        y += 3.2
      })
      y += 0.8
    }
  }
  // The front gaps, as a grid of classes with each distinct source written once as a numbered note.
  let ty = pad + 4
  text(tableX, ty, "Least clear gap in front of the panel, mm (between two items fitted at the same time)", 3.6, 'font-weight="bold"')
  ty += 6
  const notes: string[] = []
  const noteOf = (src: string): number => {
    const k = notes.indexOf(src)
    if (k >= 0) return k + 1
    notes.push(src)
    return notes.length
  }
  const cellW = 17
  const cellH = 5
  const head = 22
  PANEL_CLASSES.forEach((c, k) => text(tableX + head + k * cellW + 1, ty + 3.5, c, 2.8, 'font-weight="bold"'))
  ty += cellH
  PANEL_CLASSES.forEach((a, row) => {
    const y0 = ty + row * cellH
    text(tableX + 1, y0 + 3.5, a, 2.8, 'font-weight="bold"')
    PANEL_CLASSES.forEach((b, col) => {
      out.push(`<rect x="${n(tableX + head + col * cellW)}" y="${n(y0)}" width="${n(cellW)}" height="${n(cellH)}" fill="none" stroke="#999" stroke-width="0.2"/>`)
      const g = frontGapFor(rules, a, b)
      text(tableX + head + col * cellW + 1, y0 + 3.5, g === undefined ? "none" : `${n(g.value)} [${noteOf(g.source)}]`, 2.6, g === undefined ? 'fill="#c00"' : "")
    })
  })
  ty += PANEL_CLASSES.length * cellH + 4
  for (const l of wrap("Classes: knob = pot fit at a control position; button = button fit there; footswitch = fsw1, fsw2; jack = 1/4 in; midi = 3.5 mm; dc = 9 V. \"none\": the rules state no gap for the pair.", fits(tableW, 2.4))) {
    text(tableX, ty, l, 2.4)
    ty += 3
  }
  ty += 1
  notes.forEach((src, k) => {
    wrap(`[${k + 1}] ${src}`, fits(tableW, 2.3)).forEach((l, j) => {
      text(tableX + (j === 0 ? 0 : 3), ty, l, 2.3, 'fill="#333"')
      ty += 2.9
    })
    ty += 1
  })
  ty += 4
  const holeOnly = holeOnlyParts(PANEL_PART_FRONTS)
  if (holeOnly.length > 0) {
    for (const l of wrap(`Measured by the drilled hole alone, their front hardware not modelled (G354, "dont worry about nut sizes"): ${holeOnly.join("; ")}.`, fits(tableW, 2.6))) {
      text(tableX, ty, l, 2.6, 'fill="#a00"')
      ty += 3.3
    }
    ty += 3
  }
  text(tableX, ty, "Other rules", 3.6, 'font-weight="bold"')
  ty += 6
  for (const r of rows) {
    text(tableX, ty, `${r.rule}: ${r.figure}`, 3, 'font-weight="bold"')
    ty += 3.8
    for (const l of wrap(r.source, fits(tableW - 2, 2.3))) {
      text(tableX + 2, ty, l, 2.3, 'fill="#333"')
      ty += 2.9
    }
    ty += 1.6
  }
  const totalW = tableX + tableW + pad
  const totalH = Math.max(ty, y) + pad
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${n(totalW * PX_PER_MM)}" height="${n(totalH * PX_PER_MM)}" viewBox="0 0 ${n(totalW)} ${n(totalH)}">\n` +
    `<rect x="0" y="0" width="${n(totalW)}" height="${n(totalH)}" fill="#fff"/>\n${out.join("\n")}\n</svg>\n`
  )
}

/** Writes the SVG and renders it to PNG with headless Chrome at the SVG's own pixel size. */
export function renderIntentPng(svgPath: string, pngPath: string, rules: PanelRules = loadRules(), intent: PanelIntent = loadIntent()): void {
  const svg = intentSvg(rules, intent, PANEL_CASE, notesForOwner(fs.readFileSync(path.join(PANEL_CRITERIA_DIR, "CRITERIA-NOTES.md"), "utf8")))
  fs.writeFileSync(svgPath, svg)
  const { w, h } = svgPixelSize(svg)
  const chrome = process.env["CHROME"] ?? "google-chrome"
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${w},${h}`, `--screenshot=${path.resolve(pngPath)}`, `file://${path.resolve(svgPath)}`], { stdio: "pipe" })
  if (!fs.existsSync(pngPath)) throw new Error(`panel-intent-render: ${chrome} wrote no screenshot at ${pngPath}`)
}

if (import.meta.main) {
  const [svg, png] = process.argv.slice(2)
  if (svg === undefined || png === undefined) throw new Error("usage: bun tools/stack/panel-intent-render.ts <out.svg> <out.png>")
  renderIntentPng(svg, png)
}
