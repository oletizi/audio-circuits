/**
 * What a kicad-cli SVG DRAWS, as a multiset that does not depend on the order it was written in - for
 * `./drafted-render-binding.test.ts`, which holds a committed render to a fresh render of its sheet.
 *
 * **WHY NOT BYTES, AND WHY NOT PIXELS (docs/known-gaps.md G351).** Measured 2026-12-14 on the 33 h7-module
 * and h7-pedal pages, KiCad 10.0.9 rendering what 10.0.5 rendered:
 *  - the bytes differ on every page: the elements come out in another order, some inside other `<g>` groups,
 *    and the title block carries the renderer's own version;
 *  - rasterised with the version stamp removed, pages still differ by a few dozen pixels, every one of them
 *    at a crossing - 10.0.5 drew a wire over a bus and 10.0.9 draws the bus over the wire - or in the edge
 *    shading of a corner there. A pixel tolerance would be no answer: one changed character in a reference
 *    is about as many pixels, and that is exactly the change the binding exists to catch.
 * So two renders are compared as the multiset of what they draw, each element keyed by its EFFECTIVE style
 * (every enclosing `<g>`'s style with its own on top, the way SVG inherits) and its own tag and text with
 * the style attribute taken off. With that, all 33 pages matched. What this does NOT see is draw order: which
 * of two overlapping elements is on top. That is the difference measured above, and it is left out knowingly.
 *
 * Three things are left out of the multiset, each exactly:
 *  - the `<title>`, which draws nothing and carries the export time;
 *  - the title block's "KiCad E.D.A. <version>" stamp (its invisible `<text>` and the stroked `<g>` that draws
 *    it), refused unless there is exactly one and it holds nothing but stroke paths;
 *  - an opacity whose paint is `none` (`fill-opacity` under `fill:none`, the `stroke-*` properties under
 *    `stroke:none`), which paints nothing. 10.0.9 nests some unfilled paths inside a group carrying a
 *    `fill-opacity`, where 10.0.5 did not.
 */

const TITLE = /<title>[\s\S]*?<\/title>/g
const VERSION_STAMP = /<text [^>]*>KiCad E\.D\.A\. [^<]*<\/text>\s*<g class="stroked-text"><desc>KiCad E\.D\.A\. [^<]*<\/desc>[\s\S]*?<\/g>/g
const STYLE_ATTRIBUTE = /\sstyle="[^"]*"/

/** The SVG with its title and its one version stamp removed; refuses anything but exactly one stamp of strokes. */
export function withoutTitleAndStamp(svg: string, file: string): string {
  const stamps = svg.match(VERSION_STAMP) ?? []
  if (stamps.length !== 1) {
    throw new Error(`${file}: expected exactly one "KiCad E.D.A. <version>" stamp, found ${stamps.length}; removing them would hide something else`)
  }
  const inner = (stamps[0] ?? "").replace(/^[\s\S]*?<\/desc>/, "").replace(/<\/g>$/, "")
  if (inner.replace(/<path d="[^"]*"\s*\/>/g, "").trim() !== "") {
    throw new Error(`${file}: the version stamp's group holds more than stroke paths; removing it would hide something else`)
  }
  return svg.replace(VERSION_STAMP, "").replace(TITLE, "")
}

function declarations(tag: string): ReadonlyArray<readonly [string, string]> {
  const style = /\sstyle="([^"]*)"/.exec(tag)?.[1] ?? ""
  const out: Array<readonly [string, string]> = []
  for (const decl of style.split(";")) {
    const colon = decl.indexOf(":")
    if (colon > 0) out.push([decl.slice(0, colon).trim(), decl.slice(colon + 1).trim()])
  }
  return out
}

/** `tag` keyed by its effective style under `groups`, the groups' other attributes, and its own tag less style. */
function keyOf(groups: readonly string[], tag: string): string {
  const style = new Map<string, string>()
  for (const g of [...groups, tag]) for (const [k, v] of declarations(g)) style.set(k, v)
  if (style.get("fill") === "none") style.delete("fill-opacity")
  if (style.get("stroke") === "none") for (const k of [...style.keys()]) if (k.startsWith("stroke-")) style.delete(k)
  const effective = [...style].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}:${v}`).join(";")
  const groupRest = groups.map((g) => g.replace(STYLE_ATTRIBUTE, "")).filter((g) => g !== "<g>").join("|")
  return `${effective}|${groupRest}::${tag.replace(STYLE_ATTRIBUTE, "")}`
}

/**
 * Each drawn element of `svg` (already through `withoutTitleAndStamp`) with how many times it occurs. An
 * element with content (`<text>...</text>`, `<desc>...</desc>`) is one entry, its content included.
 */
export function drawnElements(svg: string): ReadonlyMap<string, number> {
  const counts = new Map<string, number>()
  const add = (key: string): void => {
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const groups: string[] = []
  let open: string | null = null
  for (const raw of svg.match(/<[^>]+>|[^<]+/g) ?? []) {
    const token = raw.replace(/\s+/g, " ")
    if (token.startsWith("<g") && (token[2] === " " || token[2] === ">")) {
      groups.push(token)
    } else if (token === "</g>") {
      if (groups.pop() === undefined) throw new Error("svg-drawn-elements: a </g> closes no group; the SVG is not well formed")
    } else if (token.startsWith("<?") || token.startsWith("<!") || token.startsWith("<svg") || token === "</svg>") {
      continue
    } else if (token.startsWith("</")) {
      if (open !== null) add(open + token)
      open = null
    } else if (token.startsWith("<")) {
      if (open !== null) throw new Error(`svg-drawn-elements: ${token} opens inside another element's content; this reader keys only flat content`)
      const key = keyOf(groups, token)
      if (token.endsWith("/>")) add(key)
      else open = key
    } else if (open !== null) {
      open += token
    } else if (token.trim() !== "") {
      add(keyOf(groups, "#text") + token.trim())
    }
  }
  if (groups.length !== 0) throw new Error(`svg-drawn-elements: ${groups.length} <g> left open; the SVG is not well formed`)
  return counts
}

/** Entries whose counts differ between `a` and `b`, as `<count in a>/<count in b> <entry>`; empty when they draw the same. */
export function drawnDifferences(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): string[] {
  const out: string[] = []
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    const inA = a.get(key) ?? 0
    const inB = b.get(key) ?? 0
    if (inA !== inB) out.push(`${inA}/${inB} ${key}`)
  }
  return out.sort()
}
