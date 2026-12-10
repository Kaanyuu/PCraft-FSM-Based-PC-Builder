import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Cpu,
  GitBranch,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import type {
  Build,
  Case,
  Category,
  Cpu as CpuPart,
  Gpu,
  Mobo,
  Psu,
  Ram,
  Storage,
} from "@/types/types";
import { EMPTY_BUILD } from "@/types/types";
import { CATALOG } from "@/types/catalog.types";
import { isCompatibleWithBuild } from "@/types/rules";
import { validateBuild, type DfaResult, type DfaState } from "@/machines/dfa";
import { mealyStep, type MealyInput, type MealyResult } from "@/machines/mealy";
import { CATEGORY_META } from "@/constants/categoryMeta";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface MealyLogEntry {
  id: number;
  fromPhase: "q0" | "q1";
  inputLabel: string;
  toPhase: "q0" | "q1";
  wattsDelta: number;
  totalWatts: number;
  psuStatus: string;
  previewMode: string;
}

interface MachineSimulatorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  build: Build;
  activeCategory: Category;
  searchQuery: string;
  filteredCount: number;
  filteredNames: string[];
  dfa: DfaResult;
  mealy: MealyResult;
  mealyLogs: MealyLogEntry[];
  onTriggerMealy: (input: MealyInput) => void;
}

type MachineTab = "dfa" | "moore" | "mealy";
type SimSourceMode = "live" | "sample";

interface SampleScenario {
  id: string;
  label: string;
  description: string;
  category: Category;
  query: string;
  build: Build;
  sampleTransitions: MealyInput[];
}

function buildSampleScenarios(): SampleScenario[] {
  const cpuWithIgpu: CpuPart =
    CATALOG.cpu.find((c) => c.hasIGPU) ?? CATALOG.cpu[0];
  const cpuNoIgpu: CpuPart =
    CATALOG.cpu.find((c) => !c.hasIGPU) ?? CATALOG.cpu[0];

  const matchingMobo: Mobo =
    CATALOG.mobo.find((m) => m.socket === cpuWithIgpu.socket) ??
    CATALOG.mobo[0];
  const mismatchMobo: Mobo =
    CATALOG.mobo.find((m) => m.socket !== cpuWithIgpu.socket) ??
    CATALOG.mobo[0];

  const matchingRam: Ram =
    CATALOG.ram.find((r) => r.type === matchingMobo.ramType) ?? CATALOG.ram[0];
  const mismatchRam: Ram =
    CATALOG.ram.find((r) => r.type !== matchingMobo.ramType) ?? CATALOG.ram[0];

  const storage: Storage = CATALOG.storage[0];
  const gpu: Gpu = CATALOG.gpu[0];

  const matchingCase: Case =
    CATALOG.case.find((c) => c.formFactors.includes(matchingMobo.formFactor)) ??
    CATALOG.case[0];

  const highPsu: Psu =
    [...CATALOG.psu].sort((a, b) => b.watts - a.watts)[0] ?? CATALOG.psu[0];
  const lowPsu: Psu =
    [...CATALOG.psu].sort((a, b) => a.watts - b.watts)[0] ?? CATALOG.psu[0];

  const validWithCaseBuild: Build = {
    cpu: cpuWithIgpu,
    mobo: matchingMobo,
    ram: matchingRam,
    storage,
    gpu,
    psu: highPsu,
    case: matchingCase,
    ownsCase: false,
  };

  const validOwnCaseBuild: Build = {
    ...validWithCaseBuild,
    case: null,
    ownsCase: true,
  };

  const noIgpuMissingGpuBuild: Build = {
    cpu: cpuNoIgpu,
    mobo:
      CATALOG.mobo.find((m) => m.socket === cpuNoIgpu.socket) ?? matchingMobo,
    ram: matchingRam,
    storage,
    gpu: null,
    psu: highPsu,
    case: matchingCase,
    ownsCase: false,
  };

  const conflictBuild: Build = {
    cpu: cpuWithIgpu,
    mobo: mismatchMobo,
    ram: mismatchRam,
    storage,
    gpu,
    psu: highPsu,
    case: matchingCase,
    ownsCase: false,
  };

  const lowPsuBuild: Build = {
    cpu: [...CATALOG.cpu].sort((a, b) => b.tdp - a.tdp)[0] ?? cpuWithIgpu,
    mobo: matchingMobo,
    ram: matchingRam,
    storage,
    gpu: [...CATALOG.gpu].sort((a, b) => b.vramGB - a.vramGB)[0] ?? gpu,
    psu: lowPsu,
    case: matchingCase,
    ownsCase: false,
  };

  return [
    {
      id: "valid-case",
      label: "Valid Build (qF1)",
      description: "Complete compatible build with a selected PC case.",
      category: "case",
      query: "",
      build: validWithCaseBuild,
      sampleTransitions: [
        { type: "SELECT", category: "cpu", part: cpuWithIgpu },
        { type: "SELECT", category: "mobo", part: matchingMobo },
        { type: "SELECT", category: "psu", part: highPsu },
      ],
    },
    {
      id: "valid-own-case",
      label: "Own Case (qF2)",
      description: "Complete compatible build where user already owns a case.",
      category: "case",
      query: "",
      build: validOwnCaseBuild,
      sampleTransitions: [
        { type: "SELECT", category: "cpu", part: cpuWithIgpu },
        { type: "TOGGLE_CASE" },
      ],
    },
    {
      id: "no-igpu",
      label: "No iGPU + No GPU",
      description:
        "CPU lacks integrated graphics and no dedicated GPU is picked.",
      category: "gpu",
      query: "",
      build: noIgpuMissingGpuBuild,
      sampleTransitions: [{ type: "SELECT", category: "cpu", part: cpuNoIgpu }],
    },
    {
      id: "conflict",
      label: "Socket & RAM Conflict",
      description: "Mobo socket and RAM type conflict with selected parts.",
      category: "mobo",
      query: "",
      build: conflictBuild,
      sampleTransitions: [
        { type: "SELECT", category: "cpu", part: cpuWithIgpu },
        { type: "SELECT", category: "mobo", part: mismatchMobo },
      ],
    },
    {
      id: "low-psu",
      label: "PSU Wattage Low",
      description: "High-draw parts paired with a lower-wattage PSU.",
      category: "psu",
      query: "",
      build: lowPsuBuild,
      sampleTransitions: [{ type: "SELECT", category: "psu", part: lowPsu }],
    },
  ];
}

const DFA_STAGES: {
  slot: string;
  states: DfaState[];
  label: string;
}[] = [
  { slot: "Start", states: ["q0"], label: "q0 (Start)" },
  { slot: "01 CPU", states: ["q1_iGPU", "q1_noGPU"], label: "q1 (CPU)" },
  { slot: "02 Mobo", states: ["q2_iGPU", "q2_noGPU"], label: "q2 (Mobo)" },
  { slot: "03 RAM", states: ["q3_iGPU", "q3_noGPU"], label: "q3 (RAM)" },
  {
    slot: "04 Storage",
    states: ["q4_iGPU", "q4_noGPU"],
    label: "q4 (Storage)",
  },
  { slot: "05 GPU", states: ["q5"], label: "q5 (GPU)" },
  { slot: "06 PSU", states: ["q6"], label: "q6 (PSU)" },
  { slot: "07 Case", states: ["qF1", "qF2"], label: "qF1 / qF2" },
];

export function MachineSimulatorDialog({
  open,
  onOpenChange,
  build,
  activeCategory,
  searchQuery,
  filteredCount,
  filteredNames,
  dfa,
  mealy,
  mealyLogs,
  onTriggerMealy,
}: MachineSimulatorDialogProps) {
  const [tab, setTab] = useState<MachineTab>("dfa");
  const [sourceMode, setSourceMode] = useState<SimSourceMode>("live");
  const scenarios = useMemo(() => buildSampleScenarios(), []);
  const [selectedSampleId, setSelectedSampleId] = useState<string>(
    scenarios[0].id,
  );

  const [sampleQueryOverride, setSampleQueryOverride] = useState<{
    sampleId: string;
    value: string;
  } | null>(null);

  const activeSample =
    scenarios.find((s) => s.id === selectedSampleId) ?? scenarios[0];

  const sampleQuery =
    sampleQueryOverride?.sampleId === activeSample.id
      ? sampleQueryOverride.value
      : activeSample.query;

  const setSampleQuery = (value: string) => {
    setSampleQueryOverride({ sampleId: activeSample.id, value });
  };

  // Effective machine inputs depending on Live vs. Sample mode
  const effectiveBuild = sourceMode === "live" ? build : activeSample.build;
  const effectiveCategory =
    sourceMode === "live" ? activeCategory : activeSample.category;
  const effectiveQuery = sourceMode === "live" ? searchQuery : sampleQuery;

  const effectiveDfa = useMemo(
    () => (sourceMode === "live" ? dfa : validateBuild(effectiveBuild)),
    [sourceMode, dfa, effectiveBuild],
  );

  const sampleMooreParts = useMemo(() => {
    if (sourceMode === "live") return null;
    const q = sampleQuery.trim().toLowerCase();
    const chosenId = effectiveBuild[effectiveCategory]?.id;
    return CATALOG[effectiveCategory].filter((part) => {
      const text = JSON.stringify(part).toLowerCase();
      const matchesQuery = !q || text.includes(q);
      const compatible =
        part.id === chosenId ||
        isCompatibleWithBuild(effectiveCategory, part, effectiveBuild);
      return matchesQuery && compatible;
    });
  }, [sourceMode, sampleQuery, effectiveCategory, effectiveBuild]);

  const effectiveFilteredCount =
    sourceMode === "live" ? filteredCount : (sampleMooreParts?.length ?? 0);
  const effectiveFilteredNames =
    sourceMode === "live"
      ? filteredNames
      : (sampleMooreParts?.map((p) => p.name) ?? []);

  const sampleMealySim = useMemo(() => {
    if (sourceMode === "live") return null;
    let current = { phase: "q0" as "q0" | "q1", build: EMPTY_BUILD };
    const entries: MealyLogEntry[] = [];
    activeSample.sampleTransitions.forEach((input, idx) => {
      const next = mealyStep(current, input);
      entries.push({
        id: idx + 1,
        fromPhase: current.phase,
        inputLabel:
          input.type === "SELECT"
            ? `SELECT(${input.category}, ${input.part.name})`
            : input.type,
        toPhase: next.state.phase,
        wattsDelta: next.output.wattsDelta,
        totalWatts: next.output.totalWatts,
        psuStatus: next.output.psuStatus,
        previewMode: next.output.previewMode,
      });
      current = next.state;
    });
    const finalStep = mealyStep(current, {
      type: "SELECT",
      category: "storage",
      part: CATALOG.storage[0],
    });
    return {
      result: { state: current, output: finalStep.output },
      logs: entries.reverse(),
    };
  }, [sourceMode, activeSample]);

  const effectiveMealy = sourceMode === "live" ? mealy : sampleMealySim!.result;
  const effectiveMealyLogs =
    sourceMode === "live" ? mealyLogs : sampleMealySim!.logs;

  const dfaTapeKey = `${sourceMode}-${selectedSampleId}-${effectiveDfa.symbols.join(",")}`;
  const [cursorOverride, setCursorOverride] = useState<{
    key: string;
    value: number;
  } | null>(null);

  const stepCursor =
    cursorOverride?.key === dfaTapeKey
      ? cursorOverride.value
      : effectiveDfa.symbols.length;

  const setStepCursor = (updater: number | ((prev: number) => number)) => {
    setCursorOverride((prev) => {
      const current =
        prev?.key === dfaTapeKey ? prev.value : effectiveDfa.symbols.length;
      const nextValue =
        typeof updater === "function" ? updater(current) : updater;
      return { key: dfaTapeKey, value: nextValue };
    });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  if (!open) return null;

  const visiblePath = effectiveDfa.path.slice(0, stepCursor + 1);
  const currentDfaState = visiblePath[visiblePath.length - 1] ?? "q0";

  const stepForward = () => {
    setStepCursor((prev) =>
      prev >= effectiveDfa.symbols.length
        ? 0
        : Math.min(prev + 1, effectiveDfa.symbols.length),
    );
  };

  const normalizedQuery = effectiveQuery
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trimStart();
  const queryChars = Array.from(normalizedQuery);
  const activeMeta = CATEGORY_META.find((c) => c.id === effectiveCategory)!;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sim-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-primary uppercase">
              Automata Live Visualizer
            </p>
            <h2
              id="sim-dialog-title"
              className="mt-1 font-display text-xl font-extrabold tracking-tight text-foreground"
            >
              Finite State Machine Simulation
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Live vs. Sample Switcher */}
            <div className="inline-flex rounded-lg border border-border bg-muted p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSourceMode("live")}
                className={cn(
                  "rounded-md px-2.5 py-1 transition-colors",
                  sourceMode === "live"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Live Build
              </button>
              <button
                type="button"
                onClick={() => setSourceMode("sample")}
                className={cn(
                  "flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors",
                  sourceMode === "sample"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Sparkles className="size-3" />
                Sample Scenarios
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close simulator"
              className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Sample Scenario Picker Bar */}
        {sourceMode === "sample" && (
          <div className="border-b border-border bg-accent/40 px-6 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {scenarios.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedSampleId(sc.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors",
                    selectedSampleId === sc.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  {sc.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              <span className="font-semibold text-foreground">Preset:</span>{" "}
              {activeSample.description}
            </p>
          </div>
        )}

        {/* 3 Machine Tabs */}
        <div
          role="tablist"
          aria-label="Finite state machines"
          className="grid grid-cols-3 border-b border-border bg-muted/50 px-6 pt-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "dfa"}
            onClick={() => setTab("dfa")}
            className={cn(
              "flex items-center justify-center gap-2 border-b-2 pb-3 text-xs font-bold tracking-wider uppercase transition-colors",
              tab === "dfa"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <GitBranch className="size-3.5" />
            1. DFA (Validation)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "moore"}
            onClick={() => setTab("moore")}
            className={cn(
              "flex items-center justify-center gap-2 border-b-2 pb-3 text-xs font-bold tracking-wider uppercase transition-colors",
              tab === "moore"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Search className="size-3.5" />
            2. Moore (Filtering)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "mealy"}
            onClick={() => setTab("mealy")}
            className={cn(
              "flex items-center justify-center gap-2 border-b-2 pb-3 text-xs font-bold tracking-wider uppercase transition-colors",
              tab === "mealy"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Activity className="size-3.5" />
            3. Mealy (Feedback)
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "dfa" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 p-4">
                <div>
                  <p className="text-xs font-bold text-foreground">
                    Deterministic Finite Automaton: M = (Q, Σ, δ, q0, F)
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Reads the 7-slot build tape in fixed order. Accepting
                    states:{" "}
                    <code className="font-mono font-semibold text-primary">
                      F = {"{qF1, qF2}"}
                    </code>
                    .
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setStepCursor(0)}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset Tape
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={stepForward}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <Play className="size-3.5" />
                    {stepCursor >= effectiveDfa.symbols.length
                      ? "Replay Step-by-Step"
                      : `Step (${stepCursor + 1}/${effectiveDfa.symbols.length})`}
                  </Button>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  Input String (7-Slot Symbol Tape)
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-7">
                  {effectiveDfa.symbols.map((sym, idx) => {
                    const isRead = idx < stepCursor;
                    const isNext = idx === stepCursor;
                    const isBad =
                      sym.endsWith("_NONE") ||
                      sym.endsWith("_BAD") ||
                      sym === "PSU_LOW";

                    return (
                      <div
                        key={`${idx}-${sym}`}
                        className={cn(
                          "rounded-lg border p-2.5 text-center transition-all",
                          isNext
                            ? "border-primary bg-accent ring-2 ring-primary/30"
                            : isRead
                              ? isBad
                                ? "border-destructive/40 bg-destructive/10"
                                : "border-primary/40 bg-primary/5"
                              : "border-border bg-card opacity-55",
                        )}
                      >
                        <span className="block text-[9px] font-semibold text-muted-foreground uppercase">
                          {CATEGORY_META[idx].label}
                        </span>
                        <code
                          className={cn(
                            "mt-1 block font-mono text-[11px] font-bold",
                            isBad ? "text-destructive" : "text-foreground",
                          )}
                        >
                          {sym}
                        </code>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  State Transition Path
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/30 p-4">
                  {DFA_STAGES.map((stage, i) => {
                    const matchedState = visiblePath.find((s) =>
                      stage.states.includes(s),
                    );
                    const isCurrent =
                      matchedState !== undefined &&
                      matchedState === currentDfaState;

                    return (
                      <div key={stage.slot} className="flex items-center gap-2">
                        <div
                          className={cn(
                            "rounded-xl border px-3 py-2 text-center transition-all",
                            isCurrent
                              ? "border-primary bg-primary text-primary-foreground shadow-md"
                              : matchedState
                                ? "border-primary/40 bg-accent text-foreground"
                                : "border-border bg-card text-muted-foreground opacity-60",
                          )}
                        >
                          <span className="block text-[9px] tracking-wider uppercase opacity-80">
                            {stage.slot}
                          </span>
                          <span className="font-mono text-xs font-bold">
                            {matchedState ?? stage.label}
                          </span>
                        </div>
                        {i < DFA_STAGES.length - 1 && (
                          <ArrowRight className="size-3.5 text-muted-foreground" />
                        )}
                      </div>
                    );
                  })}

                  <div className="ml-auto">
                    <div
                      className={cn(
                        "rounded-xl border px-3 py-2 text-center",
                        currentDfaState === "qDead"
                          ? "border-destructive bg-destructive text-white shadow-md"
                          : "border-dashed border-border bg-card text-muted-foreground opacity-60",
                      )}
                    >
                      <span className="block text-[9px] tracking-wider uppercase">
                        Trap / Sink
                      </span>
                      <span className="font-mono text-xs font-bold">qDead</span>
                    </div>
                  </div>
                </div>
              </div>

              <div
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4",
                  currentDfaState === "qF1" || currentDfaState === "qF2"
                    ? "border-primary/40 bg-accent/70"
                    : currentDfaState === "qDead"
                      ? "border-destructive/40 bg-destructive/10"
                      : "border-border bg-muted/40",
                )}
              >
                {currentDfaState === "qF1" || currentDfaState === "qF2" ? (
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
                ) : (
                  <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
                )}
                <div className="text-xs">
                  <p className="font-bold text-foreground">
                    Current State:{" "}
                    <code className="font-mono text-primary">
                      {currentDfaState}
                    </code>{" "}
                    —{" "}
                    {currentDfaState === "qF1"
                      ? "ACCEPTED (Valid Build with Case)"
                      : currentDfaState === "qF2"
                        ? "ACCEPTED (Valid Build, User Owns Case)"
                        : currentDfaState === "qDead"
                          ? "REJECTED (Entered Dead State)"
                          : "IN PROGRESS"}
                  </p>
                  {effectiveDfa.issues.length > 0 && (
                    <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-destructive">
                      {effectiveDfa.issues.map((iss) => (
                        <li key={iss.symbol}>
                          [{iss.symbol}] {iss.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "moore" && (
            <div className="space-y-6">
              <div className="rounded-xl border border-border bg-muted/50 p-4">
                <p className="text-xs font-bold text-foreground">
                  Moore Machine: M = (Q, Σ, Δ, δ, λ, q0) — Output Depends Only
                  on Current State
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Each character typed walks a prefix trie node{" "}
                  <code className="font-mono text-primary">q ∈ Q</code>. The
                  output function{" "}
                  <code className="font-mono text-primary">λ(q)</code> emits
                  parts in that trie node filtered by current build
                  compatibility.
                </p>
              </div>

              {sourceMode === "sample" && (
                <div>
                  <label className="block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                    Test Search Query in Sample Mode
                  </label>
                  <input
                    type="text"
                    value={sampleQuery}
                    onChange={(e) => setSampleQuery(e.target.value)}
                    placeholder="Type characters to walk the trie (e.g., i5, ddr5, 850)..."
                    className="mt-1.5 h-10 w-full rounded-lg border border-border bg-muted px-3 text-xs text-foreground outline-none focus:border-primary"
                  />
                </div>
              )}

              <div>
                <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  Prefix Trie State Walk ({activeMeta.title})
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/30 p-4">
                  <div
                    className={cn(
                      "rounded-lg border px-3 py-1.5 font-mono text-xs font-bold",
                      queryChars.length === 0
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-primary/40 bg-accent text-foreground",
                    )}
                  >
                    q0 (root: "")
                  </div>

                  {queryChars.map((ch, idx) => {
                    const prefix = queryChars.slice(0, idx + 1).join("");
                    const isLast = idx === queryChars.length - 1;
                    const isDeadNode = isLast && effectiveFilteredCount === 0;

                    return (
                      <div
                        key={`${idx}-${prefix}`}
                        className="flex items-center gap-2"
                      >
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          '{ch}'
                        </span>
                        <ArrowRight className="size-3.5 text-muted-foreground" />
                        <div
                          className={cn(
                            "rounded-lg border px-3 py-1.5 font-mono text-xs font-bold",
                            isDeadNode
                              ? "border-destructive bg-destructive text-white"
                              : isLast
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-primary/40 bg-accent text-foreground",
                          )}
                        >
                          {isDeadNode
                            ? `qDead ("${prefix}")`
                            : `q("${prefix}")`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                    Active Build Context Read by λ(q)
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    <li>
                      <span className="text-muted-foreground">Category:</span>{" "}
                      <span className="font-semibold text-foreground">
                        {activeMeta.title}
                      </span>
                    </li>
                    <li>
                      <span className="text-muted-foreground">CPU Socket:</span>{" "}
                      <span className="font-semibold text-foreground">
                        {effectiveBuild.cpu
                          ? effectiveBuild.cpu.socket
                          : "Any (none selected)"}
                      </span>
                    </li>
                    <li>
                      <span className="text-muted-foreground">
                        Mobo Socket / RAM / Form:
                      </span>{" "}
                      <span className="font-semibold text-foreground">
                        {effectiveBuild.mobo
                          ? `${effectiveBuild.mobo.socket} · ${effectiveBuild.mobo.ramType} · ${effectiveBuild.mobo.formFactor}`
                          : "Any (none selected)"}
                      </span>
                    </li>
                    <li>
                      <span className="text-muted-foreground">RAM Type:</span>{" "}
                      <span className="font-semibold text-foreground">
                        {effectiveBuild.ram
                          ? effectiveBuild.ram.type
                          : "Any (none selected)"}
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                      State Output λ(q)
                    </p>
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-primary">
                      {effectiveFilteredCount} compatible parts
                    </span>
                  </div>
                  {effectiveFilteredNames.length === 0 ? (
                    <p className="mt-3 text-xs text-destructive">
                      Empty set ∅ (dead state or no compatible match).
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto text-xs text-foreground">
                      {effectiveFilteredNames.map((name) => (
                        <li
                          key={name}
                          className="flex items-center gap-1.5 truncate"
                        >
                          <Cpu className="size-3 shrink-0 text-primary" />
                          <span className="truncate">{name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "mealy" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 p-4">
                <div>
                  <p className="text-xs font-bold text-foreground">
                    Mealy Machine: M = (Q, Σ, Δ, δ, λ, q0) — Output Depends on
                    State + Input Transition
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Every{" "}
                    <code className="font-mono text-primary">
                      SELECT / REMOVE / TOGGLE_CASE / CLEAR
                    </code>{" "}
                    transition computes{" "}
                    <code className="font-mono text-primary">
                      λ(q, σ) = (totalWatts, wattsDelta, psuStatus, previewMode)
                    </code>
                    .
                  </p>
                </div>

                {sourceMode === "live" && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onTriggerMealy({ type: "TOGGLE_CASE" })}
                      className="h-8 text-xs"
                    >
                      Trigger TOGGLE_CASE
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onTriggerMealy({ type: "CLEAR" })}
                      className="h-8 text-xs"
                    >
                      Trigger CLEAR
                    </Button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl border border-primary/40 bg-accent p-3">
                  <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    Current State
                  </span>
                  <span className="mt-1 block font-mono text-base font-extrabold text-primary">
                    {effectiveMealy.state.phase}
                  </span>
                </div>
                <div className="rounded-xl border border-border bg-card p-3">
                  <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    totalWatts
                  </span>
                  <span className="mt-1 block font-mono text-base font-extrabold text-foreground">
                    {effectiveMealy.output.totalWatts} W
                  </span>
                </div>
                <div className="rounded-xl border border-border bg-card p-3">
                  <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    wattsDelta
                  </span>
                  <span className="mt-1 block font-mono text-base font-extrabold text-primary">
                    {effectiveMealy.output.wattsDelta > 0
                      ? `+${effectiveMealy.output.wattsDelta} W`
                      : `${effectiveMealy.output.wattsDelta} W`}
                  </span>
                </div>
                <div className="rounded-xl border border-border bg-card p-3">
                  <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    psuStatus
                  </span>
                  <span className="mt-1 block font-mono text-base font-extrabold text-foreground uppercase">
                    {effectiveMealy.output.psuStatus}
                  </span>
                </div>
                <div className="rounded-xl border border-border bg-card p-3">
                  <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    previewMode
                  </span>
                  <span className="mt-1 block font-mono text-base font-extrabold text-foreground">
                    "{effectiveMealy.output.previewMode}"
                  </span>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  Transition Log: δ(q, σ) → q' and λ(q, σ) → Δ
                </p>
                <div className="mt-2 overflow-hidden rounded-xl border border-border">
                  {effectiveMealyLogs.length === 0 ? (
                    <p className="p-6 text-center text-xs text-muted-foreground">
                      No transitions recorded yet. Select or remove a part (or
                      click a trigger button above) to observe Mealy outputs.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-muted/60 text-[10px] tracking-wider text-muted-foreground uppercase">
                        <tr>
                          <th className="px-3 py-2">From</th>
                          <th className="px-3 py-2">Input (σ)</th>
                          <th className="px-3 py-2">To</th>
                          <th className="px-3 py-2">Δ Watts</th>
                          <th className="px-3 py-2">Total</th>
                          <th className="px-3 py-2">PSU</th>
                          <th className="px-3 py-2">Preview</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border font-mono">
                        {effectiveMealyLogs.map((entry) => (
                          <tr key={entry.id}>
                            <td className="px-3 py-2 font-bold text-muted-foreground">
                              {entry.fromPhase}
                            </td>
                            <td className="px-3 py-2 font-semibold text-foreground">
                              {entry.inputLabel}
                            </td>
                            <td className="px-3 py-2 font-bold text-primary">
                              {entry.toPhase}
                            </td>
                            <td className="px-3 py-2 text-primary">
                              {entry.wattsDelta > 0
                                ? `+${entry.wattsDelta}W`
                                : `${entry.wattsDelta}W`}
                            </td>
                            <td className="px-3 py-2">{entry.totalWatts}W</td>
                            <td className="px-3 py-2 uppercase">
                              {entry.psuStatus}
                            </td>
                            <td className="px-3 py-2">{entry.previewMode}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
