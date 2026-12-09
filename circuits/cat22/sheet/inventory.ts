// Designator-only inventory of the Dolby Cat. 22 card drawing: src-loc-cat22-schematic,
// "Drawing no AOC441/3 - Cat. 22 Noise Reduction Module Circuit, Test Point Locations",
// issue log ending at Issue 4. The authority is that scan, read at its native 300 dpi.
//
// It records every printed part designator, the grid square (the sheet's own border scale:
// columns A-W, rows 1-14, 16, 17) where the part's symbol is drawn, and the region it sits
// in. It records NO values, types or connections: it is the independent completeness list
// the value readings are checked against. Method, region boundaries, per-region counts and
// every unreadable designator are in docs/cat22/transcription.md, section "Inventory".
//
// A part whose designator could not be read is "?<grid>-<n>". Test points (circled numbers
// with a dot) are not parts and are not listed. A part near a grid line may sit in the
// neighbouring square.

export interface InventoryEntry {
  readonly designator: string // as printed; an unreadable one is "?<grid>-<n>"
  readonly grid: string // grid square where its body is drawn
  readonly region: string // e.g. "band1_filter", "compressor_band3", "oscillator"
}

export interface SheetContinuation {
  readonly label: string // "pin <id> <printed legend>" for an edge-connector pin
  readonly grid: string
  readonly region: string
}

type Placed = readonly [designator: string, grid: string]

function region(name: string, parts: readonly Placed[]): InventoryEntry[] {
  return parts.map(([designator, grid]) => ({ designator, grid, region: name }))
}

function continuations(name: string, items: readonly Placed[]): SheetContinuation[] {
  return items.map(([label, grid]) => ({ label, grid, region: name }))
}

export const SHEET_INVENTORY: readonly InventoryEntry[] = [
  ...region("input_stages", [
    ["R500", "C13"], ["R501", "D14"], ["R502", "D14"], ["R503", "E17"], ["R504", "E14"],
    ["R505", "E13"], ["R506", "E16"], ["R507", "F16"], ["R508", "F16"], ["R509", "G17"],
    ["R510", "G16"], ["R511", "G16"], ["R512", "H16"], ["R513", "H13"],
    ["C500", "D14"], ["C501", "D13"], ["C502", "E16"], ["C503", "E14"], ["C504", "F14"],
    ["C505", "G14"], ["C506", "H13"],
    ["Q500", "D14"], ["Q501", "E16"], ["Q502", "F16"], ["Q503", "H16"],
  ]),
  ...region("filter_driver", [
    ["R520", "I14"], ["R521", "I14"], ["R522", "I13"], ["R523", "J13"], ["R524", "J13"],
    ["R525", "J17"], ["R526", "J13"], ["R527", "K13"],
    ["C520", "I13"], ["C521", "J16"], ["C522", "J14"],
    ["Q520", "J14"], ["Q521", "J14"], ["Q522", "J16"],
  ]),
  ...region("band4_filter", [
    ["R480", "L16"], ["R481", "L16"], ["R482", "L14"], ["R483", "M14"], ["R484", "M13"],
    ["R485", "M16"], ["C480", "K16"], ["C481", "L16"], ["Q480", "L16"], ["Q481", "M14"],
  ]),
  ...region("band3_filter", [
    ["R380", "L12"], ["R381", "L12"], ["R382", "L11"], ["R383", "M11"], ["R384", "M11"],
    ["R385", "M12"], ["C380", "L12"], ["C381", "L12"], ["Q380", "L12"], ["Q381", "M11"],
  ]),
  ...region("band2_derivation", [
    ["R280", "K6"], ["R281", "L6"], ["R282", "K5"], ["R283", "L6"], ["R284", "L6"],
    ["R285", "L5"], ["R286", "M5"], ["R287", "M6"], ["R288", "M5"], ["R289", "M5"],
    ["C280", "L6"], ["C281", "L5"],
    ["Q280", "L6"], ["Q281", "K5"], ["Q282", "M5"], ["Q283", "M6"],
  ]),
  ...region("band1_filter", [
    ["R180", "K3"], ["R181", "K3"], ["R182", "L3"], ["R183", "L3"], ["R184", "M2"],
    ["R185", "M3"], ["R186", "M2"], ["C180", "L2"], ["C181", "L2"],
    ["Q180", "L3"], ["Q181", "M3"], ["Q182", "M2"],
  ]),
  ...region("compressor_band4", [
    ["R400", "O16"], ["R401", "N13"], ["R402", "O14"], ["R403", "O13"], ["R404", "O14"],
    ["R405", "O16"], ["R406", "O16"], ["R407", "P16"], ["R408", "P16"], ["R409", "O17"],
    ["R410", "P13"], ["R411", "P13"], ["R412", "Q13"], ["R413", "Q14"], ["R414", "Q17"],
    ["R415", "Q16"], ["R416", "Q14"], ["R417", "Q13"], ["R418", "Q13"], ["R419", "R13"],
    ["R420", "R16"], ["R421", "S17"], ["R422", "S14"], ["R423", "S13"], ["R424", "S16"],
    ["R425", "S16"], ["R426", "S14"], ["R427", "T13"], ["R428", "T16"], ["R429", "T16"],
    ["R430", "T14"], ["R431", "U13"], ["R432", "U17"], ["R433", "U16"], ["R434", "U14"],
    ["R435", "U17"], ["R436", "V16"], ["R437", "V14"], ["R438", "V13"], ["R439", "W16"],
    ["R440", "W14"],
    ["C400", "N16"], ["C401", "O16"], ["C402", "Q14"], ["C403", "Q16"], ["C404", "R14"],
    ["C405", "R16"], ["C406", "S13"], ["C407", "T14"], ["C408", "U16"], ["C409", "U14"],
    ["C410", "V13"],
    ["Q400", "O14"], ["Q401", "P14"], ["Q402", "P14"], ["Q403", "Q16"], ["Q404", "Q16"],
    ["Q405", "R16"], ["Q406", "S14"], ["Q407", "T14"], ["Q408", "T16"], ["Q409", "V16"],
    ["D400", "R13"], ["D401", "R14"], ["D402", "U16"], ["D403", "U14"], ["D404", "V16"],
    ["D405", "V16"], ["D406", "W16"], ["D407", "W16"], ["D408", "W14"],
  ]),
  ...region("compressor_band3", [
    ["R300", "O11"], ["R301", "N9"], ["R302", "O10"], ["R303", "O9"], ["R304", "O10"],
    ["R305", "O11"], ["R306", "O11"], ["R307", "P11"], ["R308", "P11"], ["R309", "O12"],
    ["R310", "P9"], ["R311", "P9"], ["R312", "Q9"], ["R313", "Q10"], ["R314", "Q12"],
    ["R315", "Q11"], ["R316", "Q10"], ["R317", "Q10"], ["R318", "Q9"], ["R319", "R9"],
    ["R320", "R11"], ["R321", "S12"], ["R322", "S10"], ["R323", "S9"], ["R324", "S11"],
    ["R325", "S11"], ["R326", "S10"], ["R327", "T9"], ["R328", "T11"], ["R329", "T12"],
    ["R330", "T10"], ["R331", "U9"], ["R332", "U12"], ["R333", "U11"], ["R334", "U10"],
    ["R335", "U12"], ["R336", "V11"], ["R337", "V10"], ["R338", "V9"], ["R339", "W11"],
    ["R340", "W10"],
    ["C300", "N11"], ["C301", "O11"], ["C302", "Q10"], ["C303", "Q11"], ["C304", "R10"],
    ["C305", "R11"], ["C306", "S9"], ["C307", "T10"], ["C308", "U11"], ["C309", "U10"],
    ["C310", "V9"],
    ["Q300", "O10"], ["Q301", "O10"], ["Q302", "P10"], ["Q303", "Q11"], ["Q304", "Q11"],
    ["Q305", "R11"], ["Q306", "S10"], ["Q307", "T10"], ["Q308", "T11"], ["Q309", "V11"],
    ["D300", "R10"], ["D301", "R10"], ["D302", "U11"], ["D303", "U10"], ["D304", "V11"],
    ["D305", "V11"], ["D306", "W11"], ["D307", "W11"], ["D308", "W10"],
  ]),
  ...region("compressor_band2", [
    ["R200", "O8"], ["R201", "N6"], ["R202", "O6"], ["R203", "O6"], ["R204", "O6"],
    ["R205", "O7"], ["R206", "O7"], ["R207", "P7"], ["R208", "P7"], ["R209", "O8"],
    ["R210", "P6"], ["R211", "P6"], ["R212", "Q5"], ["R213", "Q6"], ["R214", "Q8"],
    ["R215", "Q7"], ["R216", "Q7"], ["R217", "Q6"], ["R218", "Q6"], ["R219", "R6"],
    ["R220", "R7"], ["R221", "S8"], ["R222", "S7"], ["R223", "S6"], ["R224", "S7"],
    ["R225", "S7"], ["R226", "S6"], ["R227", "T6"], ["R228", "T7"], ["R229", "T8"],
    ["R230", "T6"], ["R231", "U6"], ["R232", "U8"], ["R233", "U7"], ["R234", "U6"],
    ["R235", "U8"], ["R236", "V8"], ["R237", "V6"], ["R238", "V6"], ["R239", "W7"],
    ["R240", "W6"],
    ["C200", "N7"], ["C201", "O7"], ["C202", "Q7"], ["C203", "Q7"], ["C204", "R6"],
    ["C205", "R7"], ["C206", "S6"], ["C207", "T6"], ["C208", "U8"], ["C209", "U6"],
    ["C210", "V6"],
    ["Q200", "O6"], ["Q201", "P6"], ["Q202", "P6"], ["Q203", "Q7"], ["Q204", "Q8"],
    ["Q205", "R7"], ["Q206", "S6"], ["Q207", "T6"], ["Q208", "T7"], ["Q209", "V8"],
    ["D200", "R6"], ["D201", "R6"], ["D202", "U8"], ["D203", "U6"], ["D204", "V7"],
    ["D205", "V7"], ["D206", "W7"], ["D207", "W7"], ["D208", "W6"],
  ]),
  ...region("compressor_band1", [
    ["R100", "O4"], ["R101", "N2"], ["R102", "O2"], ["R103", "O2"], ["R104", "O2"],
    ["R105", "O3"], ["R106", "O3"], ["R107", "P3"], ["R108", "P3"], ["R109", "O4"],
    ["R110", "P2"], ["R111", "P2"], ["R112", "Q2"], ["R113", "Q2"], ["R114", "Q4"],
    ["R115", "Q3"], ["R116", "Q3"], ["R117", "Q2"], ["R118", "Q2"], ["R119", "R2"],
    ["R120", "R3"], ["R121", "S4"], ["R122", "S3"], ["R123", "S2"], ["R124", "S3"],
    ["R125", "S3"], ["R126", "S2"], ["R127", "T2"], ["R128", "T3"], ["R129", "T4"],
    ["R130", "T2"], ["R131", "U2"], ["R132", "U4"], ["R133", "U3"], ["R134", "U3"],
    ["R135", "U4"], ["R136", "V4"], ["R137", "V2"], ["R138", "V2"], ["R139", "W3"],
    ["R140", "W3"],
    // No C103 is drawn in band 1 (bands 2-4 have Cn03).
    ["C100", "N3"], ["C101", "O3"], ["C102", "Q3"], ["C104", "R2"], ["C105", "R3"],
    ["C106", "S2"], ["C107", "T3"], ["C108", "U4"], ["C109", "U2"], ["C110", "V2"],
    ["Q100", "O3"], ["Q101", "P3"], ["Q102", "P3"], ["Q103", "Q3"], ["Q104", "Q4"],
    ["Q105", "R3"], ["Q106", "S2"], ["Q107", "T2"], ["Q108", "T3"], ["Q109", "V4"],
    ["D100", "R2"], ["D101", "R2"], ["D102", "U4"], ["D103", "U2"], ["D104", "V3"],
    ["D105", "V3"], ["D106", "W3"], ["D107", "W3"], ["D108", "W2"],
  ]),
  ...region("summation", [
    ["R530", "K11"], ["R531", "J11"], ["R532", "J10"], ["R533", "J10"], ["R534", "J10"],
    ["R535", "J9"], ["R536", "I9"], ["R537", "J11"],
    ["C530", "J12"], ["C531", "J11"], ["C532", "J11"], ["C533", "J11"], ["C534", "I9"],
    ["Q530", "J11"], ["Q531", "K10"], ["D530", "I10"], ["D531", "I11"], ["D532", "I11"],
  ]),
  // Drawn beside the addition stage, outside its box, captioned "Switches mounted externally".
  ...region("mode_switches", [["S1", "H11"], ["S2", "H10"]]),
  ...region("output2_amplifier", [
    ["R540", "J7"], ["R541", "I7"], ["R542", "I6"], ["R543", "I6"], ["R544", "J5"],
    ["R545", "J6"], ["R546", "I7"], ["R547", "I6"], ["R548", "I6"], ["R549", "H6"],
    ["C540", "J6"], ["C541", "H7"], ["Q540", "I6"], ["Q541", "I7"], ["Q542", "I7"],
  ]),
  ...region("line_amplifier", [
    ["R700", "G7"], ["R701", "G6"], ["R702", "G5"], ["R703", "F6"], ["R704", "E7"],
    ["R705", "F6"], ["R706", "E6"], ["R707", "E6"], ["R708", "E8"], ["R709", "E6"],
    ["R710", "E6"], ["R711", "D7"], ["R712", "C6"], ["R713", "C6"],
    ["C700", "F7"], ["C701", "F6"], ["C702", "F6"], ["C703", "E7"], ["C704", "F8"],
    ["D700", "G6"], ["D701", "D7"], ["D702", "D6"],
    ["Q700", "F6"], ["Q701", "E7"], ["Q702", "E7"], ["Q703", "C6"], ["Q704", "C7"],
    ["Q705", "D7"], ["Q706", "D6"], ["Q707", "E6"], ["Q708", "D5"],
  ]),
  ...region("meter_amplifier", [
    ["R580", "L9"], ["R581", "L8"], ["R582", "L8"], ["R583", "L8"], ["R584", "L9"],
    ["R585", "M8"], ["R586", "M8"], ["R587", "M8"],
    ["C580", "L9"], ["C581", "M9"], ["C582", "M9"], ["Q580", "L8"],
    // A transistor symbol drawn above Q580 with no designator printed beside it.
    ["?M9-1", "M9"],
  ]),
  ...region("power_supply", [
    ["R600", "C12"], ["R601", "D11"], ["R602", "D10"], ["R603", "D10"], ["R605", "D10"],
    ["R606", "D9"], ["R607", "E9"], ["R608", "E9"], ["R609", "F12"], ["R610", "F12"],
    ["R611", "F10"], ["R612", "G10"], ["R613", "F9"], ["R614", "D9"],
    ["C600", "D9"], ["C601", "E11"], ["C602", "E10"], ["C603", "F10"],
    ["D600", "C11"], ["D601", "C11"], ["D602", "D11"], ["D603", "D9"],
    ["ZD600", "E11"], ["ZD601", "F10"],
    ["Q600", "D12"], ["Q601", "D11"], ["Q602", "D10"], ["Q603", "G10"],
  ]),
  ...region("oscillator", [
    ["R800", "C4"], ["R801", "C3"], ["R802", "C2"], ["R803", "D2"], ["R804", "D3"],
    ["R805", "D4"], ["R806", "D2"], ["R807", "E2"], ["R808", "E2"], ["R809", "E3"],
    ["R810", "E2"], ["R812", "F2"], ["R813", "F3"], ["R814", "F2"], ["R815", "F2"],
    ["R816", "F2"], ["R817", "G3"], ["R818", "G3"], ["R819", "G3"], ["R820", "H3"],
    ["R821", "H2"], ["R822", "I1"], ["R823", "H4"], ["R824", "I2"], ["R825", "I2"],
    ["R826", "I3"], ["R827", "I3"], ["R828", "I3"], ["R829", "J3"], ["R830", "J4"],
    // "R831" is printed twice: on the vertical resistor at F4 and on the horizontal one at
    // G4 (in series with D803). The second print is recorded as unreadable, not guessed.
    ["R831", "F4"], ["?G4-1", "G4"],
    ["C800", "D2"], ["C801", "E3"], ["C802", "E3"], ["C803", "F3"], ["C804", "F2"],
    ["C805", "G2"], ["C807", "G2"], ["C808", "H2"], ["C809", "H2"], ["C810", "H3"],
    ["C811", "I2"], ["C812", "J2"],
    ["D800", "C2"], ["D801", "I4"], ["D802", "I3"], ["D803", "G4"], ["ZD800", "G3"],
    ["Q800", "D4"], ["Q801", "D2"], ["Q802", "E3"], ["Q803", "F3"], ["Q805", "H3"],
    ["Q806", "H4"], ["Q807", "I4"], ["Q808", "I2"],
  ]),
]

// Edge-connector pins (circled numbers without a dot, circled letters) and every drawn
// continuation arrow (supply rails entering or leaving a block).
export const SHEET_CONTINUATIONS: readonly SheetContinuation[] = [
  ...continuations("input_stages", [["pin 10 Input", "C14"], ["rail 18v", "C17"], ["rail 10v", "D16"]]),
  ...continuations("filter_driver", [["pin 6 O/P 1", "K14"], ["rail 10v", "I14"]]),
  ...continuations("band4_filter", [["pin S B4 In", "M16"], ["rail 10v", "L17"]]),
  ...continuations("band3_filter", [["pin M B3 In", "M11"], ["rail 10v", "L12"], ["rail 18v", "L12"]]),
  ...continuations("band2_derivation", [["pin J B2 In", "M6"], ["rail 18v", "K7"]]),
  ...continuations("band1_filter", [["pin F B1 In", "M3"], ["rail 18v", "K4"]]),
  ...continuations("compressor_band4", [
    ["pin R B4 Out", "S16"], ["rail 9.1v", "O17"], ["rail 18v", "W17"], ["rail 9.1v", "W16"],
    ["rail 3.8v", "U17"], ["rail 3.2v", "V17"],
  ]),
  ...continuations("compressor_band3", [
    ["pin L B3 Out", "S12"], ["rail 9.1v", "O12"], ["rail 18v", "W12"], ["rail 9.1v", "W11"],
    ["rail 3.8v", "U12"], ["rail 3.2v", "V12"],
  ]),
  ...continuations("compressor_band2", [
    ["pin H B2 Out", "S8"], ["rail 9.1v", "O8"], ["rail 18v", "W8"], ["rail 9.1v", "W7"],
    ["rail 3.8v", "U8"], ["rail 3.2v", "V8"],
  ]),
  ...continuations("compressor_band1", [
    ["pin B B1 Out", "S4"], ["rail 9.1v", "O4"], ["rail 18v", "W4"], ["rail 9.1v", "W3"],
    ["rail 3.8v", "U4"], ["rail 3.2v", "V4"],
  ]),
  ...continuations("summation", [["pin D Noise reduction override", "K9"], ["rail 18v", "K12"]]),
  ...continuations("mode_switches", [
    ["pin 9 Playback mode input", "H11"], ["pin 7 Record mode input", "H11"],
    ["pin 8 Noise reduction signal", "H10"],
  ]),
  ...continuations("output2_amplifier", [["pin 4 Output 2", "H7"], ["rail 18v", "H8"], ["rail 10v", "J7"]]),
  ...continuations("line_amplifier", [
    ["pin N Line Amplifier Output", "C6"], ["pin 12 Line Amplifier Output", "C6"],
    ["pin 11 Input", "G7"], ["pin 14 To power (normally pin 13)", "G8"],
  ]),
  ...continuations("meter_amplifier", [["pin 2 Meter signal", "M8"], ["rail 10v", "L10"], ["rail 18v", "L10"]]),
  ...continuations("power_supply", [
    ["pin 15 +24v", "C12"], ["pin 13 +18v", "G12"], ["pin T Earth", "C9"], ["pin 16 Earth", "C9"],
    ["18v to other circuits", "G12"], ["10v", "G11"], ["9.1v", "G11"], ["3.8v", "G10"],
    ["3.2v", "G9"], ["0v", "G9"],
  ]),
  ...continuations("oscillator", [
    ["pin D Noise reduction override", "C2"], ["pin A Oscillator output", "I2"],
    ["pin 1 Record Interlock (24v in Rec)", "J2"],
    ["pin 3 Dolby tone on-off, connect to 0v to operate", "J1"],
    ["rail 18v", "C5"], ["rail 9.1V", "G3"],
  ]),
]
