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
import {
  filledCategories,
  needsGPU,
  selectedCount,
  totalPrice,
} from "@/types/rules";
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
  const [stepError, setStepError] = useState<string | null>(null);

  // Mealy machine: its state holds the build, and every transition also produces
  // the live power output. This is the single source of truth for the build.
  const [mealy, setMealy] = useState(MEALY_START);
  const build = mealy.state.build;
  const send = (input: MealyInput) =>
    setMealy((prev) => mealyStep(prev.state, input));

  const [prevPrice, setPrevPrice] = useState(0);
  const currentTotalPrice = useMemo(() => totalPrice(build), [build]);
  const priceDelta = currentTotalPrice - prevPrice;

  const commitBuild = (input: MealyInput) => {
    setPrevPrice(totalPrice(build));
    send(input);
  };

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

  const stepOrder = useMemo(
    () =>
      CATEGORY_META.map((c) => c.id).filter(
        (id) => !(id === "case" && build.ownsCase),
      ),
    [build.ownsCase],
  );
  const activeIndex = stepOrder.indexOf(active);
  const canGoPrevious = activeIndex > 0;
  const canGoNext = activeIndex >= 0 && activeIndex < stepOrder.length - 1;

  const moveToStep = (category: Category) => {
    setActive(category);
    setQuery("");
    setStepError(null);
  };

  const handlePrevious = () => {
    if (!canGoPrevious) return;
    if (active === "mobo" && build.mobo !== null) {
      commitBuild({ type: "REMOVE", category: "mobo" });
    }
    moveToStep(stepOrder[activeIndex - 1]);
  };

  const handleNext = () => {
    if (!canGoNext) return;

    const currentMeta = CATEGORY_META.find((c) => c.id === active)!;
    const isGpuOptional =
      active === "gpu" && build.cpu !== null && !needsGPU(build.cpu);

    if (!filled[active] && !isGpuOptional) {
      setStepError(`Please select a ${currentMeta.label} first.`);
      return;
    }

    moveToStep(stepOrder[activeIndex + 1]);
  };

  const handleClearBuild = () => {
    commitBuild({ type: "CLEAR" });
    moveToStep("cpu");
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
      commitBuild({ type: "REMOVE", category: active });
      return;
    }
    const part = findPart(active, option.id);
    if (part) {
      commitBuild({ type: "SELECT", category: active, part });
      setStepError(null);
    }
  };

  // "I own a case" disables the Case step, so if its panel is open when the box gets
  // checked, move to the first category that still needs a part.
  const toggleOwnsCase = () => {
    setPrevPrice(totalPrice(build));
    if (!build.ownsCase && active === "case") {
      const next = CATEGORY_META.find((c) => c.id !== "case" && !filled[c.id]);
      moveToStep(next?.id ?? "cpu");
    } else {
      setStepError(null);
    }
    send({ type: "TOGGLE_CASE" });
  };

  return (
    <>
      <Header
        selectedCount={selectedCount(build)}
        onClearBuild={handleClearBuild}
      />

      <CategoryNav
        active={active}
        filled={filled}
        ownsCase={build.ownsCase}
        onToggleOwnsCase={toggleOwnsCase}
      />

      <main className="mx-auto max-w-378 px-4 py-6 sm:px-8 lg:px-11">
        <div className="grid overflow-hidden rounded-2xl border border-border bg-card lg:h-[calc(100vh-14rem)] lg:min-h-135 lg:grid-cols-2">
          <ComponentPanel
            category={active}
            options={options}
            selectedId={build[active]?.id ?? null}
            onToggle={toggle}
            onPrevious={handlePrevious}
            onNext={handleNext}
            canGoPrevious={canGoPrevious}
            canGoNext={canGoNext}
            stepError={stepError}
            searchValue={query}
            onSearchChange={setQuery}
          />
          <BuildSummary
            selection={buildToSelection(build)}
            active={active}
            power={mealy.output}
            totalPrice={currentTotalPrice}
            priceDelta={priceDelta}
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
