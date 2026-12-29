### Task 1: The markdown renderer and its slices

**Files:**
- Create: `tools/bench-packet/markdown.ts`
- Test: `tests/bench-packet/markdown.test.ts`

**Interfaces:**
- Consumes: `STYLE`, `table`, `plainTable`, `tableWithHead` from
  `../guide/guide-page.ts` (read-only).
- Produces:
  - `export function renderMarkdown(source: string, path: string): string`
  - `export function renderSlice(source: string, path: string, headings: readonly string[]): string`
  - `export function renderExcept(source: string, path: string, headings: readonly string[]): string`

  `headings` are exact `## ` heading texts without the marker. `renderSlice`
  emits those sections in the order they appear in the file; `renderExcept`
  emits every other section, preamble included.

  **Preflight ruling (controller, 2026-12-12): there is no `MarkdownSlice`
  interface.** Revision 2 declared one and **no task consumes it** — Task 8
  passes `FRONT_HEADINGS`, a `readonly string[]`, straight to `renderSlice`. An
  exported type with no consumer is what the review rubric treats as a defect,
  so it is struck rather than written and then flagged.

- [ ] **Step 1: Write the failing tests**

```ts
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
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/markdown.test.ts`
Expected: FAIL — `renderMarkdown` is not defined.

- [ ] **Step 3: Implement the three functions in `tools/bench-packet/markdown.ts`**

The supported set, measured from the two files and closed: `h1`, `h2`,
paragraphs, tables, ordered lists with lazy continuation lines, bullets, bold,
and inline code. Everything else throws naming the path, the line number and the
construct. Table cells that are empty after trimming get `class="writable"` so
the stylesheet can give them print height.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test tests/bench-packet/markdown.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add tools/bench-packet/markdown.ts tests/bench-packet/markdown.test.ts
git commit -F <message file>
```

---

