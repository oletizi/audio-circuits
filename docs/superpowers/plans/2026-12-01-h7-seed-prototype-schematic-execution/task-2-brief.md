### Task 2: The population manifest and its check

**Files:**
- Create: `circuits/h7-seed-prototype/population.ts`
- Test: `tests/circuits/h7-seed-prototype-population.test.ts`

**Interfaces:**
- Consumes: Task 1 `isThroughHole`.
- Produces:
  - `type Configuration = "seed-default" | "board-codec"`.
  - `interface SelectorSetting { header: string; side: "seed" | "codec" }`.
  - `interface Alternative { id: string; options: Readonly<Record<string, readonly string[]>> }`: one physical choice on the board, each option naming the component ids it fits. Every id in every option is on the board. An option may be empty (the "neither" choice).
  - `interface PopulationManifest { notFitted: Readonly<Record<Configuration, readonly string[]>>; alternatives: readonly Alternative[]; choices: Readonly<Record<Configuration, Readonly<Record<string, string>>>>; selectors: Readonly<Record<Configuration, readonly SelectorSetting[]>>; usbLinks: Readonly<Record<Configuration, "fitted" | "off">> }`. `choices[config][alternative.id]` names the option fitted; the ids of every other option of that alternative are not fitted in that configuration.
  - `fittedNetwork(network: Network, manifest: PopulationManifest, config: Configuration): Network`. It removes the not-fitted components and the unchosen options' components, and joins each selector's centre pin to the pin of the side its setting names. It throws on a manifest id the network lacks, and on a configuration that makes no choice for some alternative.
  - `populationFindings(network: Network, manifest: PopulationManifest, footprintDir: string, paths: AudioPaths): string[]`. An empty result is a pass.
  - `interface AudioPaths { seed: readonly SignalPath[]; codec: readonly SignalPath[]; digital: readonly SignalPath[] }`.
  - `interface SignalPath { name: string; waypoints: readonly Waypoint[] }` and `interface Waypoint { component: string; unit?: string; pin: string }`. A path is an ordered chain of the series parts the signal must pass through, from a jack or socket pin to a codec or socket pin. Consecutive waypoints are checked pairwise: waypoint k's exit pin and waypoint k+1's entry pin share a net in the fitted network, and both components are fitted. A path never contains an edge through the Seed or through a codec: an analog path ends at the codec or socket pin, and the digital paths run from codec pin to socket pin separately.

**Why a waypoint chain and not a graph search** (review on issue 36, plan finding 1). A search that walks fitted two-terminal parts reaches almost anything: a bleed resistor or shunt capacitor joins every node to GND, feedback runs backwards around each op-amp, and the relay's bypass joins the jacks with no codec path at all. A chain of named series parts cannot be satisfied by any of those, because each waypoint must be present and fitted. The chain is the acceptance criterion and comes from the spec's signal flow, not from the layout.

What `populationFindings` asserts (spec, "The model is the whole physical board"):
- In seed-default, every fitted part is through-hole.
- In seed-default, every `seed` path holds.
- In board-codec, every `codec` and every `digital` path holds.
- In both configurations, no net is driven by two outputs that the manifest's selectors or alternatives keep apart. The drivers counted are the selector-facing ones, each Seed-side level amplifier's output and each difference amplifier's output, as well as every oscillator output.
- Every alternative has exactly one chosen option per configuration.
- A not-fitted part is still in the network, so it is on the board.

- [ ] **Step 1: Write the failing tests** on a small fixture network built in the test. It has two sources, one selector header, one SMD and one THT resistor, a series resistor with a shunt capacitor and a bleed resistor to GND, an op-amp with feedback, a bypass connection between the jacks, and one two-option alternative.
  - The positive case passes.
  - Negative control: an SMD resistor fitted on the seed path, reported naming its id.
  - Negative control: a manifest naming a not-fitted id that is not on the board throws.
  - Negative control: a codec-path footprint wired to the wrong net breaks the codec path, reported naming the path.
  - Negative control: both selector sides joined at once, reported as two outputs on one net.
  - Negative control: the series resistor removed, with the shunt capacitor, bleed resistor and feedback kept, reported as a broken path naming the missing waypoint.
  - Negative control: only the bypass connection left between the jacks, reported as a broken path.
  - Negative control: a digital path cut, reported naming the path.
  - Negative control: an alternative with both options fitted, reported naming the alternative.
  - Negative control: a configuration with no choice for an alternative throws.
- [ ] **Step 2:** Run `bun test tests/circuits/h7-seed-prototype-population.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the same test. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: population manifest and check, with negative controls".

