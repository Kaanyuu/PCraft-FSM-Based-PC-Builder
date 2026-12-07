// DFA that validates a finished build
//
// The build is turned into a fixed-length input string, one symbol per slot, always in
// this order: CPU, motherboard, RAM, storage, GPU, PSU, case. Each symbol says whether
// that slot is fine, missing, or in conflict (the compatibility checks in rules.ts
// happen while the symbol is produced). The DFA then reads the string.
//
// Formal definition M = (Q, Σ, δ, q0, F):
//   Q  = { q0, q1_iGPU, q1_noGPU, q2_iGPU, q2_noGPU, q3_iGPU, q3_noGPU,
//          q4_iGPU, q4_noGPU, q5, q6, qF1, qF2, qDead }
//   Σ  = the 20 symbols in SYMBOLS below
//   q0 = start
//   F  = { qF1 (valid build with a case), qF2 (valid build, the user owns a case) }
//   δ  = DELTA below: a total function. Every (state, symbol) pair has an entry, and
//        every pair that is not a step along the accepting path goes to qDead.
//
// Accepting path:
//   q0 --CPU_IGPU / CPU_NO_IGPU--> q1 --MOBO_OK--> q2 --RAM_OK--> q3 --STORAGE_OK--> q4
//   q4_iGPU  --GPU_OK or GPU_NONE--> q5   (integrated graphics: a dedicated GPU is optional)
//   q4_noGPU --GPU_OK-->             q5   (no integrated graphics: a dedicated GPU is required)
//   q5 --PSU_OK--> q6 --CASE_OK--> qF1
//                     --CASE_OWNED--> qF2

import type { Build, Category } from "@/types/types";
import { caseMatch, needsGPU, psuSufficient, ramMatch, socketMatch } from "@/types/rules";

/* ---------- Alphabet and states ---------- */

export const SYMBOLS = [
  "CPU_IGPU", "CPU_NO_IGPU", "CPU_NONE",
  "MOBO_OK", "MOBO_BAD", "MOBO_NONE",
  "RAM_OK", "RAM_BAD", "RAM_NONE",
  "STORAGE_OK", "STORAGE_NONE",
  "GPU_OK", "GPU_NONE",
  "PSU_OK", "PSU_LOW", "PSU_NONE",
  "CASE_OK", "CASE_BAD", "CASE_OWNED", "CASE_NONE",
] as const;
export type DfaSymbol = (typeof SYMBOLS)[number];

export const STATES = [
  "q0",
  "q1_iGPU", "q1_noGPU",
  "q2_iGPU", "q2_noGPU",
  "q3_iGPU", "q3_noGPU",
  "q4_iGPU", "q4_noGPU",
  "q5", "q6",
  "qF1", "qF2",
  "qDead",
] as const;
export type DfaState = (typeof STATES)[number];

export const START: DfaState = "q0";
export const ACCEPTING: ReadonlySet<DfaState> = new Set<DfaState>(["qF1", "qF2"]);

/* ---------- Transition function ---------- */

const allDead = Object.fromEntries(SYMBOLS.map((s) => [s, "qDead"])) as Record<DfaSymbol, DfaState>;

/** A full row: every symbol goes to qDead except the ones listed. */
const row = (transitions: Partial<Record<DfaSymbol, DfaState>>): Record<DfaSymbol, DfaState> => ({
  ...allDead,
  ...transitions,
});

// Typed as Record<DfaState, ...>, so the compiler rejects a table with a missing state row.
export const DELTA: Record<DfaState, Record<DfaSymbol, DfaState>> = {
  q0: row({ CPU_IGPU: "q1_iGPU", CPU_NO_IGPU: "q1_noGPU" }),

  q1_iGPU: row({ MOBO_OK: "q2_iGPU" }),
  q1_noGPU: row({ MOBO_OK: "q2_noGPU" }),

  q2_iGPU: row({ RAM_OK: "q3_iGPU" }),
  q2_noGPU: row({ RAM_OK: "q3_noGPU" }),

  q3_iGPU: row({ STORAGE_OK: "q4_iGPU" }),
  q3_noGPU: row({ STORAGE_OK: "q4_noGPU" }),

  q4_iGPU: row({ GPU_OK: "q5", GPU_NONE: "q5" }),
  q4_noGPU: row({ GPU_OK: "q5" }), // GPU_NONE falls to qDead: a dedicated GPU is required

  q5: row({ PSU_OK: "q6" }),
  q6: row({ CASE_OK: "qF1", CASE_OWNED: "qF2" }),

  qF1: row({}),
  qF2: row({}),
  qDead: row({}),
};

export const delta = (state: DfaState, symbol: DfaSymbol): DfaState => DELTA[state][symbol];

/* ---------- Build -> input string ---------- */

/** The 7 symbols for a build, always in slot order. */
export function buildToSymbols(build: Build): DfaSymbol[] {
  const { cpu, mobo, ram, storage, gpu, psu } = build;

  return [
    // CPU
    cpu === null ? "CPU_NONE" : needsGPU(cpu) ? "CPU_NO_IGPU" : "CPU_IGPU",
    // Motherboard: its socket must match the CPU
    mobo === null ? "MOBO_NONE" : cpu !== null && !socketMatch(cpu, mobo) ? "MOBO_BAD" : "MOBO_OK",
    // RAM: its type must be supported by the motherboard
    ram === null ? "RAM_NONE" : mobo !== null && !ramMatch(mobo, ram) ? "RAM_BAD" : "RAM_OK",
    // Storage
    storage === null ? "STORAGE_NONE" : "STORAGE_OK",
    // GPU (whether it is required is decided by the DFA, from what it remembers about the CPU)
    gpu === null ? "GPU_NONE" : "GPU_OK",
    // PSU: must cover the estimated wattage
    psu === null ? "PSU_NONE" : psuSufficient(build) ? "PSU_OK" : "PSU_LOW",
    // Case: owning one wins; otherwise it must fit the motherboard
    build.ownsCase
      ? "CASE_OWNED"
      : build.case === null
        ? "CASE_NONE"
        : mobo !== null && !caseMatch(mobo, build.case)
          ? "CASE_BAD"
          : "CASE_OK",
  ];
}

/* ---------- Reading the string ---------- */

/** States visited while reading the symbols, starting with q0. */
export function runDfa(symbols: readonly DfaSymbol[]): DfaState[] {
  const path: DfaState[] = [START];
  for (const symbol of symbols) {
    path.push(delta(path[path.length - 1], symbol));
  }
  return path;
}

/* ---------- Messages for the revision prompt ---------- */

export interface DfaIssue {
  category: Category;
  symbol: DfaSymbol;
  kind: "missing" | "conflict";
  message: string;
}

type IssueInfo = Omit<DfaIssue, "symbol">;

// null = this symbol is not a problem. Typed as Record<DfaSymbol, ...> so every symbol is covered.
const ISSUE_INFO: Record<DfaSymbol, IssueInfo | null> = {
  CPU_IGPU: null,
  CPU_NO_IGPU: null,
  CPU_NONE: { category: "cpu", kind: "missing", message: "Select a processor." },

  MOBO_OK: null,
  MOBO_BAD: { category: "mobo", kind: "conflict", message: "The motherboard socket does not match the CPU." },
  MOBO_NONE: { category: "mobo", kind: "missing", message: "Select a motherboard." },

  RAM_OK: null,
  RAM_BAD: { category: "ram", kind: "conflict", message: "The RAM type is not supported by the motherboard." },
  RAM_NONE: { category: "ram", kind: "missing", message: "Select memory." },

  STORAGE_OK: null,
  STORAGE_NONE: { category: "storage", kind: "missing", message: "Select storage." },

  GPU_OK: null,
  GPU_NONE: { category: "gpu", kind: "missing", message: "This CPU has no integrated graphics, so a dedicated GPU is required." },

  PSU_OK: null,
  PSU_LOW: { category: "psu", kind: "conflict", message: "The power supply is too weak for this build." },
  PSU_NONE: { category: "psu", kind: "missing", message: "Select a power supply." },

  CASE_OK: null,
  CASE_OWNED: null,
  CASE_BAD: { category: "case", kind: "conflict", message: "The case cannot hold this motherboard size." },
  CASE_NONE: { category: "case", kind: "missing", message: "Select a case or mark that you already own one." },
};

// What the state should be before each of the 7 slots if everything so far were fine.
const ROUTE_IGPU: readonly DfaState[] = ["q0", "q1_iGPU", "q2_iGPU", "q3_iGPU", "q4_iGPU", "q5", "q6"];
const ROUTE_NO_IGPU: readonly DfaState[] = ["q0", "q1_noGPU", "q2_noGPU", "q3_noGPU", "q4_noGPU", "q5", "q6"];

/**
 * Every slot that would send the DFA to qDead if all the slots before it were fine.
 * The DFA itself stops at the first one; this lists all of them for the revision prompt.
 * It uses DELTA, so there is no second copy of the rules.
 */
function findIssues(symbols: readonly DfaSymbol[]): DfaIssue[] {
  const route = symbols[0] === "CPU_NO_IGPU" ? ROUTE_NO_IGPU : ROUTE_IGPU;
  const issues: DfaIssue[] = [];
  symbols.forEach((symbol, i) => {
    if (delta(route[i], symbol) !== "qDead") return;
    const info = ISSUE_INFO[symbol];
    if (info) issues.push({ ...info, symbol });
  });
  return issues;
}

/* ---------- Public API ---------- */

export interface DfaResult {
  /** true when the DFA ends in qF1 or qF2 */
  valid: boolean;
  finalState: DfaState;
  /** which accepting state: a case is in the build, or the user owns one */
  acceptedAs: "with-case" | "own-case" | null;
  /** the input string the DFA read */
  symbols: DfaSymbol[];
  /** the states it passed through, q0 first */
  path: DfaState[];
  /** empty when valid; otherwise what is missing or in conflict */
  issues: DfaIssue[];
}

export function validateBuild(build: Build): DfaResult {
  const symbols = buildToSymbols(build);
  const path = runDfa(symbols);
  const finalState = path[path.length - 1];

  return {
    valid: ACCEPTING.has(finalState),
    finalState,
    acceptedAs: finalState === "qF1" ? "with-case" : finalState === "qF2" ? "own-case" : null,
    symbols,
    path,
    issues: findIssues(symbols),
  };
}