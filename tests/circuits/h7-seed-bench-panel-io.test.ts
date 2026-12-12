/**
 * The h7 Seed bench board's panel, I/O and Seed sockets (h7 Seed prototype plan, Task 9): `panelBlock()`, `ioBlock()` and
 * `seedBlock()` in circuits/h7-seed-bench/blocks/, composed with Task 5's `powerBlock()` and Task 8's `bypassBlock()`
 * so every load is traced to the supply that feeds it. Rulings CR-SEED-PANEL, CR-SEED-PULL-UPS, CR-SEED-IO,
 * CR-SEED-MIDI, CR-SEED-USB, CR-SEED-HW-REV and CR-SEED-IO-PARTS in docs/h7-seed-prototype/decisions.md.
 */
import { describe, expect, test } from "bun:test"
import { isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { circuit } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { loadContract } from "../../circuits/h7-platform/contract.ts"
import { checkInterface } from "../../circuits/h7-platform/interface-check.ts"
import { HW_REV_STRAP } from "../../circuits/h7-platform/pedal-rulings.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-bench/footprint-library.ts"
import { bypassBlock } from "../../circuits/h7-seed-bench/blocks/bypass.ts"
import { POWER_NETS, powerBlock } from "../../circuits/h7-seed-bench/blocks/power.ts"
import { prefixedName } from "../../lib/model/include.ts"
import { CONTROL_FITS, PANEL_PORTS, panelBlock } from "../../circuits/h7-seed-bench/blocks/panel.ts"
import { JUNCTIONS } from "../../circuits/h7-seed-bench/junctions.ts"
import { JUNCTION_FOOTPRINTS } from "../../circuits/h7-seed-bench/junction-footprints.ts"
import {
  HW_REV_PROTOTYPE, IO_PORTS, MIDI_TRS_TYPE_A, USB_LINKS, USB_NOTES, ioBlock,
} from "../../circuits/h7-seed-bench/blocks/io.ts"
import { SEED_SOCKETS, seedBlock } from "../../circuits/h7-seed-bench/blocks/seed.ts"
import {
  CA033_WORST_CASE_LOOP_A, HC125_INPUT, MIDI_IN_FIGURES, SEED_GPIO, detectHighRatio, midiLoopCurrentMin, midiTxSeries, hwRevBand, ledCurrentMax, midiGateCurrentMax, midiGateTurnOffS, midiInForwardCurrent,
  midiLoopCurrentMax, midiShortCurrentMax, rail3v3CapacitanceF,
} from "../../circuits/h7-seed-bench/panel-io-figures.ts"
import { PIN38_NET, pin38Findings, supplyRoot } from "../../circuits/h7-seed-bench/pin38.ts"
import { fittedNetwork } from "../../circuits/h7-seed-bench/population.ts"
import type { PopulationManifest } from "../../circuits/h7-seed-bench/population.ts"
import { OPEN_PART_CHOICES } from "../../circuits/h7-seed-bench/parts.ts"
import { OFF_BOARD } from "../../circuits/h7-seed-bench/off-board.ts"
import { assembleRig } from "../../circuits/h7-seed-bench/rig.ts"
import { R78E_3V3, rail3v3Budget } from "../../circuits/h7-seed-bench/supplies.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
/** The R-78E's output as the composed board names it: the power block's private 3V3_PROTO. */
const RAIL = prefixedName("power", POWER_NETS.rail3v3)

/** The blocks this task joins to, each port bound to the root net of its own name (ruling D). */
function board(): Network {
  const b = circuit()
  const blocks: ReadonlyArray<readonly [string, Network]> = [
    ["seed", seedBlock()], ["panel", panelBlock()], ["io", ioBlock()], ["power", powerBlock()], ["bypass", bypassBlock()],
  ]
  const roots = new Set<string>()
  for (const [prefix, n] of blocks) {
    b.include(prefix, n, Object.fromEntries(Object.keys(n.ports).map((p) => [p, p])))
    for (const p of Object.keys(n.ports)) roots.add(p)
  }
  for (const r of [...roots].sort()) b.port(r, r)
  return b.done()
}

function byId(n: Network, id: string): Component {
  const c = n.components.find((x) => x.id === id)
  if (c === undefined) throw new Error(`no component ${id}`)
  return c
}

function pinNet(c: Component, pin: string): string {
  for (const u of c.units) {
    const p = u.pins[pin]
    if (p !== undefined) return p.kind === "net" ? p.net : "NC"
  }
  const p = c.pins[pin]
  if (p === undefined) throw new Error(`${c.id} has no pin ${pin}`)
  return p.kind === "net" ? p.net : "NC"
}

/** Every (component id, pin) on `net`. */
function members(n: Network, net: string): string[] {
  const out: string[] = []
  for (const c of n.components) {
    for (const [pin, conn] of Object.entries(c.pins)) if (conn.kind === "net" && conn.net === net) out.push(`${c.id}.${pin}`)
    for (const u of c.units) for (const [pin, conn] of Object.entries(u.pins)) if (conn.kind === "net" && conn.net === net) out.push(`${c.id}.${pin}`)
  }
  return out.sort()
}

describe("the blocks", () => {
  test("ports are the root nets they join (ruling D)", () => {
    expect(Object.keys(panelBlock().ports).sort()).toEqual([...PANEL_PORTS].sort())
    expect(Object.keys(ioBlock().ports).sort()).toEqual([...IO_PORTS].sort())
    expect(PANEL_PORTS).toContain("3V3_PU")
    expect(PANEL_PORTS).not.toContain(PIN38_NET)
    expect(IO_PORTS).not.toContain(PIN38_NET)
  })

  /**
   * The only components with no part number are the bench's junctions (CR-BENCH-JUNCTION-IDS): rows of pads a lab wire is
   * soldered to, no part fitted. Named by id from `JUNCTIONS`, not by kind or footprint, so another part losing its MPN
   * still fails; and each is held to its own junction footprint.
   */
  const junctionFootprint = (block: string): ReadonlyMap<string, string> =>
    new Map(JUNCTIONS.filter((g) => g.block === block).map((g) => [g.id, JUNCTION_FOOTPRINTS[Object.keys(g.pins).join("-")] ?? "<no junction footprint>"]))

  for (const [name, make] of [["panel", panelBlock], ["io", ioBlock], ["seed", seedBlock]] as const) {
    test(`${name}: every component is through-hole, carries a part number (or is a named junction) and states its source`, () => {
      const junctions = junctionFootprint(name)
      for (const c of make().components) {
        const fp = c.part?.footprint
        if (fp === undefined) throw new Error(`${c.id} has no footprint`)
        expect(isThroughHole(fp, DIR, PROJECT_FOOTPRINT_LIBRARIES)).toBe(true)
        const junction = junctions.get(c.id)
        if (junction !== undefined) {
          expect({ id: c.id, mpn: c.part?.mpn, fp }).toEqual({ id: c.id, mpn: undefined, fp: junction })
        } else {
          expect(c.part?.mpn ?? "").not.toBe("")
        }
        expect(c.provenance?.source ?? "").not.toBe("")
      }
    })
  }

  test("panel and io: the no-part exemption names exactly each block's junctions, all present", () => {
    for (const [name, make] of [["panel", panelBlock], ["io", ioBlock]] as const) {
      const ids = make().components.filter((c) => c.part?.mpn === undefined).map((c) => c.id).sort()
      expect(ids).toEqual([...junctionFootprint(name).keys()].sort())
    }
  })

  // Forked: the test that each cited ruling is a heading in the prototype's decisions.md is not copied, since the bench
  // does not read that file (FORK.md).
})

describe("every contract signal the spec's Per function table names reaches its function", () => {
  const n = board()
  // [contract signal, component id, pin] : the function's first part on that signal.
  const reach: ReadonlyArray<readonly [string, string, string]> = [
    ...[1, 2, 3, 4, 5, 6].flatMap((k) => [[`POS${k}`, `panel_r_pos${k}`, "b"], [`POS${k}`, `panel_c_pos${k}`, "a"]] as const),
    ...[1, 2, 3, 4, 5, 6].map((k) => ["VREF_A", `panel_jn_pos${k}`, "VREF"] as const),
    ["FSW1", "panel_r_fsw1", "b"], ["FSW2", "panel_r_fsw2", "b"],
    ["LED1", "panel_r_led1_g", "a"], ["LED2", "panel_r_led2_g", "a"],
    ["EXPR_TIP", "io_r_exp_out", "b"], ["EXPR_DETECT", "io_r_det", "b"], ["HW_REV", "io_r_hwrev_top", "b"],
    ["VREF_A", "io_d_refblk", "anode"], ["VREF_A", "io_u_exp", "v+"],
    ["MIDI_UART_TX", "io_r_txs", "a"], ["MIDI_UART_RX", "io_u_midiin", "4"],
    ["USB_DM", "io_usb_links", USB_LINKS.dm[0]], ["USB_DP", "io_usb_links", USB_LINKS.dp[0]], ["USB_VBUS_SENSE", "io_r_vbus_top", "b"],
    ["SPARE1", "io_j_spare", "1"], ["SPARE2", "io_j_spare", "2"], ["SPARE3", "io_j_spare", "3"], ["SPARE4", "io_j_spare", "4"],
    ["SPARE5", "io_j_spare", "5"], ["EXP_I2C_SCL", "io_j_spare", "6"], ["EXP_I2C_SDA", "io_j_spare", "7"],
    ["RELAY_EN", "bypass_r_relay_en", "a"], ["VIN_MOD", "power_d_mod", "cathode"],
  ]
  for (const [signal, id, pin] of reach) {
    test(`${signal} reaches ${id}.${pin}`, () => {
      expect(pinNet(byId(n, id), pin)).toBe(signal)
    })
  }

  test("the Seed sockets carry every contract pin's signal, pins 16-19 on the Seed-audio nets (interface check, prototype)", () => {
    const report = checkInterface(n, "prototype", { J_MOD_A: `seed_${SEED_SOCKETS.a}`, J_MOD_B: `seed_${SEED_SOCKETS.b}` })
    expect(report.mismatches).toEqual([])
  })

  test("GND pins 20 and 40 are one net (S-4)", () => {
    expect(pinNet(byId(n, `seed_${SEED_SOCKETS.a}`), "20")).toBe("GND")
    expect(pinNet(byId(n, `seed_${SEED_SOCKETS.b}`), "20")).toBe("GND")
  })

  test("pin 11 USB_EN_N drives nothing: only its socket pad is on it, and the note says so", () => {
    expect(members(n, "USB_EN_N")).toEqual([`seed_${SEED_SOCKETS.a}.11`])
    expect(USB_NOTES.some((s) => s.includes("USB_EN_N") && s.includes("drives nothing"))).toBe(true)
  })
})

describe("no relay, LED, MIDI OUT or pull-up current is drawn from Seed pin 38", () => {
  /** The all-buttons rig: the buttons and footswitches are off the board, wired to junctions (bench plan Task 3). */
  const n = assembleRig(board(), OFF_BOARD, ["button", "button", "button", "button", "button", "button"])

  test("the bare blocks, whose buttons are off the board, are refused naming a junction rather than traced with no pull-ups", () => {
    expect(() => pin38Findings(board())).toThrow(/panel_jn_pos1.*panel_sw_btn1/)
  })

  test("pin 38's net is the contract's", () => {
    expect(loadContract().pins.find((p) => p.pin === 38)?.signal).toBe(PIN38_NET)
  })

  test("every LED anode, relay coil, MIDI OUT loop and gate pull-up, switch pull-up and MIDI logic supply traces to the R-78E's 3V3_PROTO, not pin 38", () => {
    const f = pin38Findings(n)
    expect(f.findings).toEqual([])
    // two LEDs, two coils, Q_MIDI's source and R_MGP, six button and two footswitch pull-ups, R_TXPU and R_RD,
    // and the two MIDI logic parts' supply pins.
    expect(f.traced.map((t) => t.role).sort()).toEqual([
      ...Array<string>(2).fill("LED anode"), ...Array<string>(2).fill("relay coil"), "MIDI OUT loop", "MIDI OUT gate pull-up",
      ...Array<string>(8).fill("switch pull-up"), "MIDI TX pull-up", "MIDI RX pull-up", ...Array<string>(2).fill("MIDI logic supply"),
    ].sort())
    for (const t of f.traced) expect(t.root).toBe(RAIL)
  })

  test("nothing on the board but the Seed socket is on pin 38's net", () => {
    expect(members(n, PIN38_NET)).toEqual([`seed_${SEED_SOCKETS.b}.18`])
  })

  test("negative control: a button pull-up moved onto the pin-38 net is reported", () => {
    const bad: Network = {
      ...n,
      components: n.components.map((c) => c.id !== "panel_r_pu1" ? c : {
        ...c, units: c.units.map((u) => ({ ...u, pins: { ...u.pins, a: { kind: "net", net: PIN38_NET } } })),
      }),
    }
    const f = pin38Findings(bad)
    // the sweep catches the pin, and the trace names the net the pull-up is fed from
    expect(f.findings).toContain(`panel_r_pu1.a is on ${PIN38_NET}, Seed pin 38 (contract S-2)`)
    expect(f.findings).toContain(`switch pull-up panel_r_pu1 is fed from ${PIN38_NET}, Seed pin 38 (contract S-2)`)
  })

  test("supplyRoot follows the 0 ohm branch links back to 3V3_PROTO", () => {
    expect(supplyRoot(n, "3V3_PU")).toBe(RAIL)
    expect(supplyRoot(n, "V_LED")).toBe(RAIL)
  })
})

describe("the USB data links", () => {
  const n = board()

  test("usb_links lies in series on both data lines: each Seed pin reaches the receptacle only through it", () => {
    expect(USB_LINKS.id).toBe("usb_links")
    const links = `io_${USB_LINKS.id}`
    expect(members(n, "USB_DM")).toEqual([`${links}.${USB_LINKS.dm[0]}`, `seed_${SEED_SOCKETS.b}.16`].sort())
    expect(members(n, "USB_DP")).toEqual([`${links}.${USB_LINKS.dp[0]}`, `seed_${SEED_SOCKETS.b}.17`].sort())
    const far = (pin: string) => pinNet(byId(n, links), pin)
    expect(members(n, far(USB_LINKS.dm[1]))).toEqual([`${links}.${USB_LINKS.dm[1]}`, "io_j_usb.A7", "io_j_usb.B7"].sort())
    expect(members(n, far(USB_LINKS.dp[1]))).toEqual([`${links}.${USB_LINKS.dp[1]}`, "io_j_usb.A6", "io_j_usb.B6"].sort())
  })

  test("each pin pair is one shunt position on the 2 x 2 footprint's rows (pads 1-2 and 3-4)", () => {
    expect([USB_LINKS.dm, USB_LINKS.dp]).toEqual([["1", "2"], ["3", "4"]])
  })

  test("VBUS reaches only the sense divider: no rail (USB-02)", () => {
    expect(members(n, pinNet(byId(n, "io_j_usb"), "A4"))).toEqual(["io_j_usb.A4", "io_j_usb.A9", "io_j_usb.B4", "io_j_usb.B9", "io_r_vbus_top.a"])
  })
})

describe("control-position fits", () => {
  const panel = panelBlock()

  test("six alternatives pos<n>_fit, pot [] and button [r_pu<n>]: the pot and button are off the board (bench plan Task 3)", () => {
    expect(CONTROL_FITS.map((a) => a.id)).toEqual([1, 2, 3, 4, 5, 6].map((k) => `pos${k}_fit`))
    for (const [i, a] of CONTROL_FITS.entries()) {
      const k = i + 1
      expect(a.options).toEqual({ pot: [], button: [`r_pu${k}`] })
    }
  })

  test("in all 64 combinations, the pull-up is on the node only with a button, and the junction's NODE pad always is", () => {
    for (let mask = 0; mask < 64; mask++) {
      const choice = Object.fromEntries(CONTROL_FITS.map((a, i) => [a.id, (mask >> i) & 1 ? "button" : "pot"]))
      const manifest: PopulationManifest = {
        notFitted: { "seed-default": [], "board-codec": [] },
        alternatives: CONTROL_FITS,
        choices: { "seed-default": choice, "board-codec": choice },
        selectors: { "seed-default": [], "board-codec": [] },
        usbLinks: { "seed-default": "off", "board-codec": "off" },
      }
      const fitted = fittedNetwork(panel, manifest, "seed-default")
      for (let k = 1; k <= 6; k++) {
        const node = members(fitted, `POS${k}_NODE`)
        const isButton = (mask >> (k - 1)) & 1
        expect(node.includes(`r_pu${k}.b`)).toBe(isButton === 1)
        expect(node.includes(`jn_pos${k}.NODE`)).toBe(true)
      }
    }
  })
})

describe("footswitches", () => {
  const panel = panelBlock()

  test("each footswitch node reaches its junction's SW pad, the pad beside it on GND (FOOTSWITCH_CONNECTION's pins)", () => {
    for (const f of [1, 2] as const) {
      expect(members(panel, `FSW${f}_SW`)).toEqual([`c_fsw${f}.a`, `jn_fsw${f}.SW`, `r_fsw${f}.a`, `r_fsw_pu${f}.b`].sort())
      expect(pinNet(byId(panel, `jn_fsw${f}`), "GND")).toBe("GND")
    }
  })

  test("the series resistance to the pin is the full design's 1.20 kOhm (S-5)", () => {
    for (const f of [1, 2]) {
      const p = byId(panel, `r_fsw${f}`).parameters
      expect("ohms" in p ? p.ohms : NaN).toBe(1200)
    }
  })
})

describe("allocations from Task 5 (CR-SEED-3V3-RAILS)", () => {
  test("each LED draws at most 20 mA", () => {
    expect(ledCurrentMax()).toBeLessThanOrEqual(0.020)
  })
  test("the MIDI OUT loop stays within 8.46 mA, and a shorted cable within 112.1 mA", () => {
    expect(midiLoopCurrentMax()).toBeLessThanOrEqual(0.00846)
    expect(midiShortCurrentMax()).toBeLessThanOrEqual(0.1121)
  })
  test("Q_MIDI's gate pull-up stays within 22.18 mA, with this board's own R_MGP", () => {
    expect(midiGateCurrentMax()).toBeLessThanOrEqual(0.02218)
  })
  test("the 3.3 V rail's capacitance over every block on it is at most the R-78E's 220 uF", () => {
    expect(rail3v3CapacitanceF(board(), RAIL)).toBeLessThanOrEqual(220e-6)
  })
  test("the rail budget, with the loads this task adds, is still under 0.5 A at 1.5x", () => {
    expect(rail3v3Budget().normalA * 1.5).toBeLessThan(R78E_3V3.ratedA.value)
  })
})

describe("MIDI on TRS Type A (RP-054)", () => {
  const io = ioBlock()

  test("tip is DIN pin 5, ring pin 4, sleeve pin 2", () => {
    expect(MIDI_TRS_TYPE_A).toEqual({ T: "5", R: "4", S: "2" })
  })

  test("MIDI OUT: ring through RA from Q_MIDI's drain, tip through RC to GND, sleeve on GND", () => {
    const out = byId(io, "jn_midi_out")
    expect(members(io, pinNet(out, "R")).filter((m) => m.startsWith("r_ra")).length).toBe(4)
    expect(members(io, pinNet(out, "T"))).toContain("r_rc.a")
    expect(pinNet(out, "S")).toBe("GND")
  })

  test("MIDI IN: ring to the opto's anode, tip through RB 220 ohm to its cathode, the reverse diode across the LED, sleeve with no DC path to GND", () => {
    const jin = byId(io, "jn_midi_in")
    const opto = byId(io, "u_midiin")
    expect(pinNet(opto, "1")).toBe(pinNet(jin, "R"))
    expect(members(io, pinNet(jin, "T"))).toEqual(["jn_midi_in.T", "r_rb.a"])
    expect(pinNet(byId(io, "r_rb"), "b")).toBe(pinNet(opto, "2"))
    expect(pinNet(byId(io, "d_midiin"), "cathode")).toBe(pinNet(opto, "1"))
    expect(pinNet(byId(io, "d_midiin"), "anode")).toBe(pinNet(opto, "2"))
    // the sleeve has no pad: the junction is T and R only (CR-BENCH-PIN-NAMES)
    expect(jin.units.flatMap((u) => Object.keys(u.pins))).toEqual(["T", "R"])
  })

  test("the H11L1M turns on from a 3.3 V and a 5 V sender with the data sheet's 10 % guard band, under its 30 mA", () => {
    for (const sender of ["3.3V", "5V"] as const) {
      const i = midiInForwardCurrent(sender)
      expect(i.min).toBeGreaterThanOrEqual(MIDI_IN_FIGURES.ifOnMaxA * 1.1)
      expect(i.max).toBeLessThanOrEqual(MIDI_IN_FIGURES.ifMaxA)
    }
  })

  test("the loop's least current is at least CA-033's own 3.3 V reference worst case, 4.472 mA", () => {
    expect(midiLoopCurrentMin()).toBeGreaterThanOrEqual(CA033_WORST_CASE_LOOP_A)
  })

  test("R_TXS sits between MIDI_UART_TX and the buffer's 1OE, R_TXPU on the buffer side", () => {
    const drv = byId(io, "u_mididrv")
    expect(pinNet(byId(io, "r_txs"), "a")).toBe("MIDI_UART_TX")
    expect(pinNet(byId(io, "r_txs"), "b")).toBe(pinNet(drv, "1"))
    expect(pinNet(byId(io, "r_txpu"), "a")).toBe(pinNet(drv, "1"))
    expect(pinNet(byId(io, "r_txpu"), "b")).toBe("V_MIDI")
    expect(members(io, "MIDI_UART_TX")).toEqual(["r_txs.a"])
  })

  test("board off, Seed on: the clamp current into V_MIDI stays inside the GPIO's 8 mA row and a quarter of the HC125's 20 mA IIK", () => {
    const t = midiTxSeries()
    expect(t.clampMaxA).toBeLessThanOrEqual(SEED_GPIO.rowA)
    expect(t.clampMaxA).toBeLessThanOrEqual(HC125_INPUT.iikMaxA / 4)
  })

  test("1OE still meets the interpolated VIL with TX low, and VIH with TX high for any Seed VDD of at least 2.9 V", () => {
    const t = midiTxSeries()
    expect(t.lowNodeV).toBeLessThan(t.vilV)
    expect(t.minSeedVddV).toBeLessThan(2.9)
  })

  test("Q_MIDI turns off inside CA-033's 2 us at the hot threshold", () => {
    expect(midiGateTurnOffS()).toBeLessThanOrEqual(2e-6)
  })
})

describe("expression and HW_REV", () => {
  test("no plug, EXPR_DETECT reads above 0.7 VDD with the Schottky's drop in the ring reference", () => {
    expect(detectHighRatio()).toBeGreaterThan(0.7)
  })

  test("HW_REV is revision 8's divider, not the full design's revision 1, and its worst-case band sits inside its decode thresholds", () => {
    expect(HW_REV_PROTOTYPE.revision).not.toBe(HW_REV_STRAP.revision)
    const band = hwRevBand()
    expect(band.lo).toBeGreaterThan((HW_REV_PROTOTYPE.revision - 0.5) / 9)
    expect(band.hi).toBeLessThan((HW_REV_PROTOTYPE.revision + 0.5) / 9)
  })

  test("C_SHLD's body fits its footprint: the Vishay Z5U 12.0 mm disc on the 12.5 mm outline", () => {
    const c = byId(ioBlock(), "c_shld")
    expect(c.part?.mpn).toBe("S472M47Z5UP63K7R")
    expect(c.part?.footprint).toBe("Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm")
  })

  test("jack ESD stays open (OWN-03, CR-SEED-OPEN-ESD): no TVS on any jack this task holds", () => {
    expect(OPEN_PART_CHOICES.map((o) => o.key)).toContain("JACK_ESD")
    for (const c of ioBlock().components) expect(c.part?.mpn ?? "").not.toContain("PESD")
    for (const c of ioBlock().components) expect(c.part?.mpn ?? "").not.toContain("USBLC6")
  })
})
