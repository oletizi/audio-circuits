// Inventory designators (circuits/cat22/sheet/inventory.ts) that are deliberately not carried
// into a SheetBlock, or whose part could not be read, and the inventory regions read so far.
// tests/circuits/cat22-sheet.test.ts checks that every designator in a read region appears
// exactly once across the sheet blocks, NOT_CARRIED and UNREAD.

export interface Exclusion {
  readonly designator: string
  readonly reason: string
}

export const NOT_CARRIED: readonly Exclusion[] = []

export const UNREAD: readonly Exclusion[] = []

export const READ_REGIONS: readonly string[] = [
  "input_stages",
  "filter_driver",
  "band1_filter",
  "band2_derivation",
  "band3_filter",
  "band4_filter",
  "compressor_band1",
  "compressor_band2",
  "compressor_band3",
  "compressor_band4",
]
