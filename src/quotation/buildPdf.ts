import { formatPricePlain } from "@/formatPrice";
import type { Quotation } from "@/quotation/buildQuotation";
import { formatQuotationDate } from "@/quotation/quotationText";

export interface PdfModel {
  filename: string;
  reference: string;
  dateLabel: string;
  head: string[];
  /** one row per part: [part, item, details, price] */
  body: string[][];
  totalValue: string;
  powerLine: string;
  disclaimer: string;
}

/**
 * jsPDF's built-in fonts only cover Latin-1 text. Anything outside it (like the peso sign)
 * would come out as garbage, so unsupported characters become "?" instead.
 */
export function toPdfText(text: string): string {
  return text.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

export function buildPdfModel(quotation: Quotation): PdfModel {
  const safe = toPdfText;

  return {
    filename: `PCraft-Quotation-${quotation.reference}.pdf`,
    reference: safe(quotation.reference),
    dateLabel: safe(formatQuotationDate(quotation.issuedAt)),
    head: ["Part", "Item", "Details", "Price"],
    body: quotation.lines.map((line) => [
      safe(line.label),
      safe(line.name),
      safe(line.specs),
      line.owned ? "Owned" : safe(formatPricePlain(line.price)),
    ]),
    totalValue: safe(formatPricePlain(quotation.total)),
    powerLine: safe(
      `Estimated power ${quotation.totalWatts} W · Recommended PSU ${quotation.recommendedPsuWatts} W or more`,
    ),
    disclaimer:
      "Prices are estimates for reference only. This is a quotation, not a purchase.",
  };
}
