// The shape the UI cards render. Later, a small mapper turns each catalog part
// (Cpu, Mobo, ...) into one of these, so the cards never depend on the catalog types.

export interface PartOption {
  id: string;
  name: string;
  specs: string; // one-line summary, e.g. "6 cores · 65 W"
  price: number; // PHP
  tag?: string; // optional badge, e.g. "Top pick"
}
