/**
 * Compares two renderings of one set's BOM.md - an earlier order and the present one - so the cost
 * of choosing parts by role is a tool that re-runs, not a figure in prose.
 *
 *   bun tools/bom/compare-orders.ts <old-commit> <set-dir> [--highlight <board>:<designator> ...]
 *
 * The old BOM.md is read with `git show <old-commit>:<set-dir>/BOM.md`; the new one from the working
 * tree. The renderings differ in format (a later one adds Order site / Live check sections and
 * suffixes each part id with its site; the current one puts the site in its own column and names
 * each Covers row's requirement), so each is read by the header of the table it needs and a header
 * this file does not recognise is refused. Lines are matched across the two orders by the
 * designators they cover (board and reference), never by part id, because a changed part has a
 * different id. A designator in only one order is printed as added or removed.
 *
 * Nothing here names a board or a part: which designators to single out arrives as `--highlight`.
 * (Not `--watch`: bun consumes that flag itself.)
 */
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"

/** The Parts headers this reads: without a Site column (the part id may carry "@<site>"), and with one. */
const PARTS_HEADER = "| Part | Covers | Total | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |"
const PARTS_SITE_HEADER = "| Part | Site | Covers | Total | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |"
const TOTALS_HEADER = "| Supplier | Currency | Total |"

export interface SiteBuy {
  readonly site: string
  readonly buy: number
  readonly unit: string
  readonly cost: number
  readonly currency: string
}

export interface OrderLine {
  readonly part: string
  readonly covers: readonly string[]
  readonly buys: readonly SiteBuy[]
}

export interface OrderTotal {
  readonly site: string
  readonly currency: string
  readonly total: number
}

export interface ParsedOrder {
  readonly lines: readonly OrderLine[]
  readonly totals: readonly OrderTotal[]
}

function tableRows(markdown: string, heading: string, headers: readonly string[], label: string): { header: string; rows: string[][] } {
  const lines = markdown.split("\n")
  const at = lines.findIndex((line) => line === heading)
  if (at < 0) throw new Error(`${label}: no "${heading}" section; this tool reads BOM.md renderings that have one`)
  let cursor = at + 1
  while (cursor < lines.length && lines[cursor] === "") cursor++
  const found = lines[cursor]
  const header = headers.find((known) => known === found)
  if (header === undefined) {
    throw new Error(
      `${label}: the table under "${heading}" has the header\n  ${found}\nwhich this tool does not recognise. ` +
        `It reads\n  ${headers.join("\n  ")}\nAdd a reader for the new format here rather than guessing at its columns.`,
    )
  }
  const width = header.split("|").length - 2
  const rows: string[][] = []
  for (cursor += 2; cursor < lines.length && lines[cursor].startsWith("|"); cursor++) {
    // A cell's own pipes are escaped as "\\|" (tools/bom/markdown-cell.ts), so only a bare pipe ends one.
    const cells = lines[cursor].slice(1, -1).split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, "|"))
    if (cells.length !== width) {
      throw new Error(`${label}: row has ${cells.length} cells, expected ${width}: ${lines[cursor].slice(0, 120)}`)
    }
    rows.push(cells)
  }
  return { header, rows }
}

function money(text: string, label: string): { amount: number; currency: string } {
  const match = /^([0-9]+(?:\.[0-9]+)?) ([A-Z]{3})$/.exec(text)
  if (match === null) throw new Error(`${label}: "${text}" is not an amount and a currency such as "1.08 USD"`)
  return { amount: Number(match[1]), currency: match[2] }
}

function parseCovers(cell: string, label: string): string[] {
  const keys: string[] = []
  for (const segment of cell.split("<br>")) {
    // `<board> (<count>): <what>`, or with the requirement the line states: `<board> (<count>) [<requirement>]: <what>`.
    const match = /^(\S+) \((\d+)\)(?: \[[^\]]*\])?: (.+)$/.exec(segment)
    if (match === null) throw new Error(`${label}: cannot read the Covers segment "${segment}"`)
    const [, board, count, what] = match
    const refs = what.split(", ")
    if (!refs.every((ref) => /^[A-Za-z]+\d+$/.test(ref))) {
      // An extra the circuit model does not carry (a socket, say) is described in words, not by
      // designator; the words are its identity.
      keys.push(`${board}:${what}`)
      continue
    }
    if (refs.length !== Number(count)) {
      throw new Error(`${label}: Covers segment "${segment}" says ${count} but lists ${refs.length}`)
    }
    for (const ref of refs) keys.push(`${board}:${ref}`)
  }
  return keys
}

function parseLine(row: string[], withSite: boolean, label: string): OrderLine {
  // The Site column is read from the links, one per site, so it is dropped here.
  const cells = withSite ? [row[0], ...row.slice(2)] : row
  const [partCell, coversCell, , buyCell, , , linksCell, unitCell, costCell] = cells
  const part = partCell.replace(/@.*$/, "")
  const where = `${label}, part ${part}`
  const sites = [...linksCell.matchAll(/\[([^\]()]+?) \([^)]*\)\]\(/g)].map((m) => m[1])
  const buys = buyCell.split("<br>")
  const units = unitCell.split("<br>")
  const costs = costCell.split("<br>")
  if (sites.length === 0 || ![buys, units, costs].every((column) => column.length === sites.length)) {
    throw new Error(
      `${where}: ${sites.length} site link(s) but ${buys.length} buy, ${units.length} unit-price and ${costs.length} ` +
        `line-price entries; the columns must line up one per site`,
    )
  }
  const siteBuys = sites.map((site, index) => {
    const cost = money(costs[index], where)
    return { site, buy: Number(buys[index]), unit: units[index], cost: cost.amount, currency: cost.currency }
  })
  return { part, covers: parseCovers(coversCell, where), buys: siteBuys }
}

export function parseOrder(markdown: string, label: string): ParsedOrder {
  const parts = tableRows(markdown, "## Parts", [PARTS_HEADER, PARTS_SITE_HEADER], label)
  const lines = parts.rows.map((cells) => parseLine(cells, parts.header === PARTS_SITE_HEADER, label))
  const totals = tableRows(markdown, "## Totals", [TOTALS_HEADER], label).rows.map((cells) => {
    const total = Number(cells[2])
    if (Number.isNaN(total)) throw new Error(`${label}: total "${cells[2]}" is not a number`)
    return { site: cells[0], currency: cells[1], total }
  })
  return { lines, totals }
}

interface Group {
  readonly olds: number[]
  readonly news: number[]
}

/** Connected components of old and new lines joined by shared designators. */
function groupLines(oldOrder: ParsedOrder, newOrder: ParsedOrder): Group[] {
  const parent = new Map<string, string>()
  const find = (node: string): string => {
    const up = parent.get(node) ?? node
    if (up === node) return node
    const root = find(up)
    parent.set(node, root)
    return root
  }
  const union = (a: string, b: string): void => {
    parent.set(find(a), find(b))
  }
  const owner = new Map<string, string>()
  const note = (side: "o" | "n", lines: readonly OrderLine[]): void => {
    lines.forEach((line, index) => {
      const node = `${side}${index}`
      parent.set(node, find(node))
      for (const key of line.covers) {
        const seen = owner.get(`${side}|${key}`)
        if (seen !== undefined) throw new Error(`designator ${key} is covered by two lines in one order`)
        owner.set(`${side}|${key}`, node)
        const other = owner.get(`${side === "o" ? "n" : "o"}|${key}`)
        if (other !== undefined) union(node, other)
      }
    })
  }
  note("o", oldOrder.lines)
  note("n", newOrder.lines)
  const groups = new Map<string, Group>()
  const place = (side: "o" | "n", lines: readonly OrderLine[]): void => {
    lines.forEach((line, index) => {
      const root = find(`${side}${index}`)
      const group = groups.get(root) ?? { olds: [], news: [] }
      groups.set(root, group)
      ;(side === "o" ? group.olds : group.news).push(index)
    })
  }
  place("o", oldOrder.lines)
  place("n", newOrder.lines)
  return [...groups.values()].sort((a, b) => firstKey(a, oldOrder, newOrder).localeCompare(firstKey(b, oldOrder, newOrder)))
}

function firstKey(group: Group, oldOrder: ParsedOrder, newOrder: ParsedOrder): string {
  const keys = [
    ...group.olds.flatMap((index) => oldOrder.lines[index].covers),
    ...group.news.flatMap((index) => newOrder.lines[index].covers),
  ]
  return [...keys].sort()[0]
}

function costBySite(lines: readonly OrderLine[]): Map<string, number> {
  const bySite = new Map<string, number>()
  for (const line of lines) for (const buy of line.buys) {
    const key = `${buy.site}|${buy.currency}`
    bySite.set(key, (bySite.get(key) ?? 0) + buy.cost)
  }
  return bySite
}

function describe(lines: readonly OrderLine[]): string {
  return lines
    .map((line) => `${line.part} [${line.buys.map((b) => `${b.site} buy ${b.buy} line ${b.cost.toFixed(2)} ${b.currency}`).join("; ")}]`)
    .join(" + ")
}

function designators(lines: readonly OrderLine[]): string {
  return lines.flatMap((line) => line.covers).sort().join(", ")
}

function groupLine(group: Group, oldOrder: ParsedOrder, newOrder: ParsedOrder): string {
  const olds = group.olds.map((index) => oldOrder.lines[index])
  const news = group.news.map((index) => newOrder.lines[index])
  const covers = designators(news.length > 0 ? news : olds)
  if (news.length === 0) return `REMOVED ${covers}: old ${describe(olds)}`
  if (olds.length === 0) return `ADDED ${covers}: new ${describe(news)}`
  const oldCost = costBySite(olds)
  const newCost = costBySite(news)
  const newKeys = [...newCost.keys()]
  let saving = "saving n/a (the new line is at more than one site)"
  if (newKeys.length === 1) {
    const before = oldCost.get(newKeys[0])
    const [site, currency] = newKeys[0].split("|")
    const after = newCost.get(newKeys[0])
    saving =
      before === undefined || after === undefined
        ? `saving n/a (the old line has no price at ${site})`
        : `saving at ${site}: ${(before - after).toFixed(2)} ${currency}`
  }
  const newCovers = new Set(news.flatMap((line) => line.covers))
  const dropped = olds.flatMap((line) => line.covers).filter((key) => !newCovers.has(key))
  const oldCovers = new Set(olds.flatMap((line) => line.covers))
  const gained = news.flatMap((line) => line.covers).filter((key) => !oldCovers.has(key))
  const notes = [
    ...(dropped.length > 0 ? [`removed designators: ${dropped.join(", ")}`] : []),
    ...(gained.length > 0 ? [`added designators: ${gained.join(", ")}`] : []),
  ]
  if (notes.length > 0) saving += `; ${notes.join("; ")}`
  const oldIds = olds.map((line) => line.part).sort().join("+")
  const newIds = news.map((line) => line.part).sort().join("+")
  const verdict = oldIds === newIds ? "same part" : "part changed"
  return `${verdict} ${covers}: old ${describe(olds)} -> new ${describe(news)}; ${saving}`
}

function watchLine(key: string, oldOrder: ParsedOrder, newOrder: ParsedOrder): string {
  const find = (order: ParsedOrder): OrderLine | undefined => order.lines.find((line) => line.covers.includes(key))
  const before = find(oldOrder)
  const after = find(newOrder)
  const show = (line: OrderLine | undefined): string => (line === undefined ? "not in this order" : describe([line]))
  return `${key}: old ${show(before)} -> new ${show(after)}`
}

export function compareOrders(
  oldMarkdown: string,
  newMarkdown: string,
  watch: readonly string[],
  labels: { old: string; new: string },
): string {
  const oldOrder = parseOrder(oldMarkdown, labels.old)
  const newOrder = parseOrder(newMarkdown, labels.new)
  const out: string[] = []
  out.push(`Line by line (matched by designator): ${labels.old} -> ${labels.new}`)
  const groups = groupLines(oldOrder, newOrder)
  for (const group of groups) out.push(`- ${groupLine(group, oldOrder, newOrder)}`)
  out.push("")
  for (const [name, order] of [[labels.old, oldOrder], [labels.new, newOrder]] as const) {
    out.push(`Order totals, ${name} (each supplier's file as that BOM.md states it):`)
    for (const total of order.totals) out.push(`- ${total.site} ${total.currency} ${total.total.toFixed(2)}`)
  }
  if (watch.length > 0) {
    out.push("")
    out.push("Watched designators:")
    for (const key of watch) out.push(`- ${watchLine(key, oldOrder, newOrder)}`)
  }
  return out.join("\n")
}

export interface CompareArgs {
  readonly oldCommit: string
  readonly setDir: string
  readonly watch: readonly string[]
}

export function parseArgs(argv: readonly string[]): CompareArgs {
  const watch: string[] = []
  const positional: string[] = []
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] !== "--highlight") {
      positional.push(argv[i])
      continue
    }
    const value = argv[i + 1]
    if (value === undefined || !value.includes(":")) {
      throw new Error("--highlight takes <board>:<designator>, for example some-board:C1")
    }
    watch.push(value)
    i++
  }
  if (positional.length !== 2) {
    throw new Error("usage: bun tools/bom/compare-orders.ts <old-commit> <set-dir> [--highlight <board>:<designator> ...]")
  }
  const [oldCommit, setDir] = positional
  return { oldCommit, setDir, watch }
}

function main(argv: readonly string[]): void {
  const { oldCommit, setDir, watch } = parseArgs(argv)
  const oldMarkdown = execFileSync("git", ["show", `${oldCommit}:${join(setDir, "BOM.md")}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  const newMarkdown = readFileSync(join(setDir, "BOM.md"), "utf8")
  console.log(compareOrders(oldMarkdown, newMarkdown, watch, { old: `${oldCommit}`, new: "working tree" }))
}

if (import.meta.main) main(process.argv.slice(2))
