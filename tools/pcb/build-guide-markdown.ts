/**
 * THE BUILD GUIDE AS MARKDOWN, for the copy committed at
 * `docs/pt2399-core/BUILD.md`.
 *
 * It renders `./build-guide-doc.ts`'s blocks and decides nothing about them.
 * A `tick` table gets a leading `[ ]` column, because the markdown copy is read
 * in a diff at least as often as it is read on a bench and an unticked box is
 * the one thing a reader has to be able to see there. A `plot` block NAMES the
 * drawing rather than embedding it: markdown has nowhere to put an SVG that a
 * diff can read.
 */
import type { GuideBlock, GuideDocument } from "./build-guide-doc.ts"

/** The file the `plot` block points at. Written by `make build-guide-pt2399-core`. */
export const PLOT_PATH = "build/pcb/pt2399-core/assembly-top.pdf"

function cells(values: readonly string[]): string {
  return `| ${values.map((v) => (v === "" ? "-" : v)).join(" | ")} |`
}

function block(b: GuideBlock): readonly string[] {
  if (b.kind === "para") return [b.text, ""]
  if (b.kind === "notice") return [`> **Note.** ${b.text}`, ""]
  if (b.kind === "step") return [`**${b.title}** - ${b.detail}`, ""]
  if (b.kind === "plot") {
    return [
      `${b.title} The drawing is \`${PLOT_PATH}\`, written by the same command that writes this file; print it at ` +
        "100% and it lies 1:1 against the board.",
      "",
    ]
  }
  // The box column gets a NAME in markdown and none in HTML, because the two
  // are read differently: the printed sheet shows an empty ruled box under an
  // empty header and it is obvious what it is for, while a markdown table with
  // a blank first header renders a stray "-" there in most viewers.
  const columns = b.tick ? ["Done", ...b.columns] : [...b.columns]
  const rows = b.rows.map((row) => cells(b.tick ? ["[ ]", ...row] : row))
  return [
    ...(b.note === undefined ? [] : [`*${b.note}*`, ""]),
    cells(columns),
    cells(columns.map(() => "---")),
    ...rows,
    "",
  ]
}

export function renderMarkdown(doc: GuideDocument): string {
  const lines: string[] = [
    `# ${doc.title}`,
    "",
    "**This file is generated. Do not edit it.** Every designator, value, hole spacing, net and clearance in it is",
    "read off the board and the circuit model on the run that writes it.",
    "",
    ...doc.meta.map(([key, value]) => `- **${key}**: \`${value}\``),
    "",
  ]
  doc.sections.forEach((section, index) => {
    lines.push(`## ${index + 1}. ${section.title}`, "")
    for (const b of section.blocks) lines.push(...block(b))
  })
  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`
}
