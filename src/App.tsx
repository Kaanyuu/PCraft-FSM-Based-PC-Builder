import { Header } from "@/Header.tsx";
import { CategoryNav } from "@/CategoryNav";
import { ComponentPanel } from "@/ComponentPanel";
import { BuildSummary } from "@/BuildSummary";
import { findPart, buildToSelection, toOption } from "@/catalogOptions";
import type { PartOption } from "@/partOption";
import { EMPTY_BUILD, type Build, type Category } from "@/types/types";
import { CATALOG } from "@/types/catalog.types";
import { filledCategories, selectedCount } from "@/types/rules";
import { createMooreMachine } from "@/machines/moore";

import { useMemo, useState } from "react";

// One machine instance for the whole app (the trie is built once from the catalog).
const moore = createMooreMachine(CATALOG);

function App() {
  const [active, setActive] = useState<Category>("cpu");
  const [query, setQuery] = useState("");
  const [build, setBuild] = useState<Build>(EMPTY_BUILD);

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
  // (The `as Build` casts go away once the reducer/machines take over.)
  const toggle = (option: PartOption) =>
    setBuild((prev) => {
      if (prev[active]?.id === option.id) {
        return { ...prev, [active]: null } as Build;
      }
      const part = findPart(active, option.id);
      return part ? ({ ...prev, [active]: part } as Build) : prev;
    });

  return (
    <>
      <Header
        selectedCount={selectedCount(build)}
        onClearBuild={() => setBuild(EMPTY_BUILD)}
      />

      <CategoryNav
        active={active}
        filled={filledCategories(build)}
        onSelect={selectCategory}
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
          />
        </div>
      </main>
    </>
  );
}

export default App;
