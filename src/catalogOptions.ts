import { CATALOG } from "@/types/catalog.types";
import { describePart } from "@/componentDescriber";
import type { Build, Category, Part, PartMap } from "@/types/types";
import type { PartOption } from "@/partOption";

/** Catalog part -> the card shape the UI renders. */
export function toOption<C extends Category>(category: C, part: PartMap[C]): PartOption {
  return {
    id: part.id,
    name: part.name,
    price: part.price,
    ...describePart(category, part),
  };
}

/** Look the real part up again from a clicked card's id. */
export function findPart(category: Category, id: string): Part | undefined {
  return (CATALOG[category] as readonly Part[]).find((p) => p.id === id);
}

/** Build (real parts) -> the per-category cards the summary panel shows. */
export function buildToSelection(build: Build): Partial<Record<Category, PartOption>> {
  const selection: Partial<Record<Category, PartOption>> = {};
  for (const category of Object.keys(CATALOG) as Category[]) {
    const part = build[category];
    if (part) selection[category] = toOption(category, part);
  }
  return selection;
}