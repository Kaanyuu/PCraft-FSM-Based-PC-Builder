import { Header } from "@/Header.tsx";
import { CategoryNav } from "./CategoryNav";
import { ComponentPanel } from "./ComponentPanel";
import { BuildSummary } from "./BuildSummary";
import { MOCK_OPTIONS } from "@/mockOptions";
import type { PartOption } from "./partOption";
import { useState } from "react";
import { type Category } from "./types/types";

type Selection = Partial<Record<Category, PartOption>>;

function App() {
  const [active, setActive] = useState<Category>("cpu");
  const [selection, setSelection] = useState<Selection>({});

  // Clicking the selected card removes it; clicking another card replaces it.
  const toggle = (option: PartOption) =>
    setSelection((prev) => {
      if (prev[active]?.id === option.id) {
        const next = { ...prev };
        delete next[active];
        return next;
      }
      return { ...prev, [active]: option };
    });

  return (
    <>
      <Header
        //Placeholders only
        selectedCount={0}
        onClearBuild={() => {}}
      />

      <CategoryNav
        //Placeholders only
        active={active}
        filled={0 as unknown as Record<Category, boolean>}
        onSelect={setActive}
      />

      <main className="mx-auto max-w-378 px-4 py-6 sm:px-8 lg:px-11">
        <div className="grid overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-2">
          <ComponentPanel
            category={active}
            options={MOCK_OPTIONS[active]}
            selectedId={selection[active]?.id ?? null}
            onToggle={toggle}
          />
          <BuildSummary
            selection={selection}
            active={active}
            onSelectCategory={setActive}
          />
        </div>
      </main>
    </>
  );
}

export default App;
