import { useState } from "react";

import { Header } from "@/Header.tsx";
import { CategoryNav } from "@/CategoryNav.tsx";
import { ComponentPanel } from "@/ComponentPanel.tsx";
import { BuildSummary } from "@/BuildSummary.tsx";
import { filledCategories, selectedCount } from "@/types/rules.ts";
import { OPTIONS, findPart, buildToSelection } from "@/catalogOptions.ts";
import type { PartOption } from "@/partOption.ts";
import { EMPTY_BUILD, type Build, type Category } from "@/types/types.ts";

function App() {
  const [active, setActive] = useState<Category>("cpu");
  const [build, setBuild] = useState<Build>(EMPTY_BUILD);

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
        //Placeholders only
        active={active}
        filled={filledCategories(build)}
        onSelect={setActive}
      />

      <main className="mx-auto max-w-378 px-4 py-6 sm:px-8 lg:px-11">
        <div className="grid overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-2">
          <ComponentPanel
            category={active}
            options={OPTIONS[active]}
            selectedId={build[active]?.id ?? null}
            onToggle={toggle}
          />
          <BuildSummary
            selection={buildToSelection(build)}
            active={active}
            onSelectCategory={setActive}
          />
        </div>
      </main>
    </>
  );
}

export default App;
