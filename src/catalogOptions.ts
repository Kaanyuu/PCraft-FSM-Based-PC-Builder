import { CATALOG } from "@/types/catalog.types.ts";
import type { Build, Category, Part, PartMap } from "@/types/types";
import type { PartOption } from "./partOption";

const formatCapacity = (gb: number) =>
  gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`;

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
  ram: (p) => ({
    specs: `${p.type}-${p.speedMHz} · ${formatCapacity(p.capacityGB)}`,
  }),
  storage: (p) => ({ specs: `${p.kind} · ${formatCapacity(p.capacityGB)}` }),
  gpu: (p) => ({ specs: `${p.vramGB} GB · ${p.tdp} W` }),
  psu: (p) => ({ specs: `${p.watts} W · ${p.rating}` }),
  case: (p) => ({ specs: p.formFactors.join(" · ") }),
};

/** Catalog part -> the card shape the UI renders. */
export function toOption<C extends Category>(
  category: C,
  part: PartMap[C],
): PartOption {
  return {
    id: part.id,
    name: part.name,
    price: part.price,
    ...DESCRIBE[category](part),
  };
}

/** Look the real part up again from a clicked card's id. */
export function findPart(category: Category, id: string): Part | undefined {
  return (CATALOG[category] as readonly Part[]).find((p) => p.id === id);
}

/** Build (real parts) -> the per-category cards the summary panel shows. */
export function buildToSelection(
  build: Build,
): Partial<Record<Category, PartOption>> {
  const selection: Partial<Record<Category, PartOption>> = {};
  for (const category of Object.keys(CATALOG) as Category[]) {
    const part = build[category];
    if (part) selection[category] = toOption(category, part);
  }
  return selection;
}
