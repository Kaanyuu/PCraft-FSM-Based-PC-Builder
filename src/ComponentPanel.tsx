import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/types/types.ts";
import { formatPrice } from "@/formatPrice.ts";
import { cn } from "@/lib/utils";
import { CATEGORY_META } from "@/constants/categoryMeta.ts";
import type { PartOption } from "@/partOption.ts";
import { Button } from "@/components/ui/button";

interface ComponentPanelProps {
  category: Category;
  options: PartOption[];
  selectedId: string | null;
  /** Called when a card is clicked (the parent decides select vs. deselect). */
  onToggle: (option: PartOption) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  canGoPrevious?: boolean;
  canGoNext?: boolean;
  stepError?: string | null;
  ownsCase?: boolean;
  onToggleOwnsCase?: () => void;
  /** Optional: pass these once the search is wired up. */
  searchValue?: string;
  onSearchChange?: (value: string) => void;
}

interface PartCardProps {
  option: PartOption;
  Icon: LucideIcon;
  selected: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

function PartCard({
  option,
  Icon,
  selected,
  disabled = false,
  onToggle,
}: PartCardProps) {
  return (
    <li className="flex">
      <button
        type="button"
        aria-pressed={selected}
        disabled={disabled}
        onClick={onToggle}
        className={cn(
          "group flex aspect-square w-full flex-col justify-between rounded-xl border p-3 text-left outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring motion-reduce:transition-none sm:p-4",
          selected
            ? "border-primary bg-accent"
            : "border-border bg-card hover:border-primary/40 hover:bg-accent/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:bg-card",
        )}
      >
        {/* Top row: icon on the left, selected indicator on the right */}
        <span className="flex w-full items-start justify-between">
          <span
            aria-hidden="true"
            className={cn(
              "grid size-11 place-items-center rounded-lg border sm:size-12",
              selected
                ? "border-primary/30 bg-card text-primary"
                : "border-border bg-muted text-muted-foreground",
            )}
          >
            <Icon className="size-5 sm:size-6" strokeWidth={1.5} />
          </span>

          <span
            aria-hidden="true"
            className={cn(
              "grid size-6 place-items-center rounded-full border transition-colors motion-reduce:transition-none",
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground group-hover:border-primary/50 group-hover:text-primary",
            )}
          >
            {selected ? (
              <Check className="size-3.5" />
            ) : (
              <Plus className="size-3.5" />
            )}
          </span>
        </span>

        {/* Bottom: tag, name, specs, price */}
        <span className="mt-3 block min-w-0">
          {option.tag && (
            <span className="block text-[10px] font-bold tracking-[0.14em] text-primary uppercase">
              {option.tag}
            </span>
          )}
          <span className="line-clamp-2 block text-sm leading-snug font-semibold text-foreground">
            {option.name}
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground sm:text-xs">
            {option.specs}
          </span>
          <span className="mt-2 block text-sm font-semibold text-foreground tabular-nums">
            {formatPrice(option.price)}
          </span>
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
  onPrevious,
  onNext,
  canGoPrevious = false,
  canGoNext = false,
  stepError,
  ownsCase = false,
  onToggleOwnsCase,
  searchValue,
  onSearchChange,
}: ComponentPanelProps) {
  const meta = CATEGORY_META.find((c) => c.id === category)!;
  const isCaseStep = category === "case";

  return (
    <section
      aria-labelledby="component-panel-title"
      className="flex flex-col p-5 sm:p-8 lg:min-h-0"
    >
      <div className="shrink-0">
        <p className="text-[10px] font-bold tracking-[0.18em] text-primary uppercase">
          Select component
        </p>

        <div className="mt-3 flex items-center justify-between gap-3">
          <h2
            id="component-panel-title"
            className="font-display text-2xl font-extrabold tracking-tight text-foreground"
          >
            {meta.title}
          </h2>

          <div className="ml-auto flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPrevious}
              disabled={!canGoPrevious}
              className="h-7 gap-1 px-2.5 text-[11px] font-semibold"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              Prev
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onNext}
              disabled={!canGoNext}
              className="h-7 gap-1 px-2.5 text-[11px] font-semibold"
            >
              Next
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>

          <span className="text-[10px] tracking-widest text-muted-foreground uppercase tabular-nums">
            {String(options.length).padStart(2, "0")} options
          </span>
        </div>

        {stepError && (
          <p
            role="alert"
            className="mt-2 text-right text-xs font-semibold text-destructive"
          >
            {stepError}
          </p>
        )}

        <label className="mt-6 flex h-12 items-center gap-3 rounded-xl border border-border bg-muted px-4 text-muted-foreground focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/40">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchValue}
            disabled={isCaseStep && ownsCase}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={`Search ${meta.title.toLowerCase()}...`}
            aria-label={`Search ${meta.title.toLowerCase()}`}
            className="w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
          />
        </label>

        {isCaseStep && onToggleOwnsCase && (
          <label
            className={cn(
              "mt-3 flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-sm transition-colors select-none",
              ownsCase
                ? "border-primary bg-accent text-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            <span className="flex items-center gap-2.5 font-medium">
              <input
                type="checkbox"
                checked={ownsCase}
                onChange={onToggleOwnsCase}
                className="size-4 cursor-pointer accent-primary"
              />
              I already own a case
            </span>
            <span className="text-[11px] font-semibold tracking-wider text-primary uppercase">
              {ownsCase ? "Included" : "Skip case"}
            </span>
          </label>
        )}
      </div>

      <div className="mt-5 min-h-0 flex-1 pr-1 lg:overflow-y-auto">
        {options.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {searchValue
              ? `No parts match “${searchValue}”.`
              : "No compatible parts for your current build. Try changing another part."}
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {options.map((option) => (
              <PartCard
                key={option.id}
                option={option}
                Icon={meta.Icon}
                selected={option.id === selectedId}
                disabled={isCaseStep && ownsCase}
                onToggle={() => onToggle(option)}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
