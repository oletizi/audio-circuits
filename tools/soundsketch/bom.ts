/**
 * SoundSketch order files for N pedals, from the per-pedal parts lists.
 *
 *   bun tools/soundsketch/bom.ts [pedals]        (default 5)
 *
 * Sources (one pedal each, hand-curated with stock read from distributor pages):
 *   docs/soundsketch/bom/electronic-parts.csv   the 23 PCBWay BOM lines, with
 *                                                Digi-Key part numbers and MPNs
 *   docs/soundsketch/bom/hand-built-parts.csv   pots, switches, LEDs, enclosure...
 *
 * Writes into docs/soundsketch/bom/order-<N>/:
 *   digikey.csv  Digi-Key part number + quantity (BOM Manager upload)
 *   mouser.csv   manufacturer part number + quantity (Mouser BOM Tool upload); a
 *                line's optional mouser_mpn column overrides its mpn here
 *   tayda.csv    Tayda SKU + quantity
 *
 * Quantity per line: max(per-pedal x N, the list's single-pedal suggested
 * order), and cheap passives (R, C designators) rounded up to a multiple of 10.
 * A source row that cannot be read is refused by name, never skipped.
 */
import fs from "node:fs"
import path from "node:path"

const ROOT = path.resolve(import.meta.dir, "..", "..")
const DIR = path.join(ROOT, "docs", "soundsketch", "bom")

/** Minimal RFC 4180 reader: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ",") { row.push(field); field = "" }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = "" }
    else field += c
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row) }
  const [header, ...body] = rows.filter((r) => r.some((f) => f.trim() !== ""))
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])))
}

function csvLine(fields: (string | number)[]): string {
  return fields.map((f) => (/[",\n]/.test(String(f)) ? `"${String(f).replace(/"/g, '""')}"` : String(f))).join(",")
}

function int(value: string, what: string): number {
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0) throw new Error(`${what}: ${JSON.stringify(value)} is not a whole quantity`)
  return n
}

export function orderQty(designators: string, perPedal: number, suggested: number, pedals: number): number {
  const n = Math.max(perPedal * pedals, suggested)
  return /^(R|C)\d/.test(designators.trim()) ? Math.ceil(n / 10) * 10 : n
}

export function build(pedals: number): { digikey: string; mouser: string; tayda: string } {
  const electronic = parseCsv(fs.readFileSync(path.join(DIR, "electronic-parts.csv"), "utf8"))
  const hand = parseCsv(fs.readFileSync(path.join(DIR, "hand-built-parts.csv"), "utf8"))

  const dk = [csvLine(["Digi-Key Part Number", "Quantity", "Customer Reference"])]
  const mo = [csvLine(["Mfr Part Number", "Manufacturer", "Quantity", "Customer Part Number"])]
  for (const r of electronic) {
    const where = `electronic-parts.csv line ${r.line}`
    if (!r.distributor_pn || !r.mpn) throw new Error(`${where}: missing distributor_pn or mpn`)
    const q = orderQty(r.designators, int(r.qty_per_pedal, where), int(r.suggested_order_qty, where), pedals)
    const ref = r.designators.replace(/,/g, " ")
    dk.push(csvLine([r.distributor_pn, q, ref]))
    // A Mouser-only substitute where the Digi-Key part is not stocked at Mouser.
    mo.push(csvLine([r.mouser_mpn || r.mpn, r.mouser_mpn ? r.mouser_manufacturer : r.manufacturer, q, ref]))
  }

  const ta = [csvLine(["SKU", "Quantity", "Description"])]
  for (const r of hand) {
    // Tayda cart items only: the drill service is ordered from Tayda's Box Tool, not by SKU.
    if (r.distributor !== "Tayda" || !/^A-\d+$/.test(r.sku)) continue
    const q = int(r.qty_per_pedal, `hand-built-parts.csv "${r.item}"`) * pedals
    ta.push(csvLine([r.sku, q, r.item]))
  }
  return { digikey: dk.join("\n") + "\n", mouser: mo.join("\n") + "\n", tayda: ta.join("\n") + "\n" }
}

if (import.meta.main) {
  const pedals = int(process.argv[2] ?? "5", "pedals")
  if (pedals < 1) throw new Error("pedals must be at least 1")
  const out = path.join(DIR, `order-${pedals}`)
  fs.mkdirSync(out, { recursive: true })
  const files = build(pedals)
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(out, `${name}.csv`), body)
  console.log(`wrote ${path.relative(ROOT, out)}/{digikey,mouser,tayda}.csv for ${pedals} pedal(s)`)
}
