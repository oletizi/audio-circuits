# The studio-trick modification

Task 5 of the CAT22 source search. It collects every account found of the "studio trick"
modification of the Cat. No. 22 module (and of the A301 card pull it imitates), gives each
account its own row, and traces on the Cat. 22 drawing what each physical change does
electrically, including whether it touches circuitry shared with other bands (input spec
§6.5; design record §5a).

Status as of 2026-12-09, compiled by the Task 5 agent. Forum threads and web pages were read
on 2026-12-09 at the URLs in `sources.md`; the private copies (`src-orchid-cat22-mod`,
`src-foxrun-361-mods`, `src-loc-cat22-schematic`, `src-360-manual`) were read from the
private repository. Counts on 2026-12-09, from the table below: 54 account rows, 17 of them
first-hand accounts, 29 second-hand accounts, 8 commercial-product claims, none from a
service document or a patent.

## How to read this document

- **Evidence kind** follows the task brief. A forum post is a **first-hand account** only
  when the poster says they made the modification themselves. Anything relayed, remembered,
  owned-but-not-made or proposed is a **second-hand account**. Plugin makers, module makers
  and sellers are **commercial-product claims**. The Dolby Customer Support email is
  Dolby's text, but it reaches us only as a forum repost, so its row is a second-hand
  account; no Dolby service document describing the modification was found.
- **§5.3 class of a row** is the class of the row's claim that the modification is the
  physical change it describes. No row's evidence is a service document or a patent, so no
  row is Documented; every row is **Estimated**. The electrical consequences in the trace
  section are a separate claim, classed there (Documented from the drawing, Derived from
  documented values, or unknown).
- **Values and revisions.** Every part value and connection in the trace section is read
  from `src-loc-cat22-schematic` and belongs to `cat22-aoc441-3-i4` (grid squares as in
  `manuals.md`; a part near a grid line may sit in the neighbouring square). A statement from
  the 360 manual's text carries `[ed-360-manual]`. A statement about the A301 belongs to
  `host-a301`. Which drawing issue the modified boards in the photographs were built to is
  not established: the Orchid photograph shows a board marked "A2PM 441" and "(c) Dolby
  Laboratories Inc. 1970"; the foxrun photograph a board marked "A2PM 441" and
  "Cat. No. 22 - 7". Neither is tied to a drawing issue by any source.
- **Variant names.** The `variant` column uses the account's own name where it gives one,
  otherwise a descriptive tag. The same name is used for different physical changes by
  different sources (see "Names that disagree" below).

## Accounts

| variant | physical change (what was cut, jumpered or switched, and where) | bands affected | evidence (source id, page/post) | evidence kind (service doc \| patent \| first-hand account \| second-hand account \| commercial-product claim) | §5.3 class |
| --- | --- | --- | --- | --- | --- |
| M1 lift (Orchid "vocal effect modification") | Lift the left-hand lead of R109 and R209 on the Cat. 22 card, from the component side; no link wires. Set to encode; about -20 dBu as a starting drive "with respect to Dolby level on meter". Board photo with the two resistors marked | bands 1 and 2 (the sheet says compression is disabled in band 1, below 80 Hz, and band 2, 80 Hz-3 kHz) | `src-orchid-cat22-mod` (one page, PDF created 2007-09-08) | second-hand account (the sheet does not say its author made the change; Gosland's own making of it is stated only by Eckstein, M5) | Estimated |
| M2 lift plus two links (Mixermend) | "lifting one end of 2 resistors on the card and fitting 2 short link wires"; which resistors and where the links go not stated | bands 1 and 2 (processing prevented in bands 1 and 2, allowed in 3 and 4) | `src-gs-stretch-mod`, Mixermend (J. Gosland), 2006-04-28 | second-hand account | Estimated |
| M3 two or three resistors removed (Mixermend, from memory) | "removing 2 or 3 resistors on the Dolby CAT 22 card" | not stated | `src-gs-stretch-mod`, Mixermend, 2006-04-01 | second-hand account | Estimated |
| M4 lift (Eckstein "Mod-no jumper") | The two side-by-side resistors de-soldered at one end, per the Orchid PDF (M1) | bands 1 and 2 (as M1) | `src-gs-361-mod`, Neale Eckstein, 2008-06-28; `src-foxrun-361-mods` folder listing | first-hand account ("I decided to try both since I had two cards") | Estimated |
| M5 lift plus jumpers (Eckstein "Mod- jumper") | The two side-by-side resistors de-soldered at one end, with jumpers to "the resistors that are not next to each other", left soldered in. Taken from a photo posted by "Flooge" (that post was not found in the thread on 2026-12-09). Eckstein reports Gosland "did some experimenting and didn't like it as much with the jumpers" | bands 1 and 2 | `src-gs-361-mod`, Neale Eckstein, 2008-06-27 and 2008-06-28 | first-hand account | Estimated |
| M6 lift plus jumpers to R186 and R289 (foxrun photograph) | Photograph of a card with the lower leads of R109 and R209 lifted and sleeved; the R209 wire lands on the upper lead of the resistor silkscreened R289; the R109 wire lands at the upper end of the resistor beside the silkscreen R186 (legible but less certain, 639x479 JPEG). Method: landing points read from the silkscreen labels next to the wire ends in the photo, zoomed; no PCB trace was followed. Clue, not established: the unlifted upper leads of R109 and R209 sit beside parts silkscreened D531, D532 and "537" (addition-stage numbers) and R309 (another mixing resistor), which hints that the lifted lower end is the compressor side | bands 1 and 2 (by the resistors touched; the photo carries no text) | `src-foxrun-361-mods`, `Dolby_mod2.jpg` (author not stated; same folder as M4/M5) | second-hand account (a photograph in Eckstein's folder; who made the change shown is not stated, and it may be Flooge's photo) | Estimated |
| M7 lift (tata) | "the lift (R109, R209..)" | bands 1 and 2 (by the resistors named) | `src-gd-cat22-mod-extras`, post #1, tata, 2013-10-23 | first-hand account ("i did these") | Estimated |
| M8 jump (tata) | "R109 lifted and wired to R186, etc" | bands 1 and 2 (by the resistors named; "etc" read as R209 to its counterpart, not stated) | `src-gd-cat22-mod-extras`, post #1, tata, 2013-10-23 | first-hand account | Estimated |
| M9 switched lift/jump (tata) | "the switch mod too (lift+jump in one)"; switch wiring not given | bands 1 and 2 | `src-gd-cat22-mod-extras`, post #1, tata, 2013-10-23 | first-hand account | Estimated |
| M10 series pots (tata) | 50k potentiometers "in series with these resistors" (R109, R209 by context) | bands 1 and 2 (partial) | `src-gd-cat22-mod-extras`, post #1, tata, 2013-10-23 | first-hand account | Estimated |
| M11 R317 pot (tata) | 10k pot in series with R317; the poster heard no difference | band 3 | `src-gd-cat22-mod-extras`, post #1, tata, 2013-10-23 | first-hand account | Estimated |
| M12 in/out pots (tata) | "in/out potentiometers wired in"; wiring not given | not stated | `src-gd-cat22-mod-extras`, post #2, tata, 2015-05-24 | first-hand account | Estimated |
| M13 separate band inputs (proposal) | Use pins J, M, F, S as separate inputs to the compressor stages; proposed, not done | all four (proposed) | `src-gd-cat22-mod-extras`, post #3, synthiaks, 2015-07-16 | second-hand account (proposal) | Estimated |
| M14 R109/R209 patched (vocomotion) | R109 and R209 "cut at one end and patched", poster unsure where; asks whether to one end of R186 and R289 | bands 1 and 2 | `src-gd-help-dolby-a-mod`, post #5, vocomotion, 2006-09-02 | second-hand account | Estimated |
| M15 AudioJohn's mod | "a simple modification to the CAT 22 module", reversible; drive 15-20 dB below Dolby level; physical change in a PDF offered by PM, not obtained | "2 top bands are compressing fully" | `src-gd-help-dolby-a-mod`, post #6, AudioJohn, 2006-09-09 | first-hand account ("I have experimented with various modifications") | Estimated |
| M16 haima switchable | Card switchable "between the two common mods and unmodded", plus combinations; details only on `src-haima-cat22-blog` (not obtained, dead link) | not stated | `src-gd-help-dolby-a-mod`, post #10, haima, 2012-09-05 | first-hand account | Estimated |
| M17 two resistors cut out (Blue Jinn) | "cutting the two resistors out, or ... wiring them to switch in and out?", asked as a question | not stated | `src-gd-help-dolby-a-mod`, post #11, Blue Jinn, 2013-12-09 | second-hand account | Estimated |
| M18 cut traces (mcfate, GroupDIY) | "cutting a few traces?" to imitate the card-pull trick | not stated | `src-gd-help-dolby-a-mod`, post #1, mcfate, 2005-04-06 | second-hand account | Estimated |
| M19 Mook PDF | "Here is the mod": a link to `src-benmook-dolbymod` (not obtained; dead link, no usable Wayback capture) | not obtained | `src-tapeop-cat22-exciter`, sonicmook56, 2005-12-05; `src-gd-help-dolby-a-mod`, post #3, 2005-12-09 | second-hand account (the poster offers to do the mod but does not say he has) | Estimated |
| M20 bypass a couple of resistors (ChrisA) | "bypassing a couple resistors I think" so only the high end is compressed in encode | bands other than the high end (not numbered) | `src-gd-cat22-card-mod-2004`, post #1, ChrisA, 2004-07-04 | second-hand account | Estimated |
| M21 lift two resistors (told to Meier) | "Someone told me it was simply lifting 2 resistors" | not stated | `src-gd-cat22-vocal-stressor`, post #1, Siegfried Meier, 2012-10-06 | second-hand account | Estimated |
| M22 several values swapped (seller's card) | The seller of Meier's card described a change with "several values swapped out"; parts not given | not stated | `src-gd-cat22-vocal-stressor`, post #1, Siegfried Meier, 2012-10-06 | second-hand account | Estimated |
| M23 low section disabled per Dolby (Kingston) | Disable the low-frequency section "per warhead's post" (the Dolby email, M27) | band 1 | `src-gd-cat22-vocal-stressor`, post #3, Kingston, 2012-10-07 | second-hand account | Estimated |
| M24 simple resistor mod (rydaken) | "a simple resistor mod", no detail | not stated | `src-tapeop-cat22-exciter`, rydaken, 2005-11-29 | second-hand account | Estimated |
| M25 cut traces (mcfate, Tape Op) | "cutting a few traces to bypass certain filters" | not stated | `src-tapeop-cat22-exciter`, mcfate, 2005-12-03 | second-hand account | Estimated |
| M26 modded stereo module for sale (jtuttle) | A modified stereo Dolby module offered for sale; change not described | not stated | `src-tapeop-cat22-exciter`, jtuttle, 2005-12-03 | second-hand account | Estimated |
| M27 edge-connector link F to T (Dolby Customer Support email) | With the module in the frame, link socket pin F (6th from left, upper row) to pin T (ground). Pins J, M, S are bands 2, 3, 4. "Output impedance at those pins is 2K2". Work on the socket, not the module fingers | band 1 (bands 2-4 by the analogous pins) | `src-gs-361-mod`, warhead, 2006-08-30 (reposted in `src-gs-361-a`, 2005-12-31, and `src-gs-dolby-exciter`, warhead, 2007-06-13) | second-hand account (Dolby's text, relayed; warhead says he never did it) | Estimated |
| M28 edge-connector resistor or pot to ground (same email) | A resistor or potentiometer from a band pin (F, J, M, S) to ground instead of a wire, to reduce compression in that band | any one band | `src-gs-361-mod`, warhead, 2006-08-30 | second-hand account | Estimated |
| M29 edge-connector link tried (CapstanGreg) | Shorting "those pins" (M27) | not stated which | `src-gs-361-mod`, CapstanGreg, 2008-01-10: changes the effect, with popping on 3 of 4 and visible on a scope | first-hand account | Estimated |
| M30 edge-connector link rejected (Mixermend) | M27 "certainly doesn't work" | band 1 | `src-gs-361-mod`, Mixermend, 2006-12-04 | second-hand account (does not say he tried it) | Estimated |
| M31 tape over two edge pins (Bassmankr, proposal) | "non-conductive tape on those two pinouts on the edge connector", a guess, not done | bands 1 and 2 | `src-gs-361-a`, Bassmankr, 2008-08-02 | second-hand account (proposal) | Estimated |
| M32 clip one end of two resistors (Bassmankr) | "clipping one end on two resistors"; resistors not named | bands 1 and 2 ("the low and the low mid") | `src-gs-361-a`, Bassmankr, 2008-08-02; `src-gs-stretch-mod`, Bassmankr, 2008-05-09; `src-gs-361-mod`, Bassmankr, 2012-01-08 | first-hand account ("have done the mod to a couple of Cat 22 cards") | Estimated |
| M33 A301 card pull | On the A301, pull the compressor card that carries the bass and low-mid bands, one per channel (cards 3 and 7 from the left) | A301 bands 1 and 2 (`host-a301`, not the Cat. 22) | `src-gs-stretch-mod`, Bassmankr, 2008-05-09; pulse_divider, 2008-05-15 ("it worked great") | first-hand account (pulse_divider) | Estimated |
| M34 two resistors jumped (Eric Greedy, from Keith Olsen) | "two resistors jumped on the circuit board", learned from Keith Olsen; owns a modded card | not stated | `src-gs-361-mod`, Eric Greedy, 2008-01-10 | second-hand account (does not say he made it) | Estimated |
| M35 unspecified, "Jim's method" | Not described | not stated | `src-gs-361-mod`, numrologst, 2008-01-10 | first-hand account ("I used Jim's method") | Estimated |
| M36 unspecified (Plinio) | "This mod is working for me"; which one not stated | not stated | `src-gs-361-mod`, Plinio, 2008-06-11 | first-hand account | Estimated |
| M37 unspecified (Doser) | "I just did this mod to my 361" | not stated | `src-gs-361-mod`, Doser, 2012-05-05 | first-hand account | Estimated |
| M38 clip two resistors (ELI-173) | "clip the 2 resistors", asked as a question | not stated | `src-gs-stretch-mod`, ELI-173, 2010-08-02 | second-hand account | Estimated |
| M39 two left-hand leads of R109 and R209, "more to it" (Gearheadz) | "cutting two left hand leads on R109 and R209", with a report that there is more to it | bands 1 and 2 | `src-gs-361-a`, Gearheadz, 2023-05-07 | second-hand account | Estimated |
| M40 several attempts, one clicks, one "2 dB" (cathode) | Unnamed attempts at defeating the lower two bands; one induced clicks; one "from a famous LA studio" gives "only 2 dB of low level boost"; "more to it than clipping 2 resistors" | bands 1 and 2 | `src-gs-361-a`, cathode, 2023-05-07 | second-hand account | Estimated |
| M41 "Vocal Stresser" cards (owned) | Owned modded cards; change not described | not stated | `src-gs-360-series`, Nairobijones, 2023-07-11 | second-hand account | Estimated |
| M42 "vocal stressor" card (bought) | A bought card "with the vocal stressor mod"; change not described | not stated | `src-gs-361-mod`, JML Studios, 2017-11-16 | second-hand account | Estimated |
| M43 resistors and jumpers to disable the low band (Chris A.) | "a couple of resistors and jumper connections to disable the low band"; tried several variations on several cards | band 1 named ("the low band") | `src-gs-dolby-exciter`, Chris A., 2015-07-12 | first-hand account | Estimated |
| M44 low-frequency portion disabled (Brauer, Apogee, at TapeOpCon) | Disabling "the low freqency portion of the card"; heard in a talk; Brauer "had someone in LA modify his unit" | band 1 (not numbered) | `src-gs-dolby-exciter`, d_cham, 2007-06-13 (two posts) | second-hand account | Estimated |
| M45 eBay "Vocal stressor Modified Dolby CAT22" | Listing title only; not read | not obtained | `src-gs-dolby-exciter`, dfchandler, 2015-07-13 (link) | commercial-product claim | Estimated |
| M46 eBay "Modified Switchable Stressor and Stretch" | Listing title only; not read. The title names "Stressor" and "Stretch" as switchable settings | not obtained | `src-gs-dolby-exciter`, dfchandler, 2015-07-13 (link) | commercial-product claim | Estimated |
| M47 Studio Electronics "Dolby A Plus" (David Kulka) | A product built around the card "with many more controls"; listing not read | not obtained | `src-gs-dolby-exciter`, David Kulka, 2015-07-13 | commercial-product claim | Estimated |
| M48 AudioThing: lower two bands disabled | "disabling the two lower bands"; on the A301, pulling a band's card; on the Cat. 22 a captioned photo "Dolby Cat 22 mod" without text. Names: Vocal Trick, Air Hack, Stretch Mod, Vocal Stressor, "John Lennon mod" | bands 1 and 2 | `src-audiothing-dolby-a-trick` (2019-01-09) | commercial-product claim | Estimated |
| M49 u-he Satin "A-Type Mod" | Cutting or desoldering the band 1 and band 2 resistors of the four that mix the bands into the signal added to the main path | bands 1 and 2 | `src-uhe-satin-manual`, printed pp. 25 and 44 | commercial-product claim | Estimated |
| M50 UA A-Type "Air" (three versions) | "Air" (also "Air Hack, Vocal Trick, or Vocal Stressor"): low and low-mid bands disabled. Three versions with different dry amounts: "Sound City Circuit Mod" (Sound City's own cartridge change; most dry), "A301 Circuit Mod" (card pulled, or a cartridge modified), "Simple Circuit Mod" ("clipping two resistor leads"; least dry). Physical change of the Sound City version not given | bands 1 and 2 | `src-ua-atype-manual` ("Air" mode section) | commercial-product claim | Estimated |
| M51 UA A-Type "Excite" = Stretch = John Lennon trick | No modification: all four bands active, stock encode | none | `src-ua-atype-manual` ("Excite" mode section) | commercial-product claim | Estimated |
| M52 Standard Audio Stretch | Emulates "three modifications of the Dolby Cat22" in encode; four bands (LF 20-110 Hz, MF 110 Hz-3 kHz, HF3, HF9) in 7 combinations; the three modifications are not identified | not stated per modification | `src-standardaudio-stretch` (KMR Audio product page) | commercial-product claim | Estimated |
| M53 "John Lennon mod" (Sound On Sound) | "the lower two filters of the Dolby A are disabled"; no hardware detail | bands 1 and 2 | `src-sos-2013-bright-idea` (May 2013) | second-hand account | Estimated |
| M54 bottom two bands bypassed (gearnews on UA) | "bypassing the bottom two of the four compander bands" | bands 1 and 2 | `src-gearnews-ua-atype` (2025-06-24) | second-hand account | Estimated |

(Rows are numbered M1-M54; the count line at the top counts them by kind, see Step 4 below.)

### Names that disagree

- **"Stretch".** AudioThing (M48) gives "Stretch Mod" as a name of the bands 1-2 change; UA
  (M51) gives "Stretch" as a name of the unmodified encode; the eBay listing title (M46)
  pairs "Stressor" and "Stretch" as two switchable settings; Standard Audio (M52) calls its
  module "Stretch" and says it emulates three modifications. Eckstein (M4) calls the
  modification the "stretch" option.
- **"John Lennon".** Sound On Sound (M53) and AudioThing (M48) attach it to the bands 1-2
  change; UA (M51) attaches it to the unmodified encode.
- **"Vocal Stressor" / "Air".** UA (M50) and AudioThing (M48) both attach these to the
  bands 1-2 change.

### Read, but not a modification account

- `src-gs-361a-shootout` (read 2026-12-09 via Wayback): the original poster's 361A "has no
  mods"; a listening comparison with plugins, no modification described.
- `src-gs-360-series`: Steamy Williams (2009-02-11) plans a mod; Levi (2009-02-12, 2009-10-08)
  runs an unmodified card. No change described.
- `src-gs-dolby-exciter` and `src-gs-361-a`: several posts describe the unmodified encode
  trick (Ken Lewis, Led, Sigma, ITJ, akai612; BVB, warhead on the A301 seen in use). Not a
  modification.
- `src-gd-cat22-mod-extras`, post #4 (synthiaks, 2015-07-17): an idea to turn the card into
  a Cat. 43-like unit with per-band sliders; no change described.
- `src-alexb-t361a`: a forum post (`src-gs-361-a`, bambaio, 2026-05-08) says this Nebula
  program samples a 361 "with CAT22 board modified"; the product page read on 2026-12-09
  says nothing of a Cat. 22 modification (it describes a Telefunken T361A). No account.

## Electrical trace per physical change

What each distinct physical change does on the drawing. Everything in this section is read
from `src-loc-cat22-schematic` (`cat22-aoc441-3-i4`) unless marked; it is not a redraw.

### Nets the accounts touch (Documented, from the drawing)

- **R109 11.0K (1%), O4.** Left end (as drawn): the common line that collects all four
  mixing resistors and runs to the base of Q530 in the noise reduction signals addition
  stage. Right end: the band 1 compressor output node, Q105 (BC168) emitter, which is also
  test point 57 and edge pin B ("B1 Out"). The 360 manual says the same: Q105 is an emitter
  follower whose output goes via R109 to the addition stage (`src-360-manual` p. 45)
  [ed-360-manual].
- **R209 11.3K (1%), O8.** The same in band 2: left end on the common line; right end on the
  Q205 emitter, test point 56, pin H ("B2 Out").
- **The common line (summation).** R109, R209, R309 8.87K, R409 9.53K all end on it. At
  Q530's base it also has C530 1500pF to ground and, through C532 and C531 in series, the
  node of the overshoot clipper D531/D532 (test point 58) with R537 47K (addition stage,
  about I-J 11-12). Where R537's other end goes was not traced.
  *Note added 2026-12-09, after the P1 transcription:* it is now traced to Q531's collector,
  test point 60 (`unresolved.md`, U11). The Simulated lift at the full summing node is
  4.43 / 4.18 / 3.41 dB at 1 / 9 / 20 kHz (`transcription-simulated.md`, "Lift at the full
  summing node").
- **R186 6.8K, about M1-M2.** Emitter load of Q182 (BC168), the band 1 filter's output
  buffer; its upper end is Q182's emitter: the band 1 filter output, test point 78, which
  feeds the band 1 compressor (C100) and also, by the vertical line to the band 2 filter,
  R288 10K (1%), the band 1 input to the band 2 subtraction.
- **R289 6.8K, M5.** Emitter load of Q283 (BC168), the band 2 filter's output buffer; its
  upper end is the band 2 filter output, test point 51, which feeds the band 2 compressor
  (C200). No other connection to that node is drawn.
- **Pin F ("B1 In"), about M3-M4.** Connects to Q182's base, which R185 2.2K feeds from the
  Q181 emitter. So pin F sits at the band 1 filter output buffer's input, behind 2.2K. This
  matches the email's "output impedance at those pins is 2K2" for pin F.
- **Pin J ("B2 In"), about M6-M7.** Connects to Q283's base: the band 2 subtraction node
  (R280, Q280 and Q281 meet there) that drives the band 2 output buffer. Its source
  impedance was not derived.
- **Pins M and S** ("B3 In", "B4 In") were not traced for this task.
- **R117 / R317** are AOT parts in the band 1 / band 3 compressor (`manuals.md`: Rn17 AOT in
  every band). The 360 manual says the overall compressor gain is set at manufacture by
  selecting R117 (`src-360-manual` p. 45) [ed-360-manual].

### Per physical change

The shared-circuitry column answers: does the change sit on circuitry shared with other
bands (band 2 subtraction, summation, detector, gain element)? `unknown` where the evidence
does not show it.

| physical change (rows) | net(s) the change touches | what it does electrically | shared circuitry | class of the trace |
| --- | --- | --- | --- | --- |
| Lift one lead of R109 and R209, no links (M1, M4, M7, M32, M39; also M17, M20, M21, M38, M49, M50 "Simple", M53, M54 as far as they say) | R109 and R209, between the band 1 / band 2 compressor outputs and the common line | Bands 1 and 2 stop contributing to the noise reduction signal; their compressors still run, with their outputs only on pins B and H. Lifting either end of each resistor has the same effect on the sum. Which PCB lead is "left hand" cannot be mapped to a net from the held sources | **yes: summation.** With two of the four mixing resistors gone, bands 3 and 4 each carry a larger share of the common node. Resistive midband approximation, with the compressor outputs (Q105-Q405 emitters) taken as ideal voltage sources and the node loaded only by the four Rn09 (Q530's input, C530 and the R537 path ignored): node conductance falls from 0.39708 mS (2.52K) to 0.21767 mS (4.59K), so the band 3 and band 4 contributions each rise by 0.39708/0.21767 = 1.824, +5.2 dB. Same assumptions, but treating C531/C532 as shorts and R537's far end as AC ground: +4.9 dB. Adding C530 1500pF at the node (same assumptions otherwise), the node pole moves from about 42 kHz to about 23 kHz, and the rise falls with frequency: +5.2 dB at 1 kHz, +4.8 dB at 9 kHz, +4.7 dB at 10 kHz, +4.2 dB at 15 kHz, +3.7 dB at 20 kHz. So across band 4 it is a range, not one number; Q530's input and the R537 path would change these further (left to Simulated or Measured). The overshoot clipper D531/D532 sees the same rise. This is not equal to muting bands 1 and 2 | Documented (nets); Derived (the midband +4.9 to +5.2 dB and the C530 roll-off, each under the assumptions stated with it) |
| Lift R109 and R209 and wire them to R186 and R289 (M5, M6, M8, M14's guess, M34, M43 as far as they say) | the lifted resistor ends; the band 1 filter output (Q182 emitter, R186 top) and band 2 filter output (Q283 emitter, R289 top) | Depends on which end is lifted, which no source states as a net. (a) If the compressor-side end is lifted: R109 and R209 then run from the uncompressed band 1 and band 2 filter outputs to the common line, so bands 1 and 2 add a level-independent (linear) share to the noise reduction signal, and the common node keeps its stock resistor set. (b) If the common-line end is lifted: the sum loses bands 1 and 2 as in the lift variant, and each compressor output is tied through 11K to its own filter output | **yes.** (a): summation (bands 1 and 2 enter it linearly, stock weights kept) and the band 1 filter output, which also drives R288 into the band 2 subtraction, now loaded by R109 to the common line. (b): summation as in the lift variant, plus the band 1 compressor output driving the band 1 filter output, shared with the band 2 subtraction | Documented (nets); Derived (cases a and b); which case is real: unknown |
| Lift plus two link wires, destinations not given (M2) | R109/R209 not named | not determinable | unknown | unknown |
| Series potentiometers with R109 and R209 (M10) | R109, R209 | Raises the band 1 and band 2 mixing resistances continuously; at the end of travel close to the lift | **yes: summation** (shifts all four bands' weights at the common node, as above, by a variable amount) | Derived (direction only) |
| Switched lift/jump/stock (M9, M16) | as the lift and jump rows | as those rows, by switch position; wiring not given | yes (as those rows); switch wiring unknown | Derived (by reference to those rows) |
| Pot in series with R317 (M11) | R317, AOT, band 3 compressor | Changes the band 3 compressor's gain-setting resistor | no shared circuitry as drawn (R317 is inside the band 3 compressor); its output still enters the common sum | Documented (location) |
| Link pin F to pin T (ground) (M27, M29, M30, M23) | Q182 base, behind R185 2.2K | Grounds the input of the band 1 filter's output buffer, so no band 1 signal reaches the band 1 compressor. The same buffer output feeds R288 into the band 2 subtraction, so band 2 is then formed with no band 1 term subtracted: it would carry the content below 80 Hz too (Derived, assuming the subtraction otherwise unchanged). DC coupling of R288 and the DC effect of grounding Q182's base were not checked; CapstanGreg's popping (M29) is not explained here | **yes: band 2 subtraction** (the band 1 filter output feeds both the band 1 compressor and the band 2 subtraction) | Documented (nets); Derived (band 2 content) |
| Resistor or pot from a band pin to ground (M28) | pin F: Q182 base; pin J: Q283 base; M and S not traced | Attenuates that band's signal before its compressor. For pin F the attenuated signal also enters the band 2 subtraction; for pin J it feeds only the band 2 output buffer and compressor | pin F: **yes: band 2 subtraction**. Pin J: no, as drawn. Pins M, S: unknown (not traced) | Documented (nets) |
| Tape over two edge-connector pins (M31) | the socket contacts of two pins (not named; F and J by context) | Pins F and J carry internal nodes out to the socket; insulating them removes only whatever the host frame connects there. What a 360/361 frame connects to F and J was not established here | unknown | unknown |
| A301 card pull (M33) | A301 compressor card | Not a Cat. 22 change; the A301 circuit was not traced (`host-a301`) | unknown | unknown |
| Cut traces (M18, M25), several values swapped (M22), two or three resistors removed (M3), Sound City cartridge change (M50), the eBay and Studio Electronics products (M45-M47), Standard Audio's three modifications (M52), Mook PDF (M19), AudioJohn's PDF (M15), unspecified first-hand (M12, M35-M37), owned or bought cards (M26, M41, M42), "low frequency portion" (M44) | not stated | not determinable | unknown | unknown |
| No modification: stock encode (M51) | none | the unmodified encoder | not applicable | not applicable |

## Step 4 check (2026-12-09)

- **No row is classed Documented unless its evidence kind is service doc or patent.** No row
  has a service doc or patent as its evidence kind, and no row is classed Documented: all 54
  rows are Estimated. Passed.
- **Every account found in Step 1 is a row.** Every post, page and document read that
  describes a physical change, names a variant, reports making or owning a modified card,
  or proposes a change is a row (M1-M54). Items read that describe no modification are
  listed under "Read, but not a modification account", with the reason. Sources whose
  content was not obtained (`src-benmook-dolbymod`, `src-haima-cat22-blog`, AudioJohn's PDF,
  Flooge's photo post, the eBay listings) appear as rows through the account that points to
  them. Passed.
- **Count by kind** (counted from the table's evidence-kind column): first-hand 17 (M4, M5,
  M7-M12, M15, M16, M29, M32, M33, M35-M37, M43), second-hand 29, commercial-product claims 8;
  54 rows.

## What this does and does not establish

- **Best-supported variant.** The lift of one lead of R109 and R209 with no links has the
  most accounts: three first-hand (M4, M7, and M32, which does not name the resistors), the
  written instruction that names the parts (M1, `src-orchid-cat22-mod`), and agreeing
  second-hand and commercial descriptions (M39, M49, M50 "Simple"). It is still Estimated:
  no Dolby document describes it.
- **It is not "muting bands 1 and 2".** On the drawing it acts on the shared summation node,
  and raises the band 3 and band 4 shares of the noise reduction signal. Derived, in a
  resistive midband approximation with ideal compressor-output sources: +4.9 to +5.2 dB;
  with C530 added, falling to about +3.7 dB at 20 kHz (assumptions and arithmetic in the
  trace table). The exact rise, with Q530 and the R537 path included, is left to Simulated
  or Measured. That is the §6.5 case: modelling it as two muted correction signals would be
  wrong.
- **The jumper variant is attested but not resolved.** First-hand accounts report jumpers
  (M5, M8, M43); M8 names R186, and the photograph (M6) shows R289 as one landing point
  and R186 as the other (legible but less certain). Which resistor end is lifted, and so what the jumper does, is unknown.
- **The Dolby-email variant is a different change.** It acts ahead of the band 1 compressor
  and through the band 2 subtraction; two accounts report it fails (M29, M30).
