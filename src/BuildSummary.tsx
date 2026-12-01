import type { Category } from "@/types/types.ts";
import { formatPrice } from "@/formatPrice.ts";
import { cn } from "@/lib/utils";
import { CATEGORY_META } from "@/constants/categoryMeta";
import type { PartOption } from "@/partOption";

interface BuildSummaryProps {
  selection: Partial<Record<Category, PartOption>>;
  active: Category;
  onSelectCategory: (category: Category) => void;
}

export function BuildSummary({
  selection,
  active,
  onSelectCategory,
}: BuildSummaryProps) {
  const selectedCount = CATEGORY_META.filter((c) => selection[c.id]).length;

  // Right panel: one row per category showing the chosen part, or "Choose a component".
  // Clicking a row jumps to that category. No picture and no total for now.

  return (
    <section
      aria-labelledby="build-summary-title"
      className="border-t border-border bg-muted/40 p-5 sm:p-8 lg:border-t-0 lg:border-l"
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
    </section>
  );
}
