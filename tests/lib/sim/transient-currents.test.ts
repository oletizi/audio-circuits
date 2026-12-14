import { expect, test } from "bun:test"
import { runTransient } from "../../../lib/sim/transient.ts"
import type { TransientSettings, TransientTrace } from "../../../lib/sim/transient.ts"

// A common-emitter stage with collector-to-base feedback, driven by a sine through a coupling
// capacitor. The collector node carries exactly three branches: the load resistor RL (vcc to
// c), the feedback resistor RF (c to b) and Q1's collector. ngspice's resistor current is
// positive from its first node to its second, and the BJT collector current is positive into
// the collector, so KCL at c reads i(RL) = i(RF) + ic(Q1).
//
// Two deck choices keep the 1e-9 A check about the vectors rather than the solver:
// - reltol is tightened to 1e-6. At ngspice's default (1e-3) the per-sample KCL residual at
//   this 1.6 mA collector current is up to 2e-9 A: the Newton convergence tolerance, not a
//   wrong vector;
// - saving starts at 1 ms. The t = 0 sample's device currents miss KCL by about 3e-7 A (the
//   engine's initial-point values); the reference runs never save t = 0.
const deck = [
  "* transient-currents test deck",
  "VCC vcc 0 DC 12",
  "VIN in 0 SIN(0 0.01 1000)",
  "CIN in b 10u",
  "RF c b 100k",
  "RL vcc c 4.7k",
  "RB b 0 22k",
  "Q1 c b 0 QN",
  ".model QN NPN(IS=1e-14 BF=200 VAF=80 CJE=10p CJC=4p)",
  ".options reltol=1e-6",
  ".tran 1e-5 5e-3 1e-3 1e-5",
  ".end",
].join("\n")

const settings: TransientSettings = { stepSeconds: 1e-5, stopSeconds: 5e-3, saveFromSeconds: 1e-3, maxStepSeconds: 1e-5 }

function byName(traces: readonly TransientTrace[], name: string): TransientTrace {
  const t = traces.find((x) => x.node === name)
  if (t === undefined) throw new Error(`no trace ${name}`)
  return t
}

test("runTransient returns a named device current, and throws naming one the engine lacks", async () => {
  const currents = ["@q1[ic]", "@rl[i]", "@rf[i]"]
  const traces = await runTransient({ netlist: deck, nodes: ["c", "b"], currents, settings })
  expect(traces.map((t) => t.node)).toEqual(["c", "b", ...currents])
  const ic = byName(traces, "@q1[ic]")
  const rl = byName(traces, "@rl[i]")
  const rf = byName(traces, "@rf[i]")
  expect(ic.time).toEqual(byName(traces, "c").time)
  let worst = 0
  for (let i = 0; i < ic.volts.length; i++) {
    worst = Math.max(worst, Math.abs(rl.volts[i] - rf.volts[i] - ic.volts[i]))
  }
  const meanIc = ic.volts.reduce((s, v) => s + v, 0) / ic.volts.length
  console.log(`transient currents: mean ic ${meanIc} A, worst KCL residual ${worst} A`)
  expect(meanIc).toBeGreaterThan(0) // positive into the collector of a conducting NPN
  expect(worst).toBeLessThan(1e-9)

  await expect(runTransient({ netlist: deck, nodes: ["c"], currents: ["@q9[ic]"], settings }))
    .rejects.toThrow(/@q9\[ic\]/)
  await expect(runTransient({ netlist: deck, nodes: ["c"], currents: ["@q1[foo]"], settings }))
    .rejects.toThrow(/@q1\[foo\]/)
}, 60000)

test("a device only inside a subcircuit is refused before the run, naming it", async () => {
  // The only Q1 is inside the subcircuit; ngspice names it @q.x1.q1[ic], and a bare @q1[ic]
  // would hang the engine, so the refusal must come before the run (the timeout catches a hang).
  const subcktDeck = [
    "* subcircuit-only device",
    "VCC vcc 0 DC 12",
    "RL vcc c 4.7k",
    "X1 c 0 STAGE",
    ".subckt STAGE c e",
    "RB c b 470k",
    "Q1 c b e QN",
    ".ends",
    ".model QN NPN(IS=1e-14 BF=200)",
    ".tran 1e-5 5e-3 1e-3 1e-5",
    ".end",
  ].join("\n")
  await expect(runTransient({ netlist: subcktDeck, nodes: ["c"], currents: ["@q1[ic]"], settings }))
    .rejects.toThrow(/@q1\[ic\].*no element q1/)
}, 30000)
