import { test, expect } from "bun:test"
import { tickDone, tickStages, tickSteps } from "../../tools/bench-packet/ticks.ts"

const STAGE = [
  "<p><strong>Stage 1: One</strong></p>",
  "<p>Fit: R1, C2</p>",
  "<table>",
  "<thead><tr><th>Net</th><th>Pins</th></tr></thead>",
  "<tbody>",
  "<tr><td>A</td><td><code>R1.1</code></td></tr>",
  "</tbody>",
  "</table>",
].join("\n")

test("a stage gets a box per fitted part, a Done column and a box per net row", () => {
  const out = tickStages(STAGE, 1)
  expect(out.split('class="box"').length - 1).toBe(3)
  expect(out).toContain("<th>Done</th>")
  expect(out).toContain('<p class="stage">')
  expect(out).toContain('<p class="fit">')
})

test("a stage count that disagrees with the Fit paragraphs refuses", () => {
  expect(() => tickStages(STAGE, 2)).toThrow(/expected one per stage/)
})

test("html with no net or open-pin table refuses", () => {
  expect(() => tickStages("<p>Fit: R1</p>", 1)).toThrow(/no net or open-pin table/)
})

test("each ordered step gets a box and a bullet does not", () => {
  const out = tickSteps('<ol start="1">\n<li>one</li>\n<li>two</li>\n</ol>\n<ul>\n<li>bullet</li>\n</ul>')
  expect(out.split('class="box"').length - 1).toBe(2)
  expect(out).toContain("<li>bullet</li>")
})

test("html with no ordered step refuses", () => {
  expect(() => tickSteps("<ul>\n<li>x</li>\n</ul>")).toThrow(/no ordered procedure step/)
})

test("the Done column's blank cells become ticks and its text cells stay", () => {
  const html = [
    "<thead><tr><th>Net</th><th>Done</th></tr></thead>",
    '<tr><td>A</td><td class="writable"></td></tr>',
    "<tr><td>B</td><td>waits</td></tr>",
  ].join("\n")
  const out = tickDone(html)
  expect(out.split('class="box"').length - 1).toBe(1)
  expect(out).toContain("<td>waits</td>")
  expect(out).not.toContain('class="writable"')
})

test("a table without a Done column refuses", () => {
  expect(() => tickDone("<thead><tr><th>Net</th></tr></thead>")).toThrow(/Done/)
})
