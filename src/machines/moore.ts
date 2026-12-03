// src/machines/moore.ts
// Moore machine for catalog search + compatibility filtering. No React imports.
//
// Formal definition (one machine per category):
//   Q  = nodes of a prefix trie built from the catalog, plus a dead state (no part matches)
//   Σ  = characters typed in the search box, BACKSPACE, CLEAR
//        (plus SET_QUERY, a shorthand for reading a whole string from q0, and
//         SET_CATEGORY / SET_BUILD, which reset the machine or update its context)
//   δ  = follow the trie edge for the typed character; if there is none, go to the dead state
//   q0 = the trie root (empty query: every part matches)
//   λ  = the parts matching the state's prefix that are compatible with the state's build context
//
// Output depends only on the current state, never on the input that led there,
// which is what makes this a Moore machine (a Mealy machine would output on transitions).
// The build snapshot is part of the state. The catalog is finite, so the set of
// reachable states is finite too.

import type { Build, Category, Part, PartMap } from "@/types/types.ts";
import type { Catalog } from "@/types/catalog.types.ts";
import { isCompatibleWithBuild } from "@/types/rules.ts";

/* ---------- Trie ---------- */

interface TrieNode {
  readonly children: Map<string, TrieNode>;
  /** ids of every part whose search text contains this prefix at a word start */
  readonly ids: Set<string>;
}

const newNode = (): TrieNode => ({ children: new Map(), ids: new Set() });

const isAlnum = (c: string) => /[a-z0-9]/.test(c);

/** lowercase, collapse runs of spaces, drop leading spaces */
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trimStart();

/** Indices where a word starts: "i3-12100f" has starts at "i3" and at "12100f". */
function wordStarts(text: string): number[] {
  const starts: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (isAlnum(text[i]) && (i === 0 || !isAlnum(text[i - 1]))) starts.push(i);
  }
  return starts;
}

/** Insert every word-start suffix of the text, so a query can begin at any word. */
function addPart(root: TrieNode, id: string, rawText: string): void {
  const text = normalize(rawText);
  root.ids.add(id);
  for (const start of wordStarts(text)) {
    let node = root;
    for (const ch of text.slice(start)) {
      let next = node.children.get(ch);
      if (!next) {
        next = newNode();
        node.children.set(ch, next);
      }
      next.ids.add(id);
      node = next;
    }
  }
}

/* ---------- What each part can be searched by ---------- */

const SEARCH_TEXT: { [C in Category]: (part: PartMap[C]) => string } = {
  // "intel i3 intel core i3-12100f": lets Intel -> i -> 3 work as a typed path
  cpu: (p) => `${p.brand} ${p.family} ${p.name}`,
  mobo: (p) => `${p.name} ${p.chipset} ${p.socket} ${p.ramType} ${p.formFactor}`,
  ram: (p) => `${p.name} ${p.type} ${p.capacityGB}gb`,
  storage: (p) => `${p.name} ${p.kind} ${p.capacityGB}gb`,
  gpu: (p) => `${p.brand} ${p.name} ${p.vramGB}gb`,
  psu: (p) => `${p.name} ${p.watts}w ${p.rating}`,
  case: (p) => `${p.name} ${p.formFactors.join(" ")}`,
};

function searchText<C extends Category>(category: C, part: PartMap[C]): string {
  return SEARCH_TEXT[category](part);
}

/* ---------- Machine ---------- */

export interface MooreState {
  readonly category: Category;
  /** what the user has typed, as typed (shown in the search box) */
  readonly query: string;
  /** current trie node, or null for the dead state */
  readonly node: TrieNode | null;
  /** the selections the compatibility rules read */
  readonly build: Build;
}

export type MooreInput =
  | { type: "CHAR"; char: string }
  | { type: "BACKSPACE" }
  | { type: "CLEAR" }
  | { type: "SET_QUERY"; value: string }
  | { type: "SET_CATEGORY"; category: Category }
  | { type: "SET_BUILD"; build: Build };

export function createMooreMachine(catalog: Catalog) {
  const categories = Object.keys(catalog) as Category[];

  const tries = {} as Record<Category, TrieNode>;
  for (const category of categories) {
    const root = newNode();
    for (const part of catalog[category] as readonly Part[]) {
      addPart(root, part.id, searchText(category, part));
    }
    tries[category] = root;
  }

  /** delta*: read a whole query from the root of the category's trie. */
  function walk(category: Category, query: string): TrieNode | null {
    let node: TrieNode | null = tries[category];
    for (const ch of normalize(query)) {
      node = node.children.get(ch) ?? null;
      if (node === null) return null;
    }
    return node;
  }

  function initialState(category: Category, build: Build): MooreState {
    return { category, query: "", node: tries[category], build };
  }

  function withQuery(state: MooreState, query: string): MooreState {
    return { ...state, query, node: walk(state.category, query) };
  }

  /** State reached after reading `query` from q0 in the given context. */
  function stateFor(category: Category, query: string, build: Build): MooreState {
    return withQuery(initialState(category, build), query);
  }

  function step(state: MooreState, input: MooreInput): MooreState {
    switch (input.type) {
      case "CHAR":
        return withQuery(state, state.query + input.char);
      case "BACKSPACE":
        return withQuery(state, state.query.slice(0, -1));
      case "CLEAR":
        return withQuery(state, "");
      case "SET_QUERY":
        return withQuery(state, input.value);
      case "SET_CATEGORY":
        return initialState(input.category, state.build);
      case "SET_BUILD":
        return { ...state, build: input.build };
      default: {
        const _exhaustive: never = input; // compile error if an input is not handled
        return _exhaustive;
      }
    }
  }

  /**
   * Output function: the parts to display in this state.
   * The part already chosen in this category always stays visible so it can be
   * deselected, even if later picks made it incompatible (e.g. a PSU that became too weak).
   */
  function output(state: MooreState): Part[] {
    const { node, category, build } = state;
    if (node === null) return [];
    const chosenId = build[category]?.id;
    return (catalog[category] as readonly Part[]).filter(
      (part) =>
        node.ids.has(part.id) &&
        (part.id === chosenId || isCompatibleWithBuild(category, part, build)),
    );
  }

  return { initialState, stateFor, step, output };
}

export type MooreMachine = ReturnType<typeof createMooreMachine>;