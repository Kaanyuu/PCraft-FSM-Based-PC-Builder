import type { Category, PartMap } from "@/types/types";
import { CPUS, MOBOS, RAMS, STORAGES, GPUS, PSUS, CASES } from "@/types/dataset.ts";

export type Catalog = { [C in Category]: PartMap[C][] };

export const CATALOG: Catalog = {
  cpu: CPUS,
  mobo: MOBOS,
  ram: RAMS,
  storage: STORAGES,
  gpu: GPUS,
  psu: PSUS,
  case: CASES,
};
