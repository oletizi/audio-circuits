/**
 * Build stages for the bench packet: the order a person stuffs parts in, the
 * nets that become complete at each step, and the assertion that keeps that
 * hand-authored list in step with the circuit model.
 *
 * A stage list is judgement, so a part or a connection can go missing from it
 * without anything downstream noticing: the packet is paper. Coverage therefore
 * compares three things as SET EQUALITY against the model, never as counts and
 * never as presence. Pin counts and pin presence both survive two connections
 * being exchanged, which is how an earlier plan on this branch shipped a ports
 * test that let the audio input and output be swapped with every test green.
 *
 * What each comparison protects. The stage list holds refs and no pins, so it
 * cannot itself exchange two nets. The ref-versus-designators comparison and
 * renderStages refusing a pin whose ref is in no stage are independent of the
 * render: they check the hand-authored list against the model. The net-set and
 * open-pin comparisons inside assertStageCoverage compare the render with the
 * intent it was rendered from, so they establish that printing and parsing
 * round-trip; they do not check the intent against anything. They bite on a
 * different intent only through assertPrintedMatches, given text rendered from
 * another source.
 *
 * A net prints in the stage where the last of its pins' parts is fitted. It is
 * printed as one row naming every pin and states no topology: whether the
 * pins are chained, starred or railed is placement, and that is the builder's
 * call at the bench.
 */
import type { CopperheadIntent } from "../draught/intent-from-network.ts"

export interface BuildStage {
  readonly title: string
  /** Reference designators fitted in this stage. */
  readonly refs: readonly string[]
  /** A physical caution that belongs to this stage, and nothing else. */
  readonly note?: string
}

const NET_HEADER = "| Net | Pins |"
const OPEN_HEADER = "| Pin |"
const OPEN_HEADING = "Pins left open"

function refOf(pin: string): string {
  const dot = pin.indexOf(".")
  if (dot <= 0) {
    throw new Error(
      `pin "${pin}" is not of the form REF.PIN. Intent nets name pins by reference designator and ` +
        "KiCad pin number (see tools/draught/intent-from-network.ts); a pin without both cannot be " +
        "assigned to a stage and is not defaulted to one.",
    )
  }
  return pin.slice(0, dot)
}

function stageIndexByRef(stages: readonly BuildStage[]): Map<string, number> {
  const index = new Map<string, number>()
  stages.forEach((stage, i) => {
    for (const ref of stage.refs) {
      if (index.has(ref)) {
        throw new Error(
          `${ref} appears in more than one build stage ("${stages[index.get(ref) ?? 0]?.title}" and ` +
            `"${stage.title}"). Remove it from one in BUILD_STAGES (the circuit's *.packet.ts): a part ` +
            "is fitted once.",
        )
      }
      index.set(ref, i)
    }
  })
  return index
}

function codePins(pins: readonly string[]): string {
  return [...pins].sort().map((p) => `\`${p}\``).join(" ")
}

/** Markdown in the bench packet's closed set: bold paragraphs and pipe tables. */
export function renderStages(stages: readonly BuildStage[], intent: CopperheadIntent): string {
  const stageOf = stageIndexByRef(stages)
  const netsByStage = new Map<number, string[]>()
  for (const net of intent.nets) {
    let last = -1
    for (const pin of net.pins) {
      const ref = refOf(pin)
      const at = stageOf.get(ref)
      if (at === undefined) {
        throw new Error(
          `net ${net.name} has pin ${pin} but ${ref} is in no build stage. Add ${ref} to a stage in ` +
            "BUILD_STAGES (the circuit's *.packet.ts); a net is printed where its last part is fitted, " +
            "so an unstaged part has no place to print.",
        )
      }
      last = Math.max(last, at)
    }
    if (last < 0) throw new Error(`net ${net.name} has no pins, so there is no stage to print it in.`)
    const rows = netsByStage.get(last) ?? []
    rows.push(`| ${net.name} | ${codePins(net.pins)} |`)
    netsByStage.set(last, rows)
  }

  const out: string[] = []
  stages.forEach((stage, i) => {
    out.push(`**Stage ${i + 1}: ${stage.title}**`, "")
    out.push(`Fit: ${stage.refs.join(", ")}`, "")
    if (stage.note !== undefined) out.push(stage.note, "")
    const rows = netsByStage.get(i)
    if (rows === undefined) {
      out.push("No net is completed by this stage.", "")
    } else {
      out.push(NET_HEADER, "| --- | --- |", ...rows, "")
    }
  })
  out.push(`**${OPEN_HEADING}**`, "")
  if (intent.noConnect.length === 0) {
    out.push("None: this circuit has no pin that is deliberately left open.", "")
  } else {
    out.push(OPEN_HEADER, "| --- |", ...[...intent.noConnect].sort().map((p) => `| \`${p}\` |`), "")
  }
  return out.join("\n")
}

interface Printed {
  readonly nets: Map<string, Set<string>>
  readonly open: Set<string>
}

function parsePrinted(text: string): Printed {
  const nets = new Map<string, Set<string>>()
  const open = new Set<string>()
  let inOpen = false
  for (const line of text.split("\n")) {
    if (line.startsWith("**") && !line.startsWith("**Stage ")) inOpen = line === `**${OPEN_HEADING}**`
    if (line.startsWith("**Stage ")) inOpen = false
    if (!line.startsWith("| ") || line === NET_HEADER || line === OPEN_HEADER || line.startsWith("| ---")) continue
    const cells = line.split("|").slice(1, -1).map((c) => c.trim())
    const pins = (cell: string): string[] => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1] ?? "")
    if (inOpen) {
      for (const p of pins(cells[0] ?? "")) open.add(p)
    } else {
      const name = cells[0] ?? ""
      if (nets.has(name)) throw new Error(`net ${name} is printed in more than one row of the build stages.`)
      nets.set(name, new Set(pins(cells[1] ?? "")))
    }
  }
  return { nets, open }
}

function difference<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): T[] {
  return [...a].filter((x) => !b.has(x)).sort()
}

/** Compares printed stage text with the intent, as sets, and throws naming each difference. */
export function assertPrintedMatches(printedText: string, intent: CopperheadIntent): void {
  const printed = parsePrinted(printedText)
  const problems: string[] = []
  const modelNames = new Set(intent.nets.map((n) => n.name))
  for (const name of difference(modelNames, new Set(printed.nets.keys()))) {
    problems.push(`net ${name} is in the model and is not printed`)
  }
  for (const name of difference(new Set(printed.nets.keys()), modelNames)) {
    problems.push(`net ${name} is printed and is not in the model`)
  }
  for (const net of intent.nets) {
    const got = printed.nets.get(net.name)
    if (got === undefined) continue
    const want = new Set(net.pins)
    for (const p of difference(want, got)) problems.push(`net ${net.name}: pin ${p} is in the model and is not printed on it`)
    for (const p of difference(got, want)) problems.push(`net ${net.name}: pin ${p} is printed on it and is not on it in the model`)
  }
  const wantOpen = new Set(intent.noConnect)
  for (const p of difference(wantOpen, printed.open)) problems.push(`open pin ${p} is in the model and is not printed as left open`)
  for (const p of difference(printed.open, wantOpen)) problems.push(`open pin ${p} is printed as left open and is not open in the model`)
  if (problems.length > 0) {
    throw new Error(
      `the printed build stages differ from the circuit model:\n  ${problems.join("\n  ")}\n` +
        "Fix the stage list in the circuit's *.packet.ts or the model; the printed list is not " +
        "adjusted to fit, because the packet is paper and nothing downstream would catch it.",
    )
  }
}

/**
 * Throws, naming what differs, unless the stages' refs equal `designators`, every net's
 * printed pins equal the intent's, and the printed open pins equal `intent.noConnect`.
 */
export function assertStageCoverage(
  stages: readonly BuildStage[],
  intent: CopperheadIntent,
  designators: readonly string[],
): void {
  const staged = stages.flatMap((s) => s.refs)
  const problems: string[] = []
  const seen = new Set<string>()
  for (const ref of staged) {
    if (seen.has(ref)) problems.push(`${ref} is in more than one build stage`)
    seen.add(ref)
  }
  const model = new Set(designators)
  for (const ref of difference(model, seen)) problems.push(`${ref} is in the model and in no build stage`)
  for (const ref of difference(seen, model)) problems.push(`${ref} is in a build stage and is not in the model`)
  if (problems.length > 0) {
    throw new Error(
      `the build stages do not cover the model's designators:\n  ${problems.join("\n  ")}\n` +
        "Edit BUILD_STAGES in the circuit's *.packet.ts so every designator in DESIGNATORS appears once.",
    )
  }
  assertPrintedMatches(renderStages(stages, intent), intent)
}
