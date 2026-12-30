import { test, expect } from "bun:test"
import { compareOrders, parseArgs, parseOrder } from "../../tools/bom/compare-orders.ts"

// Every price below is invented for this test and says nothing about a real part.
const PARTS_HEADER = "| Part | Covers | Total | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |"
const RULE = "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"
const mouser = (mpn: string): string => `[Mouser (standard)](https://example.test/m/${mpn}) (checked 2026-01-01)`
const digikey = (mpn: string): string => `[Digi-Key (standard)](https://example.test/d/${mpn}) (checked 2026-01-01)`

// Old format: two sites per line, part ids carry no site, no Order site section.
const OLD = [
  "# set bill of materials",
  "",
  "## Parts",
  "",
  PARTS_HEADER,
  RULE,
  `| cap-c0g | board-a (1): C1 | 1 | 2<br>2 | 1 nF C0G | Acme C0G | ${mouser("c0g")}<br>${digikey("c0g")} | 0.50 USD<br>0.55 USD | 1.00 USD<br>1.10 USD |`,
  `| res-1m5 | board-a (2): R1, R2 | 2 | 100<br>100 | 1.5M | Acme R | ${mouser("r")}<br>${digikey("r")} | 0.05 USD<br>0.04 USD | 5.00 USD<br>4.00 USD |`,
  `| socket-8 | board-a (1): DIP-8 socket under U1 (invented) | 1 | 2<br>2 | socket | Acme S | ${mouser("s")}<br>${digikey("s")} | 0.20 USD<br>0.20 USD | 0.40 USD<br>0.40 USD |`,
  `| gone-part | board-a (1): D9 | 1 | 1 | diode | Acme D | ${mouser("d")} | 0.10 USD | 0.10 USD |`,
  "",
  "## Totals",
  "",
  "| Supplier | Currency | Total |",
  "| --- | --- | --- |",
  "| Digi-Key | USD | 5.50 |",
  "| Mouser | USD | 6.50 |",
  "",
].join("\n")

// New format: one site per line, the id carries "@Site", and it has the Order site section.
const NEW = [
  "# set bill of materials",
  "",
  "## Parts",
  "",
  PARTS_HEADER,
  RULE,
  `| cap-x7r@Mouser | board-a (1): C1 | 1 | 2 | 1 nF X7R | Acme X7R | ${mouser("x7r")} | 0.20 USD | 0.40 USD |`,
  `| res-1m5-koa@Digi-Key | board-a (1): R1<br>board-a (1): R2 | 2 | 3 | 1.5M | Acme R | ${digikey("koa")} | 0.01 USD | 0.03 USD |`,
  `| socket-8@Mouser | board-a (1): DIP-8 socket under U1 (invented) | 1 | 2 | socket | Acme S | ${mouser("s")} | 0.20 USD | 0.40 USD |`,
  `| new-part@Mouser | board-a (1): D10 | 1 | 1 | diode | Acme D | ${mouser("d10")} | 0.30 USD | 0.30 USD |`,
  "",
  "## Totals",
  "",
  "| Supplier | Currency | Total |",
  "| --- | --- | --- |",
  "| Digi-Key | USD | 0.03 |",
  "| Mouser | USD | 1.10 |",
  "",
  "## Order site",
  "",
  "Primary site: Mouser.",
  "",
].join("\n")

const LABELS = { old: "old", new: "new" }

test("reads the old format: both sites per line, the totals table", () => {
  const order = parseOrder(OLD, "old")
  expect(order.lines).toHaveLength(4)
  expect(order.lines[0].buys.map((b) => `${b.site}:${b.cost}`)).toEqual(["Mouser:1", "Digi-Key:1.1"])
  expect(order.lines[1].covers).toEqual(["board-a:R1", "board-a:R2"])
  expect(order.totals).toEqual([
    { site: "Digi-Key", currency: "USD", total: 5.5 },
    { site: "Mouser", currency: "USD", total: 6.5 },
  ])
})

test("reads the new format: the site suffix is dropped from the part id, one site per line", () => {
  const order = parseOrder(NEW, "new")
  expect(order.lines[0].part).toBe("cap-x7r")
  expect(order.lines[0].buys.map((b) => b.site)).toEqual(["Mouser"])
})

test("matches lines by designator, prices a changed part at its new site, and prints added and removed lines", () => {
  const text = compareOrders(OLD, NEW, [], LABELS)
  expect(text).toContain("part changed board-a:C1: old cap-c0g")
  expect(text).toContain("new cap-x7r [Mouser buy 2 line 0.40 USD]; saving at Mouser: 0.60 USD")
  // Two old designators 1:1 with two new lines in one group: the saving is the old Digi-Key line against the new one.
  expect(text).toContain("saving at Digi-Key: 3.97 USD")
  expect(text).toContain("same part board-a:DIP-8 socket under U1 (invented)")
  expect(text).toContain("REMOVED board-a:D9")
  expect(text).toContain("ADDED board-a:D10")
})

test("prints each order's totals by supplier and currency", () => {
  const text = compareOrders(OLD, NEW, [], LABELS)
  expect(text).toContain("Order totals, old")
  expect(text).toContain("- Digi-Key USD 5.50")
  expect(text).toContain("- Mouser USD 1.10")
})

test("a highlighted designator is shown old against new, and an absent one says so", () => {
  const text = compareOrders(OLD, NEW, ["board-a:C1", "board-a:D9"], LABELS)
  expect(text).toContain("board-a:C1: old cap-c0g")
  expect(text).toContain("board-a:D9: old gone-part [Mouser buy 1 line 0.10 USD] -> new not in this order")
})

test("refuses a Parts table whose header it does not recognise, naming the header", () => {
  const changed = OLD.replace(PARTS_HEADER, "| Part | Covers | Qty |")
  expect(() => parseOrder(changed, "old")).toThrow(/\| Part \| Covers \| Qty \|[\s\S]*does not recognise/)
})

test("refuses a BOM.md with no Totals section", () => {
  expect(() => parseOrder(OLD.replace("## Totals", "## Sums"), "old")).toThrow(/no "## Totals" section/)
})

test("refuses a line whose price columns do not line up with its site links", () => {
  const broken = OLD.replace("1.00 USD<br>1.10 USD", "1.00 USD")
  expect(() => parseOrder(broken, "old")).toThrow(/must line up one per site/)
})

test("refuses one designator covered by two lines of one order", () => {
  const twice = OLD.replace("board-a (2): R1, R2", "board-a (2): C1, R2")
  expect(() => compareOrders(twice, NEW, [], LABELS)).toThrow(/covered by two lines/)
})

// The current format: the catalog id and the site in separate columns, each Covers row naming the
// requirement its line states.
const SITE_HEADER = "| Part | Site | Covers | Total | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |"
const CURRENT = [
  "## Parts",
  "",
  SITE_HEADER,
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  `| cap-x7r | Mouser | board-a (1) [supply tol<=10%]: C1 | 1 | 2 | 1 nF X7R | Acme X7R | ${mouser("x7r")} | 0.20 USD | 0.40 USD |`,
  `| socket-8 | Mouser | board-a (1) [extra]: DIP-8 socket under U1 (invented) | 1 | 2 | socket | Acme S | ${mouser("s")} | 0.20 USD | 0.40 USD |`,
  "",
  "## Totals",
  "",
  "| Supplier | Currency | Total |",
  "| --- | --- | --- |",
  "| Mouser | USD | 0.80 |",
  "",
].join("\n")

test("reads the current format: a Site column, and a requirement label on each Covers row", () => {
  const order = parseOrder(CURRENT, "current")
  expect(order.lines.map((line) => line.part)).toEqual(["cap-x7r", "socket-8"])
  expect(order.lines[0].covers).toEqual(["board-a:C1"])
  expect(order.lines[1].covers).toEqual(["board-a:DIP-8 socket under U1 (invented)"])
  expect(compareOrders(OLD, CURRENT, [], LABELS)).toContain("part changed board-a:C1: old cap-c0g")
})

test("refuses a Covers row whose count disagrees with the designators it lists", () => {
  const miscounted = OLD.replace("board-a (2): R1, R2", "board-a (3): R1, R2")
  expect(() => parseOrder(miscounted, "old")).toThrow(/Covers segment "board-a \(3\): R1, R2" says 3 but lists 2/)
})

test("an extra described in words is matched across the orders by its words, not by a designator", () => {
  const text = compareOrders(OLD, NEW, ["board-a:DIP-8 socket under U1 (invented)"], LABELS)
  expect(text).toContain("same part board-a:DIP-8 socket under U1 (invented): old socket-8")
  expect(text).toContain("board-a:DIP-8 socket under U1 (invented): old socket-8 [Mouser buy 2 line 0.40 USD; Digi-Key buy 2 line 0.40 USD] -> new socket-8")
  const renamed = NEW.replace("DIP-8 socket under U1 (invented)", "DIP-8 socket, open frame (invented)")
  const apart = compareOrders(OLD, renamed, [], LABELS)
  expect(apart).toContain("REMOVED board-a:DIP-8 socket under U1 (invented)")
  expect(apart).toContain("ADDED board-a:DIP-8 socket, open frame (invented)")
})

test("parses its arguments: two positionals and any number of --highlight board:designator", () => {
  expect(parseArgs(["abc123", "boards/s", "--highlight", "b:C1", "--highlight", "b:R2"])).toEqual({
    oldCommit: "abc123", setDir: "boards/s", watch: ["b:C1", "b:R2"],
  })
  expect(parseArgs(["--highlight", "b:C1", "abc123", "boards/s"]).watch).toEqual(["b:C1"])
  expect(() => parseArgs(["abc123"])).toThrow(/usage: bun tools\/bom\/compare-orders.ts/)
  expect(() => parseArgs(["abc123", "boards/s", "extra"])).toThrow(/usage:/)
  expect(() => parseArgs(["abc123", "boards/s", "--highlight"])).toThrow(/--highlight takes <board>:<designator>/)
  expect(() => parseArgs(["abc123", "boards/s", "--highlight", "C1"])).toThrow(/--highlight takes <board>:<designator>/)
})

test("a cell holding an escaped pipe, as a requirement label can, is one cell", () => {
  const piped = CURRENT.replace("[supply tol<=10%]", "[audio-coupling dielectric=C0G\\|film]")
  const order = parseOrder(piped, "current")
  expect(order.lines[0].covers).toEqual(["board-a:C1"])
  expect(order.lines[0].buys.map((buy) => buy.cost)).toEqual([0.4])
})
