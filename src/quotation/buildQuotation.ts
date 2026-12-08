import type { Build, Category } from "@/types/types";
import { requiredPsuWatts, totalPrice, totalWatts } from "@/types/rules";
import { CATEGORY_TITLES, describePart } from "@/componentDescriber";
import { validateBuild } from "@/machines/dfa";

// Turns a valid build into a plain quotation object.

export interface QuotationLine {
  category: Category;
  label: string;
  name: string;
  /** one-line spec summary */
  specs: string;
  /** PHP; 0 for a case the customer already owns */
  price: number;
  owned?: boolean;
}

export interface Quotation {
  /** e.g. PC-261208-7K3F: date plus a short code from the chosen parts */
  reference: string;
  issuedAt: Date;
  lines: QuotationLine[];
  total: number;
  totalWatts: number;
  recommendedPsuWatts: number;
}

/** Order the lines appear in. */
const LINE_ORDER: readonly Category[] = [
  "cpu",
  "mobo",
  "ram",
  "storage",
  "gpu",
  "psu",
  "case",
];

const pad2 = (n: number) => String(n).padStart(2, "0");

/** FNV-1a: a tiny, stable string hash. */
function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Same build on the same day always gets the same reference number. */
function referenceNumber(build: Build, now: Date): string {
  const date = `${String(now.getFullYear()).slice(2)}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
  const ids =
    LINE_ORDER.map((c) => build[c]?.id ?? "-").join("|") +
    (build.ownsCase ? "|own" : "");
  const code = fnv1a(ids).toString(36).toUpperCase().padStart(4, "0").slice(-4);
  return `PC-${date}-${code}`;
}

/**
 * Returns the quotation for a build, or null when the DFA does not accept the build.
 * A quotation therefore only ever exists for a complete, compatible build.
 */
export function buildQuotation(
  build: Build,
  now: Date = new Date(),
): Quotation | null {
  if (!validateBuild(build).valid) return null;

  const lines: QuotationLine[] = [];
  for (const category of LINE_ORDER) {
    if (category === "case" && build.ownsCase) {
      lines.push({
        category,
        label: CATEGORY_TITLES.case,
        name: "A case you already own",
        specs: "Not included in the total",
        price: 0,
        owned: true,
      });
      continue;
    }

    const part = build[category];
    if (part === null) continue; // in a valid build only the optional GPU can be absent

    lines.push({
      category,
      label: CATEGORY_TITLES[category],
      name: part.name,
      specs: describePart(category, part).specs,
      price: part.price,
    });
  }

  return {
    reference: referenceNumber(build, now),
    issuedAt: now,
    lines,
    total: totalPrice(build),
    totalWatts: totalWatts(build),
    recommendedPsuWatts: requiredPsuWatts(build),
  };
}
