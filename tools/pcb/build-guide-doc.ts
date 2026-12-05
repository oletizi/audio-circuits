/**
 * THE BUILD GUIDE AS A STRUCTURE, so the printed sheet and the committed
 * markdown cannot say different things.
 *
 * **ONE DOCUMENT, TWO RENDERINGS, AND THAT IS A CORRECTION RATHER THAN A
 * DESIGN.** The first version of this tool wrote markdown directly and the
 * printable sheet came later; two generators over one board is exactly the
 * failure `tools/guide/wire-links.ts` records in this repository - two
 * generated documents contradicting each other about one part - and it is a
 * failure nobody notices, because each document is internally consistent. So
 * the sections are built ONCE, as the blocks below, and
 * `./build-guide-markdown.ts` and `./build-guide-html.ts` only choose how a
 * block looks.
 *
 * **A `tick` TABLE IS THE POINT OF THE DOCUMENT.** A build guide is worked
 * through, not read: its rows are things to do in order, each with somewhere
 * to record that it is done. The printed sheet gives them a ruled box; the
 * markdown gives them `[ ]`. A table with `tick: false` is reference - a
 * pinout, a parts order - and gets no column, because a box beside a fact
 * invites someone to tick a thing they have not done.
 *
 * **A `plot` BLOCK IS A HOLE, NOT A PICTURE.** The HTML fills it with the
 * board's own SVG; the markdown names the file it is in, because a markdown
 * file in a repository is read in a diff as often as in a browser. Neither
 * renderer draws anything.
 */

export type GuideBlock =
  | { readonly kind: "para"; readonly text: string }
  /** A bordered aside: something that changes what the reader does, not an instruction in sequence. */
  | { readonly kind: "notice"; readonly text: string }
  | {
      readonly kind: "table"
      readonly columns: readonly string[]
      readonly rows: readonly (readonly string[])[]
      /** True for a table of things to do. See this file's header. */
      readonly tick: boolean
      /** One sentence under the heading, before the table. Set only when the rows need it. */
      readonly note?: string
    }
  /** A sub-heading inside a section - the bands of the fitting order. */
  | { readonly kind: "step"; readonly title: string; readonly detail: string }
  /** Where the assembly drawing goes. */
  | { readonly kind: "plot"; readonly title: string }

export interface GuideSection {
  readonly title: string
  readonly blocks: readonly GuideBlock[]
}

export interface GuideDocument {
  readonly title: string
  /** The header rows: what this was made from, so a printed sheet names its own source. */
  readonly meta: readonly (readonly [string, string])[]
  readonly sections: readonly GuideSection[]
}

export const para = (text: string): GuideBlock => ({ kind: "para", text })
export const notice = (text: string): GuideBlock => ({ kind: "notice", text })
export const step = (title: string, detail: string): GuideBlock => ({ kind: "step", title, detail })
export const plot = (title: string): GuideBlock => ({ kind: "plot", title })

export function ticks(
  columns: readonly string[],
  rows: readonly (readonly string[])[],
  note?: string,
): GuideBlock {
  return { kind: "table", columns, rows, tick: true, note }
}

export function facts(
  columns: readonly string[],
  rows: readonly (readonly string[])[],
  note?: string,
): GuideBlock {
  return { kind: "table", columns, rows, tick: false, note }
}
