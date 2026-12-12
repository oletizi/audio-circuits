import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { renderMarkdown, renderSlice, renderExcept } from "../../tools/bench-packet/markdown.ts"

test("renders every construct the two committed procedures use", () => {
  const lfo = readFileSync("docs/cmos-chaos-lfo/BENCH.md", "utf8")
  const drive = readFileSync("docs/vco-current-drive/BENCH.md", "utf8")
  expect(() => renderMarkdown(lfo, "docs/cmos-chaos-lfo/BENCH.md")).not.toThrow()
  expect(() => renderMarkdown(drive, "docs/vco-current-drive/BENCH.md")).not.toThrow()
})

test("refuses each unsupported construct, naming the line number", () => {
  // Each pair is [source, the construct's name]. Every construct sits on line 3
  // of the fixture below, which is what the assertion pins.
  for (const [source, construct] of [
    ["```ts\ncode\n```", "fenced code block"],
    ["[a](http://x)", "link"],
    ["![a](x.png)", "image"],
    ["> quoted", "blockquote"],
    ["*italic*", "italic"],
    ["<b>raw</b>", "raw HTML"],
  ] as const) {
    expect(() => renderMarkdown(`# T\n\n${source}\n`, "t.md")).toThrow(/t\.md:3/)
    expect(() => renderMarkdown(`# T\n\n${source}\n`, "t.md")).toThrow(new RegExp(construct))
  }
})

test("a slice heading that is absent refuses, naming the heading", () => {
  expect(() => renderSlice("# T\n\n## Parts\n\nx\n", "t.md", ["Parts", "Cautions"]))
    .toThrow(/Cautions/)
})

test("slice and except partition the document", () => {
  const src = "# T\n\npre\n\n## A\n\na\n\n## B\n\nb\n"
  expect(renderSlice(src, "t.md", ["A"])).toContain(">A<")
  expect(renderSlice(src, "t.md", ["A"])).not.toContain(">B<")
  expect(renderExcept(src, "t.md", ["A"])).toContain(">B<")
  expect(renderExcept(src, "t.md", ["A"])).not.toContain(">A<")
})

test("a blank table cell carries the writable class", () => {
  expect(renderMarkdown("# T\n\n| A | B |\n| --- | --- |\n| x | |\n", "t.md"))
    .toContain('class="writable"')
})

test("an ordered list joins lazy continuation lines into its item", () => {
  const html = renderMarkdown("# T\n\n1. one\ncontinued\n2. **two** and `code`\n", "t.md")
  expect(html).toContain("<li>one continued</li>")
  expect(html).toContain("<li><strong>two</strong> and <code>code</code></li>")
})

test("a refusal beyond line 3 names that line, and a slice keeps preamble out", () => {
  expect(() => renderMarkdown("# T\n\n## A\n\nfine\n\n*x*\n", "t.md")).toThrow(/t\.md:7/)
  const src = "# T\n\npre\n\n## A\n\na\n"
  expect(renderSlice(src, "t.md", ["A"])).not.toContain("pre")
  expect(renderExcept(src, "t.md", ["A"])).toContain("pre")
})
