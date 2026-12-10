// src/lib/format.ts
const php = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const plainNumber = new Intl.NumberFormat("en-PH", {
  maximumFractionDigits: 0,
});

/** 9500 -> "₱9,500" (for the screen and copied text) */
export function formatPrice(amount: number): string {
  return php.format(amount);
}

/**
 * 9500 -> "PHP 9,500"
 * PDF's built-in fonts have no peso sign, so the PDF writes the currency code instead.
 */
export function formatPricePlain(amount: number): string {
  return `PHP ${plainNumber.format(amount)}`;
}
