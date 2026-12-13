/**
 * The bench packet's schematic pages: exporting them from the committed
 * sheets, establishing which page is which, and binding them into one document.
 *
 * **THE PAGE HE BUILDS FROM MUST BE THE PAGE HE REVIEWED.** The committed
 * `.pdf` beside each sheet is the render a verdict was given on, and it is in
 * COLOUR. `tools/guide/schematic-export.ts`'s `defaultExportSchematicPdf`
 * passes `--black-and-white`, so reusing it would print a page that differs
 * from the one reviewed; `exportSheetPdf` here passes no such flag. That helper
 * is left alone because other callers depend on it.
 *
 * **PAGE IDENTITY IS THE PAGE'S CONTENT STREAM, NOT ITS SIZE, COUNT OR FILE
 * HASH.** The two circuits' pages are the same size and the same count, so
 * neither can tell one from the other; and `kicad-cli` embeds a
 * `/CreationDate`, so a whole-file hash changes from one second to the next.
 * `pageContentHashes` hashes each page's decoded content stream, which
 * carries neither. It reads that through qpdf rather than a second PDF parser.
 * A content stream names glyphs and does not define them, so `pageFontHashes`
 * also hashes every page font's `/CharProcs`; without it a change to KiCad's
 * stroke-font data would leave the content hash equal and change the text.
 * Images and other resources are not hashed (these pages carry none).
 *
 * **`concatPdfs` CHECKS THAT THE MERGE PRESERVED WHAT IT WAS HANDED**: page
 * count, every page's size, every page's content hash, in order. It derives
 * those expectations from its own inputs, so it says nothing about whether it
 * was handed the right inputs; that binding belongs to whoever names them.
 *
 * Tools are never defaulted here: `kicadCli` and `pdfMerge` are parameters,
 * resolved by the caller (`KICAD_CLI` / `PDF_MERGE`, as `make/board.mk` does).
 * `kicad-cli` is not on PATH on this machine and a bare lookup would fail.
 */
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import { defaultPdfPageCount, defaultPdfPageSizes } from "../guide/merge-pdf.ts"
import { describePaper, type PageSize } from "../guide/paper.ts"

const PDF_MAGIC = "%PDF"

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** Export one `.kicad_sch` to `pdfPath` in COLOUR, exactly as `kicad-cli` draws it. */
export function exportSheetPdf(kicadCli: string, schPath: string, pdfPath: string): void {
  // Cleared first, so whatever is verified below is this run's output and
  // never an earlier run's file left at the same path.
  fs.rmSync(pdfPath, { force: true })
  const args = ["sch", "export", "pdf", "--output", pdfPath, schPath]
  const result = spawnSync(kicadCli, args, { encoding: "utf8" })
  if (result.error) {
    throw new Error(
      `could not run kicad-cli at ${kicadCli}: ${result.error.message}. Set KICAD_CLI to your ` +
        "kicad-cli; it is machine-specific and never resolved from PATH or defaulted here.",
    )
  }
  if (result.status !== 0) {
    const detail = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim()
    throw new Error(
      `kicad-cli (${kicadCli}) exited ${String(result.status)} exporting ${schPath}` +
        `${detail === "" ? "" : `:\n${detail}`}\nIt was invoked as: ${args.join(" ")}`,
    )
  }
  if (!fs.existsSync(pdfPath)) {
    throw new Error(`kicad-cli exited 0 but wrote no PDF at ${pdfPath} for ${schPath}.`)
  }
  const head = fs.readFileSync(pdfPath).subarray(0, PDF_MAGIC.length).toString("latin1")
  if (head !== PDF_MAGIC) {
    throw new Error(`${pdfPath} does not begin with ${PDF_MAGIC} (first bytes ${JSON.stringify(head)}).`)
  }
}

function runBuffer(pdfMerge: string, args: readonly string[], what: string): Buffer {
  const result = spawnSync(pdfMerge, [...args], { maxBuffer: 256 * 1024 * 1024 })
  if (result.error) {
    throw new Error(`could not run the PDF tool at ${pdfMerge} ${what}: ${result.error.message}`)
  }
  if (result.status !== 0) {
    const detail = `${result.stdout.toString("latin1").slice(0, 2000)}${result.stderr.toString("latin1")}`.trim()
    throw new Error(
      `${pdfMerge} exited ${String(result.status)} ${what}${detail === "" ? "" : `:\n${detail}`}\n` +
        `It was invoked as: ${args.join(" ")}\n` +
        "Only exit 0 is accepted: qpdf's exit 3 is success-with-warnings, and a warning means a " +
        "malformed input.",
    )
  }
  return result.stdout
}

/** Each page's content-stream object references, read from qpdf's JSON. */
function pageContentRefs(pdfMerge: string, pdf: string): readonly (readonly number[])[] {
  const args = ["--json=latest", "--json-key=pages", pdf]
  const out = runBuffer(pdfMerge, args, `reading the pages of ${pdf}`).toString("utf8")
  const refuse = (why: string): never => {
    throw new Error(`could not read page contents of ${pdf} from ${pdfMerge}: ${why}.\nIt was invoked as: ${args.join(" ")}`)
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(out)
  } catch (caught) {
    return refuse(`its output is not JSON (${caught instanceof Error ? caught.message : String(caught)})`)
  }
  const pages = isRecord(parsed) ? parsed["pages"] : undefined
  if (!Array.isArray(pages) || pages.length === 0) return refuse('it has no non-empty "pages" array')
  return pages.map((page, index) => {
    const contents = isRecord(page) ? page["contents"] : undefined
    if (!Array.isArray(contents) || contents.length === 0) {
      return refuse(`page ${String(index + 1)} has no "contents" streams`)
    }
    return contents.map((ref) => {
      const match = typeof ref === "string" ? /^(\d+) 0 R$/.exec(ref) : null
      if (match?.[1] === undefined) return refuse(`page ${String(index + 1)} has a content reference ${JSON.stringify(ref)} that is not "<n> 0 R"`)
      return Number(match[1])
    })
  })
}

/**
 * One sha256 per page, of that page's decoded content stream(s) in order.
 * Timestamp-independent: the stream carries no `/CreationDate`.
 */
export function pageContentHashes(pdfMerge: string, pdf: string): readonly string[] {
  return pageContentRefs(pdfMerge, pdf).map((refs, index) => {
    const hash = createHash("sha256")
    for (const n of refs) {
      const data = runBuffer(
        pdfMerge,
        [`--show-object=${String(n)}`, "--filtered-stream-data", pdf],
        `reading content object ${String(n)} of page ${String(index + 1)} of ${pdf}`,
      )
      if (data.length === 0) {
        throw new Error(`content object ${String(n)} of page ${String(index + 1)} of ${pdf} decoded to zero bytes; it cannot establish page identity.`)
      }
      hash.update(data)
    }
    return hash.digest("hex")
  })
}

type FontHashes = Readonly<Record<string, string>>

function deref(objects: Readonly<Record<string, unknown>>, value: unknown): unknown {
  if (typeof value !== "string") return value
  const entry = objects[`obj:${value}`]
  return isRecord(entry) ? entry["value"] : undefined
}

const PROGRAM_KEYS = ["/FontFile2", "/FontFile3", "/FontFile"] as const

/**
 * The sha256 of the font program a Type0 (composite) font embeds, for pages a browser printed.
 * `concatPdfs` is handed those pages as well as kicad-cli's, and a refusal there would make the
 * packet unbuildable; hashing the embedded program keeps the glyph-shape check meaningful. A font
 * that is neither Type3 nor a Type0 with an embedded program refuses, as before.
 */
function embeddedProgramHash(
  pdfMerge: string,
  pdf: string,
  objects: Readonly<Record<string, unknown>>,
  font: unknown,
  at: string,
  refuse: (why: string) => never,
): string {
  if (!isRecord(font) || font["/Subtype"] !== "/Type0") {
    return refuse(`${at} has no /CharProcs and is not a Type0 font with an embedded program (its /Subtype is ${JSON.stringify(isRecord(font) ? font["/Subtype"] : undefined)})`)
  }
  const descendants = font["/DescendantFonts"]
  const cid = deref(objects, Array.isArray(descendants) ? descendants[0] : undefined)
  const descriptor = deref(objects, isRecord(cid) ? cid["/FontDescriptor"] : undefined)
  const found = PROGRAM_KEYS.flatMap((key) => {
    const target = isRecord(descriptor) ? descriptor[key] : undefined
    return typeof target === "string" ? [[key, target] as const] : []
  })
  if (found.length !== 1) {
    return refuse(`${at} is a Type0 font whose descriptor has ${String(found.length)} embedded programs (${PROGRAM_KEYS.join(", ")}); exactly one is expected`)
  }
  const [key, target] = found[0] ?? []
  const match = typeof target === "string" ? /^(\d+) 0 R$/.exec(target) : null
  if (key === undefined || match?.[1] === undefined) {
    return refuse(
      `${at} has exactly one embedded program, ${String(key)}, but its value ${JSON.stringify(target)} is not an indirect ` +
        'reference of the form "<n> 0 R", so the stream cannot be read by object number to hash it; it is not skipped, because an unhashed font is an unchecked glyph set',
    )
  }
  const data = runBuffer(pdfMerge, [`--show-object=${match[1]}`, "--filtered-stream-data", pdf], `reading the ${key} program of ${at}`)
  if (data.length === 0) return refuse(`${at} embeds a zero-byte ${key} program`)
  const hash = createHash("sha256")
  hash.update(`embedded:${key}:`)
  hash.update(data)
  return hash.digest("hex")
}

/**
 * Per page, a sha256 of every Type3 font's glyph definitions (`/CharProcs`),
 * keyed by the font's resource name. A content stream names glyphs and does
 * not define them, so identical content streams with different glyph shapes
 * - what a change to KiCad's stroke-font data would produce - print different
 * text under the same content hash. Refuses a font with no `/CharProcs`
 * rather than skipping it: an unhashed font is an unchecked glyph set.
 */
export function pageFontHashes(pdfMerge: string, pdf: string): readonly FontHashes[] {
  const args = ["--json=latest", "--json-key=pages", "--json-key=qpdf", pdf]
  const refuse = (why: string): never => {
    throw new Error(`could not read the fonts of ${pdf} from ${pdfMerge}: ${why}.\nIt was invoked as: ${args.join(" ")}`)
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(runBuffer(pdfMerge, args, `reading the fonts of ${pdf}`).toString("utf8"))
  } catch (caught) {
    return refuse(`its output is not JSON (${caught instanceof Error ? caught.message : String(caught)})`)
  }
  const pages = isRecord(parsed) ? parsed["pages"] : undefined
  const container = isRecord(parsed) ? parsed["qpdf"] : undefined
  const objects = Array.isArray(container) ? container[1] : undefined
  if (!Array.isArray(pages) || !isRecord(objects)) return refuse('it has no "pages" array or "qpdf" object table')
  return pages.map((page, index) => {
    const at = `page ${String(index + 1)}`
    const pageObject = isRecord(page) ? deref(objects, page["object"]) : undefined
    const resources = deref(objects, isRecord(pageObject) ? pageObject["/Resources"] : undefined)
    const fonts = deref(objects, isRecord(resources) ? resources["/Font"] : undefined)
    if (!isRecord(fonts)) return refuse(`${at} has no /Font resources of its own`)
    const result: Record<string, string> = {}
    for (const [name, ref] of Object.entries(fonts).sort(([x], [y]) => x.localeCompare(y))) {
      const font = deref(objects, ref)
      const procs = deref(objects, isRecord(font) ? font["/CharProcs"] : undefined)
      if (!isRecord(procs)) {
        // Not a Type3 font. A browser-printed page embeds its glyphs as a font program instead
        // (Type0 -> CIDFont -> FontDescriptor -> FontFile2/3), which is where its glyph shapes live.
        result[name] = embeddedProgramHash(pdfMerge, pdf, objects, font, `${at} font ${name}`, refuse)
        continue
      }
      const hash = createHash("sha256")
      for (const glyph of Object.keys(procs).sort()) {
        const target = procs[glyph]
        const match = typeof target === "string" ? /^(\d+) 0 R$/.exec(target) : null
        if (match?.[1] === undefined) return refuse(`${at} font ${name} glyph ${glyph} is not a reference`)
        const data = runBuffer(pdfMerge, [`--show-object=${match[1]}`, "--filtered-stream-data", pdf], `reading glyph ${glyph} of ${name}`)
        // Length-prefixed, not delimited: a separator byte can occur in glyph
        // data, so name "g1" + data "2..." would equal "g12" + "...". A length
        // prefix cannot be forged by either component.
        const nameBytes = Buffer.from(glyph, "utf8")
        const lengths = Buffer.alloc(8)
        lengths.writeUInt32BE(nameBytes.length, 0)
        lengths.writeUInt32BE(data.length, 4)
        hash.update(lengths.subarray(0, 4))
        hash.update(nameBytes)
        hash.update(lengths.subarray(4, 8))
        hash.update(data)
      }
      result[name] = hash.digest("hex")
    }
    return result
  })
}

interface ExpectedPage {
  readonly source: string
  readonly size: PageSize
  readonly hash: string
  readonly fonts: FontHashes
}

/** Concatenate `inputs` in order into `outPath`, refusing unless every page survived unchanged. */
export function concatPdfs(pdfMerge: string, inputs: readonly string[], outPath: string): void {
  if (inputs.length === 0) throw new Error("concatPdfs was given no inputs; there is nothing to bind.")
  // Read BEFORE the merge: they are what the output is checked against.
  const expected: ExpectedPage[] = []
  for (const input of inputs) {
    const count = defaultPdfPageCount(pdfMerge, input)
    const sizes = defaultPdfPageSizes(pdfMerge, input)
    const hashes = pageContentHashes(pdfMerge, input)
    const fontSets = pageFontHashes(pdfMerge, input)
    if (sizes.length !== count || hashes.length !== count || fontSets.length !== count) {
      throw new Error(`${input}: ${String(count)} pages by --show-npages, ${String(sizes.length)} by size and ${String(hashes.length)} by content; the readings disagree, so no merge can be checked.`)
    }
    sizes.forEach((size, i) => {
      const hash = hashes[i]
      if (hash === undefined) throw new Error(`${input}: no content hash for page ${String(i + 1)}`)
      const fonts = fontSets[i]
      if (fonts === undefined) throw new Error(`${input}: no font hashes for page ${String(i + 1)}`)
      expected.push({ source: `page ${String(i + 1)} of ${input}`, size, hash, fonts })
    })
  }
  // Cleared so that a file left by an earlier run is never what gets verified.
  fs.rmSync(outPath, { force: true })
  const args = ["--empty", "--pages", ...inputs.flatMap((p) => [p, "1-z"]), "--", outPath]
  runBuffer(pdfMerge, args, `merging ${inputs.join(", ")}`)
  if (!fs.existsSync(outPath)) {
    throw new Error(`${pdfMerge} exited 0 but wrote no PDF at ${outPath}.\nIt was invoked as: ${args.join(" ")}`)
  }
  const head = fs.readFileSync(outPath).subarray(0, PDF_MAGIC.length).toString("latin1")
  if (head !== PDF_MAGIC) {
    throw new Error(`${outPath} does not begin with ${PDF_MAGIC} (first bytes ${JSON.stringify(head)}).`)
  }
  const merged = defaultPdfPageCount(pdfMerge, outPath)
  if (merged !== expected.length) {
    throw new Error(`the merged PDF ${outPath} has ${String(merged)} pages, not the ${String(expected.length)} its inputs hold between them.\nIt was invoked as: ${args.join(" ")}`)
  }
  const sizes = defaultPdfPageSizes(pdfMerge, outPath)
  const hashes = pageContentHashes(pdfMerge, outPath)
  const mergedFonts = pageFontHashes(pdfMerge, outPath)
  for (const [index, want] of expected.entries()) {
    const got = sizes[index]
    const at = `page ${String(index + 1)} of the merged PDF ${outPath}`
    if (
      got === undefined ||
      Math.abs(want.size.widthPt - got.widthPt) > 1 ||
      Math.abs(want.size.heightPt - got.heightPt) > 1
    ) {
      throw new Error(
        `${at} is ${got === undefined ? "missing" : describePaper(got)}, but ${want.source} is ` +
          `${describePaper(want.size)} - the merge RESIZED or ROTATED it. Nothing in this packet may scale a page.`,
      )
    }
    if (hashes[index] !== want.hash) {
      throw new Error(
        `${at} does not carry the content of ${want.source}: content stream sha256 ` +
          `${String(hashes[index])}, expected ${want.hash}.`,
      )
    }
    const gotFonts = mergedFonts[index] ?? {}
    for (const name of new Set([...Object.keys(want.fonts), ...Object.keys(gotFonts)])) {
      if (gotFonts[name] !== want.fonts[name]) {
        throw new Error(
          `${at} does not carry the glyphs of ${want.source}: font ${name} glyph hash ` +
            `${String(gotFonts[name])}, expected ${String(want.fonts[name])}.`,
        )
      }
    }
  }
}
