const php = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

/** 9500 -> "₱9,500" */
export function formatPrice(amount: number): string {
  return php.format(amount);
}
