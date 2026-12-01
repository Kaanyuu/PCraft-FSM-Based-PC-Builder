import { 
    Check, 
    Plus, 
    Search, 
    type LucideIcon 
} from "lucide-react";
import type { Category } from "@/types/types.ts";
import { formatPrice } from "@/formatPrice.ts";
import { cn } from "@/lib/utils";
import { CATEGORY_META } from "@/constants/categoryMeta.ts";
import type { PartOption } from "@/partOption.ts";

interface ComponentPanelProps {
  category: Category;
  options: PartOption[];
  selectedId: string | null;
  /** Called when a card is clicked (the parent decides select vs. deselect). */
  onToggle: (option: PartOption) => void;
  /** Optional: pass these once the search is wired up. */
  searchValue?: string;
  onSearchChange?: (value: string) => void;
}

interface PartCardProps {
  option: PartOption;
  Icon: LucideIcon;
  selected: boolean;
  onToggle: () => void;
}

function PartCard({ option, Icon, selected, onToggle }: PartCardProps) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onToggle}
        className={cn(
          "group flex w-full items-center gap-3 rounded-xl border p-3 text-left outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring motion-reduce:transition-none sm:gap-4 sm:p-3.5",
          selected
            ? "border-primary bg-accent"
            : "border-border bg-card hover:border-primary/40 hover:bg-accent/50",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-lg border sm:size-14",
            selected
              ? "border-primary/30 bg-card text-primary"
              : "border-border bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-6" strokeWidth={1.5} />
        </span>

        <span className="min-w-0 flex-1">
          {option.tag && (
            <span className="block text-[10px] font-bold tracking-[0.14em] text-primary uppercase">
              {option.tag}
            </span>
          )}
          <span className="block truncate text-sm font-semibold text-foreground">
            {option.name}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{option.specs}</span>
        </span>

        <span className="text-sm font-semibold text-foreground tabular-nums">
          {formatPrice(option.price)}
        </span>

        <span
          aria-hidden="true"
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-full border transition-colors motion-reduce:transition-none",
            selected
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border text-muted-foreground group-hover:border-primary/50 group-hover:text-primary",
          )}
        >
          {selected ? <Check className="size-4" /> : <Plus className="size-4" />}
        </span>
      </button>
    </li>
  );
}

export function ComponentPanel({
  category,
  options,
  selectedId,
  onToggle,
  searchValue,
  onSearchChange,
}: ComponentPanelProps) {
  const meta = CATEGORY_META.find((c) => c.id === category)!;

  return (
    <section aria-labelledby="component-panel-title" className="p-5 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-primary uppercase">
            Select component
          </p>
          <h2
            id="component-panel-title"
            className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground"
          >
            {meta.title}
          </h2>
        </div>
        <span className="pt-1 text-[10px] tracking-widest text-muted-foreground uppercase tabular-nums">
          {String(options.length).padStart(2, "0")} options
        </span>
      </div>

      <label className="mt-6 flex h-12 items-center gap-3 rounded-xl border border-border bg-muted px-4 text-muted-foreground focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/40">
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <input
          type="search"
          value={searchValue}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder={`Search ${meta.title.toLowerCase()}...`}
          aria-label={`Search ${meta.title.toLowerCase()}`}
          className="w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>

      {options.length === 0 ? (
        <p className="mt-8 text-center text-sm text-muted-foreground">No parts found.</p>
      ) : (
        <ul className="mt-5 flex flex-col gap-3">
          {options.map((option) => (
            <PartCard
              key={option.id}
              option={option}
              Icon={meta.Icon}
              selected={option.id === selectedId}
              onToggle={() => onToggle(option)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
// To DO: Wiring to the actual dataset and search functionality is pending. The current implementation is UI only, with options passed in as props and the search box not yet connected to any logic.