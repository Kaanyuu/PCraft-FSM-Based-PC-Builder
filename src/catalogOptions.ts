import { CPUS, MOBOS, RAMS, STORAGES, GPUS, PSUS, CASES } from "@/types/dataset.ts";
import type { Build, Category, Part, PartMap } from "@/types/types";
import type { PartOption } from "@/partOption";

const formatCapacity = (gb: number) => (gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`);
// One describer per category. The mapped type makes the compiler check that each
// function receives the right part type (p is a Cpu inside `cpu`, a Mobo inside `mobo`, ...).
const DESCRIBE: {
  [C in Category]: (part: PartMap[C]) => Pick<PartOption, "specs" | "tag">;
} = {
  cpu: (p) => ({
    specs: `${p.cores} cores · ${p.socket} · ${p.tdp} W`,
    tag: p.hasIGPU ? "Has iGPU" : undefined,
  }),
  mobo: (p) => ({ specs: `${p.socket} · ${p.ramType} · ${p.formFactor}` }),
  ram: (p) => ({ specs: `${p.type}-${p.speedMHz} · ${formatCapacity(p.capacityGB)}` }),
  storage: (p) => ({ specs: `${p.kind} · ${formatCapacity(p.capacityGB)}` }),
  gpu: (p) => ({ specs: `${p.vramGB} GB · ${p.tdp} W` }),
  psu: (p) => ({ specs: `${p.watts} W · ${p.rating}` }),
  case: (p) => ({ specs: p.formFactors.join(" · ") }),
};

/** Catalog part -> the card shape the UI renders. */
export function toOption<C extends Category>(category: C, part: PartMap[C]): PartOption {
  return {
    id: part.id,
    name: part.name,
    price: part.price,
    ...DESCRIBE[category](part),
  };
}

const CATALOG: { [C in Category]: PartMap[C][] } = {
  cpu: CPUS,
  mobo: MOBOS,
  ram: RAMS,
  storage: STORAGES,
  gpu: GPUS,
  psu: PSUS,
  case: CASES,
};

/** Every category cards, built once from the catalog. */
export const OPTIONS: Record<Category, PartOption[]> = {
  cpu: CPUS.map((p) => toOption("cpu", p)),
  mobo: MOBOS.map((p) => toOption("mobo", p)),
  ram: RAMS.map((p) => toOption("ram", p)),
  storage: STORAGES.map((p) => toOption("storage", p)),
  gpu: GPUS.map((p) => toOption("gpu", p)),
  psu: PSUS.map((p) => toOption("psu", p)),
  case: CASES.map((p) => toOption("case", p)),
};

/** Look the real part up again from a clicked card's id. */
export function findPart(category: Category, id: string): Part | undefined {
  return (CATALOG[category] as readonly Part[]).find((p) => p.id === id);
}

export function buildToSelection(build: Build): Partial<Record<Category, PartOption>> {
  const selection: Partial<Record<Category, PartOption>> = {};
  for (const category of Object.keys(CATALOG) as Category[]) {
    const part = build[category];
    if (part) selection[category] = toOption(category, part);
  }
  return selection;
}