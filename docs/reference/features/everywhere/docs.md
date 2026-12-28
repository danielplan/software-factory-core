# The Docs page

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md)

**Type:** Reference · Answers: what does the Docs page show, how is a project's docs sorted, and how are design examples drawn?

## What it does

**Docs**, under System in the sidebar, shows the open project's `docs/` as a
page: the same Markdown the kobolds read, for people. It only reads.

- **Six parts, each a folder of `docs/`**, a part with no pages not shown:
  Design (`design`), Features (`features`), How it's built (`built`, and
  whatever no other part takes), Guides (`guides`), Decisions (`decisions`),
  Lessons (`lessons`). The design pages `factory.json` names (`design`) are
  under Design wherever they are.
- **Each part opens on an overview** arranged from what the files say: Design
  as colours, text, sizes, movement and a tile per component and pattern;
  Features as the five stages; Decisions as a list, newest first.
- **A page** has its path (also its file's name), Copy page, View Markdown,
  previous and next, and its headings at the side on a wide window. A tree of
  the part's folder, ordered by each folder's `index.md`, stands beside it; on
  a phone it opens with **Files**.
- **Search** (also Ctrl K or ⌘K) finds a page by its title and by what it
  answers.
- **Design examples are drawn** in Kobble's own project, from the real parts.
  On a design page, "What should look or work differently?" starts an
  exploration that knows which page it came from.

A changed file shows without a restart. The page's own words are in English,
Italian and German; the docs stay in the language they are written in.

## How an example is written

A block in a design page, with its words after the colon:

```tsx
<Button>Save</Button>
```

Its language line is `tsx good: words`; `example`, `good` (Good), `not` (Not)
and `live` are the four kinds. `live` names a small moving piece kept in code
(`app/docs-live.tsx`); what it explains is written in the text too. An example
may use only the parts `app/docs-scope.tsx` gives it.

The examples are built into Kobble with it (`docs-examples.ts`, a Vite
plugin) and found by their code. A block newer than the running Kobble, and
any block of another project's docs, shows as its code. No code from a
project's docs is ever run, and its Markdown may hold no HTML.

A new component needs a page with an example, a good and a bad one:
`docs-examples.test.ts` fails otherwise, as it does for an example that no
longer type-checks or draws.

## Where it lives

- `packages/core/src/setup/docs-parts.ts`: which folder is which part.
- `packages/server/src/docs/`: the list and a page; only Markdown inside
  `docs/`, also through links.
- `packages/dashboard/src/features/docs/`, `lib/docs*.ts`, `app/docs-*.tsx`
  and `docs-examples.ts`.
