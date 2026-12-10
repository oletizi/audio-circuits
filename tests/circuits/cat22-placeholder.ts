// STRUCTURAL PLACEHOLDER, test-only: every supplied designator of the CAT22 card gets "10k"
// so the card can be built. These are not values of the card: the 20 compressor AOT
// resistors are set at fitting, R502 and R583 have working values in CAT22_WORKING_VALUES.
// ?M9-1 is a transistor and takes a registered model name, not a resistance ("10k" names no
// model and the build would refuse it), so it gets its working value from
// CAT22_WORKING_VALUES (circuits/cat22/supplied-basis.ts: 2N4058, Estimated, the sheet's
// BC416LC note). Spelled out so the type checker proves every supplied designator is
// present. A simulation that uses it records sensitivity or structure, never behaviour.
import type { SuppliedValues } from "../../circuits/cat22/build.ts"
import { workingValue } from "../../circuits/cat22/supplied-basis.ts"

const R = "10k"
const M9_1 = workingValue("?M9-1")

export const PLACEHOLDER: SuppliedValues = {
  R101: R, R102: R, R111: R, R112: R, R117: R, R201: R, R202: R, R211: R, R212: R, R217: R,
  R301: R, R302: R, R311: R, R312: R, R317: R, R401: R, R402: R, R411: R, R412: R, R417: R,
  R583: R, R502: R, "?M9-1": M9_1,
}
