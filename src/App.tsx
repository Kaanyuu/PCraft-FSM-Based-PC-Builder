import { Header } from "@/Header.tsx";
import { CategoryNav } from "@/CategoryNav";
import { ComponentPanel } from "@/ComponentPanel";
import { BuildSummary } from "@/BuildSummary";
import { QuotationDialog } from "@/quotation/QuotationDialog";
import { CATEGORY_META } from "@/constants/categoryMeta";
import { findPart, buildToSelection, toOption } from "@/catalogOptions";
import type { PartOption } from "@/partOption";
import { useMemo, useState } from "react";
import type { Category } from "./types/types";
import { CATALOG } from "@/types/catalog.types";
import { filledCategories, selectedCount } from "@/types/rules";
import { createMooreMachine } from "@/machines/moore";
import { MEALY_START, mealyStep, type MealyInput } from "@/machines/mealy";
import { validateBuild } from "@/machines/dfa";
import { buildQuotation, type Quotation } from "@/quotation/buildQuotation";
import { downloadQuotationPdf } from "@/quotation/quotationPdf";

// One Moore machine for the whole app (its search trie is built once from the catalog).
const moore = createMooreMachine(CATALOG);

function App() {
  const [active, setActive] = useState<Category>("cpu");
  const [query, setQuery] = useState("");

  // Mealy machine: its state holds the build, and every transition also produces
  // the live power output. This is the single source of truth for the build.
  const [mealy, setMealy] = useState(MEALY_START);
  const build = mealy.state.build;
  const send = (input: MealyInput) =>
    setMealy((prev) => mealyStep(prev.state, input));

  // DFA: reads the build as a fixed input string and accepts only a complete,
  // compatible build. It gates the quotation button.
  const dfa = useMemo(() => validateBuild(build), [build]);

  const filled = filledCategories(build);

  // Quotation modal. The quotation is a snapshot taken when the button is clicked, so its
  // reference number and date stay fixed while the modal is open. `quotation` is kept after
  // closing so the modal can finish its exit animation.
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [quotationOpen, setQuotationOpen] = useState(false);

  const openQuotation = () => {
    const snapshot = buildQuotation(build); // null only for an invalid build, which the button prevents
    if (!snapshot) return;
    setQuotation(snapshot);
    setQuotationOpen(true);
  };

  // Switching category resets the search, like the Moore machine's SET_CATEGORY input.
  const selectCategory = (category: Category) => {
    setActive(category);
    setQuery("");
  };

  // Moore machine: the state is (category, query, build); its output is the list to show.
  const options = useMemo(
    () =>
      moore
        .output(moore.stateFor(active, query, build))
        .map((part) => toOption(active, part)),
    [active, query, build],
  );

  // Clicking the selected card removes it; clicking another card replaces it.
  const toggle = (option: PartOption) => {
    if (build[active]?.id === option.id) {
      send({ type: "REMOVE", category: active });
      return;
    }
    const part = findPart(active, option.id);
    if (part) send({ type: "SELECT", category: active, part });
  };

  // "I own a case" disables the Case step, so if its panel is open when the box gets
  // checked, move to the first category that still needs a part.
  const toggleOwnsCase = () => {
    if (!build.ownsCase && active === "case") {
      const next = CATEGORY_META.find((c) => c.id !== "case" && !filled[c.id]);
      selectCategory(next?.id ?? "cpu");
    }
    send({ type: "TOGGLE_CASE" });
  };

  return (
    <>
      <Header
        selectedCount={selectedCount(build)}
        onClearBuild={() => send({ type: "CLEAR" })}
      />

      <CategoryNav
        active={active}
        filled={filled}
        onSelect={selectCategory}
        ownsCase={build.ownsCase}
        onToggleOwnsCase={toggleOwnsCase}
      />

      <main className="mx-auto max-w-378 px-4 py-6 sm:px-8 lg:px-11">
        <div className="grid overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-2">
          <ComponentPanel
            category={active}
            options={options}
            selectedId={build[active]?.id ?? null}
            onToggle={toggle}
            searchValue={query}
            onSearchChange={setQuery}
          />
          <BuildSummary
            selection={buildToSelection(build)}
            active={active}
            onSelectCategory={selectCategory}
            power={mealy.output}
            ownsCase={build.ownsCase}
            valid={dfa.valid}
            issues={dfa.issues}
            onQuotation={dfa.valid ? openQuotation : undefined}
          />
        </div>
      </main>

      <QuotationDialog
        quotation={quotation}
        open={quotationOpen}
        onOpenChange={setQuotationOpen}
        onDownloadPdf={
          quotation ? () => downloadQuotationPdf(quotation) : undefined
        }
      />
    </>
  );
}

export default App;
