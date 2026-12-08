import type { Category, PartMap } from "@/types/types";

export interface PartDescription {
  specs: string;
  tag?: string;
}

const formatCapacity = (gb: number) =>
  gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`;

const DESCRIBE: { [C in Category]: (part: PartMap[C]) => PartDescription } = {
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

export function describePart<C extends Category>(
  category: C,
  part: PartMap[C],
): PartDescription {
  return DESCRIBE[category](part);
}

/** Full names used in the quotation. */
export const CATEGORY_TITLES: Record<Category, string> = {
  cpu: "Processor",
  mobo: "Motherboard",
  ram: "Memory",
  storage: "Storage",
  gpu: "Graphics card",
  psu: "Power supply",
  case: "Case",
};
