import type { Category } from "@/types/types";
import { cn } from "@/lib/utils";
import { CATEGORY_META } from "@/constants/categoryMeta";

interface CategoryNavProps {
  active: Category;
  /** true for every category that already has a part (case: or "I own a case"). */
  filled: Record<Category, boolean>;
  onSelect: (category: Category) => void;
  ownsCase: boolean;
  onToggleOwnsCase: () => void;
}

export function CategoryNav({
  active,
  filled,
  onSelect,
  ownsCase,
  onToggleOwnsCase,
}: CategoryNavProps) {
  return (
    <nav
      aria-label="Build categories"
      className="border-b border-border bg-card"
    >
      <div className="mx-auto max-w-378 overflow-x-auto px-4 sm:px-8 lg:px-11">
        <ol className="mx-auto flex min-w-120 max-w-275 py-3">
          {CATEGORY_META.map(({ id, label, Icon }, index) => {
            const isActive = id === active;
            const isFilled = filled[id];
            const isOwned = id === "case" && ownsCase;

            return (
              <li
                key={id}
                className={cn(
                  "flex flex-1 flex-col items-center pt-5",
                  id === "case" ? "pb-16" : "pb-8",
                )}
              >
                {/* Row height = circle height, so the connector lines sit at its centre */}
                <div className="relative flex w-full items-center justify-center">
                  {index > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 right-1/2 left-0 h-px -translate-y-1/2 bg-border"
                    />
                  )}
                  {index < CATEGORY_META.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 right-0 left-1/2 h-px -translate-y-1/2 bg-border"
                    />
                  )}

                  <div className="relative size-11 sm:size-14">
                    {/* Step number, top-left of the circle */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute -top-5 left-0 text-[10px] font-medium tracking-widest tabular-nums",
                        isActive ? "text-primary" : "text-muted-foreground",
                      )}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <button
                      type="button"
                      onClick={() => onSelect(id)}
                      disabled={isOwned}
                      aria-current={isActive ? "step" : undefined}
                      aria-label={
                        isOwned
                          ? `${label}, you already own one`
                          : isFilled
                            ? `${label}, part selected`
                            : label
                      }
                      className={cn(
                        "relative flex size-full items-center justify-center rounded-full border outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring motion-reduce:transition-none",
                        isActive
                          ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                          : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-border disabled:hover:text-muted-foreground",
                      )}
                    >
                      <Icon
                        className="size-5 sm:size-5.5"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />

                      {/* Part-selected dot */}
                      {isFilled && (
                        <span
                          aria-hidden="true"
                          className="absolute top-0.75 right-0.75 size-2.5 rounded-full bg-primary ring-2 ring-card"
                        />
                      )}

                      {/* Label sits under the circle but is part of the button, so it is clickable */}
                      <span
                        className={cn(
                          "absolute top-full left-1/2 mt-2.5 -translate-x-1/2 text-[11px] font-semibold tracking-[0.12em] whitespace-nowrap uppercase",
                          isActive
                            ? "text-primary"
                            : isFilled
                              ? "text-foreground"
                              : "text-muted-foreground",
                        )}
                      >
                        {label}
                      </span>
                    </button>

                    {/* "I own a case" under the Case label; it disables the button */}
                    {id === "case" && (
                      <label className="absolute top-full right-0 mt-9 flex cursor-pointer items-center gap-1.5 text-[11px] font-medium whitespace-nowrap text-muted-foreground select-none hover:text-foreground sm:right-auto sm:left-1/2 sm:-translate-x-1/2">
                        <input
                          type="checkbox"
                          checked={ownsCase}
                          onChange={onToggleOwnsCase}
                          className="size-3.5 cursor-pointer accent-primary"
                        />
                        I own a case
                      </label>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
