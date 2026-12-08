const php = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** 9500 -> "₱9,500" */
export function formatPrice(amount: number): string {
  return php.format(amount);
}
