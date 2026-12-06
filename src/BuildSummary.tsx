import { ArrowRight } from "lucide-react";
import type { Category } from "@/types/types";
import type { MealyOutput } from "@/machines/mealy";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/formatPrice";
import { cn } from "@/lib/utils";
import { CATEGORY_META } from "@/constants/categoryMeta";
import type { PartOption } from "./partOption";

interface BuildSummaryProps {
  selection: Partial<Record<Category, PartOption>>;
  active: Category;
  onSelectCategory: (category: Category) => void;
  /** Output of the Mealy machine after the latest change. */
  power: MealyOutput;
  /** Pass this once a valid build exists; until then the button stays disabled. */
  onQuotation?: () => void;
}

function psuMessage(power: MealyOutput): string {
  if (power.totalWatts === 0) return "Add parts to estimate power";
  const need = `${power.requiredPsuWatts} W`;
  switch (power.psuStatus) {
    case "none":
      return `Recommended PSU: ${need} or more`;
    case "ok":
      return `PSU OK · ${need} needed`;
    case "low":
      return `PSU too low · needs ${need}`;
  }
}

export function BuildSummary({
  selection,
  active,
  onSelectCategory,
  power,
  onQuotation,
}: BuildSummaryProps) {
  const selectedCount = CATEGORY_META.filter((c) => selection[c.id]).length;
  const delta = power.wattsDelta;

  return (
    <section
      aria-labelledby="build-summary-title"
      className="flex flex-col border-t border-border bg-muted/40 p-5 sm:p-8 lg:border-t-0 lg:border-l"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-primary uppercase">
            Selected hardware
          </p>
          <h2
            id="build-summary-title"
            className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground"
          >
            Your build
          </h2>
        </div>
        <span className="pt-1 text-[10px] tracking-widest text-muted-foreground uppercase tabular-nums">
          {selectedCount} of {CATEGORY_META.length}
        </span>
      </div>

      <ul className="mt-6 grid gap-x-10 sm:grid-cols-2">
        {CATEGORY_META.map(({ id, label, Icon }) => {
          const part = selection[id];
          const isActive = id === active;

          return (
            <li key={id} className="border-b border-border">
              <button
                type="button"
                onClick={() => onSelectCategory(id)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 py-3 text-left outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring motion-reduce:transition-none",
                  isActive ? "bg-accent" : "hover:bg-accent/60",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-lg border",
                    part
                      ? "border-primary/30 bg-card text-primary"
                      : "border-border bg-card text-muted-foreground",
                  )}
                >
                  <Icon className="size-4.5" strokeWidth={1.5} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] tracking-widest text-muted-foreground uppercase">
                    {label}
                  </span>
                  <span
                    className={cn(
                      "block truncate text-sm",
                      part
                        ? "font-medium text-foreground"
                        : "font-semibold text-primary",
                    )}
                  >
                    {part ? part.name : "Choose a component"}
                  </span>
                </span>

                {part ? (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatPrice(part.price)}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold tracking-widest text-primary">
                    ADD
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Footer: live power draw, then the quotation button at the far right */}
      <div className="mt-auto flex flex-wrap items-center justify-end gap-x-8 gap-y-4 pt-8">
        <div className="text-right" role="status" aria-live="polite">
          <p className="text-[10px] font-bold tracking-[0.18em] text-primary uppercase">
            Estimated power
          </p>
          <p className="mt-1 flex items-baseline justify-end gap-1.5">
            <span className="font-display text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
              {power.totalWatts}
            </span>
            <span className="text-sm font-semibold text-muted-foreground">
              W
            </span>
            {delta !== 0 && (
              <span
                className={cn(
                  "ml-1 text-xs font-semibold tabular-nums",
                  delta > 0 ? "text-primary" : "text-muted-foreground",
                )}
              >
                {delta > 0 ? "+" : "−"}
                {Math.abs(delta)} W
              </span>
            )}
          </p>
          <p
            className={cn(
              "mt-1 text-[11px]",
              power.psuStatus === "low"
                ? "font-semibold text-destructive"
                : "text-muted-foreground",
            )}
          >
            {psuMessage(power)}
          </p>
        </div>

        <Button
          size="lg"
          disabled={!onQuotation}
          onClick={onQuotation}
          className="gap-2 px-5"
        >
          Get quotation
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}
