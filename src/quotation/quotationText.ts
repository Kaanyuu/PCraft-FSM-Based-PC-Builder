import { formatPrice } from "@/formatPrice";
import type { Quotation } from "@/quotation/buildQuotation";

export function formatQuotationDate(date: Date): string {
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "long" }).format(date);
}

export function quotationToText(quotation: Quotation): string {
  const partLines = quotation.lines.map((line) =>
    line.owned
      ? `${line.label}: ${line.name} (not included in the total)`
      : `${line.label}: ${line.name} (${line.specs}) - ${formatPrice(line.price)}`,
  );

  return [
    "PCraft Quotation",
    `Ref: ${quotation.reference} · ${formatQuotationDate(quotation.issuedAt)}`,
    "",
    ...partLines,
    "",
    `TOTAL: ${formatPrice(quotation.total)}`,
    `Estimated power: ${quotation.totalWatts} W · Recommended PSU: ${quotation.recommendedPsuWatts} W or more`,
    "",
    "Prices are estimates for reference only. This is a quotation, not a purchase.",
  ].join("\n");
}
