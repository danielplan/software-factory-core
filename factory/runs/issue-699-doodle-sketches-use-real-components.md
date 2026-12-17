# Card #699: Doodle's screen sketches use the product's real components, only the part that matters

Card: https://github.com/danielplan/software-factory-core/issues/699

## Plan (from the card)

1. A screen way is made of the product's real components, only the part the choice is about, with the product's styles, sample data and words.
2. Still seconds: no prototype build, no server start. Reuse a gallery the product has; else copy real markup and styles from its code, and say which way.
3. A sketch is a picture, as today; ways stacked, Pick this way, `data-choices`, `data-say`, nothing refused for length.
4. Doodle's guide: replace the wording that asks for hand-drawn screens (slim, no new section).
5. A part that does not exist yet is the only thing drawn by hand, in the product's style; nothing marked "fake".

## Decisions (builder's, from "Proposed")

- **How a part is rendered**: not an isolated render route. The drawing's frame runs no code and loads nothing (decision 0084), and a route per product copy needs a server start and a screenshot: minutes. Doodle is told the product's real parts each turn and builds the HTML/CSS from their real markup and styles. Decision 0101.
- **How Doodle names the parts**: a list of the product's components (folders `components`, `ui`, `parts`, `widgets`, `shared`; not tests, stories or screens), each with its first comment, up to 40, plus the gallery files (`*.stories.*`, `gallery`, `storybook`, `styleguide`, `showcase`) or the line to copy markup and styles. `explorations/component-words.ts`, joined to `doodleSeesProduct`.
- **Size limits**: unchanged (60,000 letters a drawing).
- **Hand-off note**: the guide asks Doodle to say in the plan's UI/UX whether the parts came from the gallery or the code.

## Reach

- `doodleSeesProduct` is read only by Doodle's turn (`talks.ts`); the Expert and the spec writer use `designWords`, unchanged.
- `product-picture.ts`'s file helpers moved to `code-files.ts` (`filesIn`, `firstComment`, `CODE`, `TESTS`); `codeMap` behaves as before (its tests pass).
- Draw tool description and the opening prompt carry the same words as the guide.
- Nothing for a company to do by hand: no migration. The guide and the list come with the core.

## Plan and checks

1. The product's components are listed with their comments; tests, stories, screens and installed packages are not (`component-words.test.ts`).
2. A gallery is named, else the copy rule is told; a product with no components gets nothing; Doodle's turn carries the list.
3. The guide says it (`exploration-guide.test.ts`), stays under 1,500 words and no longer than its last commit (1,274 words).
4. Live check with a real product and real AI (Coval): not done here (see Not proven).

## Refactor

Reviewed the diff against its callers (`doodleSeesProduct` is read by Doodle's turn only; `codeMap` unchanged after the helpers moved to `code-files.ts`). One defect fixed: the gallery pattern matched any name starting with `gallery`, `showcase` …, so `components/gallery-card.tsx` was dropped from the parts and named as a gallery; it now matches only a whole folder or file name (test added). The copy rule's wording made plainer. Nothing else worth changing.

## Not proven

- The card's check (an exploration on a screen question and one on a flow question in a product with components, timing, screenshots next to the real page) needs the real AI and a product like Coval; this copy has neither. What the guide and the list make Doodle do was not seen.
