// Mealy machine for live feedback on Build Summary panel.
//
// Formal definition:
//   Q  = { q0 (empty build), q1 (build in progress) }
//   Σ  = { SELECT(category, part), REMOVE(category), CLEAR }
//   Δ  = outputs { totalWatts, wattsDelta, requiredPsuWatts, psuStatus }
//   q0 = empty build
//   δ  = SELECT -> q1
//        REMOVE -> q0 if no part is left, otherwise q1
//        CLEAR  -> q0
//   λ  = computed on the transition from the build before and after it, so the output
//        depends on the input as well as the state (that is what makes it a Mealy
//        machine). Example: SELECT of a CPU and REMOVE of that CPU print opposite
//        wattsDelta values, even though both start from the same state.
//
// The state also carries the current build, which is the data the outputs are computed from.

import { EMPTY_BUILD } from "@/types/types";
import type { Build, Category, Part, PartMap } from "@/types/types";
import {
  psuSufficient,
  requiredPsuWatts,
  selectedCount,
  totalWatts,
} from "@/types/rules";

export type MealyPhase = "q0" | "q1";

export interface MealyState {
  readonly phase: MealyPhase;
  readonly build: Build;
}

export type MealyInput =
  | { type: "SELECT"; category: Category; part: Part }
  | { type: "REMOVE"; category: Category }
  | { type: "CLEAR" };

export type PsuStatus = "none" | "ok" | "low";

export interface MealyOutput {
  /** estimated draw of the whole build, in watts */
  readonly totalWatts: number;
  /** watts added (+) or removed (-) by the transition that just happened */
  readonly wattsDelta: number;
  /** minimum PSU wattage for this build, with headroom */
  readonly requiredPsuWatts: number;
  /** none = no PSU picked yet, ok = covers the build, low = too weak */
  readonly psuStatus: PsuStatus;
}

export interface MealyResult {
  readonly state: MealyState;
  readonly output: MealyOutput;
}

/** The only place a part is written into a build. */
function withPart<C extends Category>(
  build: Build,
  category: C,
  part: PartMap[C] | null,
): Build {
  return { ...build, [category]: part };
}

function outputFor(build: Build, wattsDelta: number): MealyOutput {
  return {
    totalWatts: totalWatts(build),
    wattsDelta,
    requiredPsuWatts: requiredPsuWatts(build),
    psuStatus:
      build.psu === null ? "none" : psuSufficient(build) ? "ok" : "low",
  };
}

const phaseOf = (build: Build): MealyPhase =>
  selectedCount(build) === 0 ? "q0" : "q1";

/** Start state q0 and its initial output. */
export const MEALY_START: MealyResult = {
  state: { phase: "q0", build: EMPTY_BUILD },
  output: outputFor(EMPTY_BUILD, 0),
};

/** One transition: (state, input) -> (next state, output). */
export function mealyStep(state: MealyState, input: MealyInput): MealyResult {
  let build: Build;

  switch (input.type) {
    case "SELECT":
      build = withPart(state.build, input.category, input.part);
      break;
    case "REMOVE":
      build = withPart(state.build, input.category, null);
      break;
    case "CLEAR":
      build = EMPTY_BUILD;
      break;
    default: {
      const _exhaustive: never = input; // compile error if an input is not handled
      return _exhaustive;
    }
  }

  const wattsDelta = totalWatts(build) - totalWatts(state.build);
  return {
    state: { phase: phaseOf(build), build },
    output: outputFor(build, wattsDelta),
  };
}
