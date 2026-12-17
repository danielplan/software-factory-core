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

## Result (feature check)

Checked with the real AI (the product declares `realAi`), in the copy's own demo project (Acme). Its shop has the kit's starter components (`ui/button`, `ui/card`, `ui/empty`, `layout/*`, `item-cards`), no gallery, so Doodle was told the "copy the real markup and styles" line and ten parts. I made four explorations through the page (X-7 to X-10), a fresh one for each message, and added nothing to the shop. They stay in the copy's demo project. The shop itself is not one of this copy's running products, so no real shop page was open to put beside a sketch.

### Proof

Not proven: promises 2, 3, 4 and 8.

1. **Promise:** A screen question gets two to four ways, stacked one under the other.
   - **Did:** Started a new exploration and asked three screen questions (the basket's delivery day, the home page's empty state, the items' layout as cards or a list).
   - **Saw:** Two stacked sketches each time, "Sketch Way A" and "Sketch Way B", each with "Pick this way".
     ![Empty state](factory/runs/issue-699-empty-state.png)
     ![Items layout](factory/runs/issue-699-items.png)
     ![Basket](factory/runs/issue-699-doodle-no-answer.png)
   - **Verdict:** Proven: two stacked ways each time.

2. **Promise:** Each way is made from the product's real parts, only the part the choice is about, never a full page.
   - **Did:** Same three questions. Read each sketch's HTML in the exploration's `board.json` and what Doodle read (its steps) against the shop's code.
   - **Saw:** Empty-state question (X-8): Doodle read `no-items.tsx`, `empty.tsx` and `button.tsx` and drew only the empty part, with the real icon tile, title and description structure. Items question (X-10): read `item-cards.tsx` and `home-page.tsx`, drew the "6 items" heading with the real grid of cards (title, "Updated …", note), and a list way beside it. Basket question (X-7): **read no part at all** (steps: rename, draw, draw) and drew a basket from colour tokens only, with a `div` for the "Place order" button although the product has a `Button`, and a hand-made card although it has a `Card`. Two of three used the real parts; one did not.
   - **Verdict:** Not proven: one of three screen questions was drawn without reading any part, so the guide and the list do not make Doodle use the parts every time.

3. **Promise:** A sketch's parts look like the product's own (same buttons, row style, spacing, fonts, sample data), so a team member cannot tell them apart from a real page.
   - **Did:** Compared the sketches' styles with the code of `ui/card.tsx`, `ui/button.tsx` and `ui/empty.tsx`.
   - **Saw:** The structure and fonts follow the product (display font for the heading, the muted line, the icon tile). The values do not: the real card is `rounded-xl … py-6 shadow-sm` with `px-6` header and content and `gap-6`, the sketch's card is `padding:14px`, the radius token and no shadow; the real button is `h-9 px-4 rounded-md text-sm font-medium`, the empty-state sketch's is a `div` with `padding:8px 16px` and a fixed `0.5rem` radius; the empty state's words in way A ("Nothing is on offer right now…") are made up, the product says "When there is data, it will show here.". The classes are guessed into pixels, not taken from the part. A real shop page could not be put beside them (the shop does not run in this copy).
   - **Verdict:** Not proven: the spacing, shadow and radius differ from the real parts, and there was no real page to compare with.

4. **Promise:** Where a way cannot be built from real parts, only the missing piece is drawn by hand, with real components around it, and nothing is marked "fake".
   - **Did:** The basket does not exist in the shop (X-7), so it is this case.
   - **Saw:** The whole basket was drawn by hand: its card, its buttons and its rows, not only the basket row and the delivery day. Nothing was marked "fake".
     ![Basket](factory/runs/issue-699-doodle-no-answer.png)
   - **Verdict:** Not proven: everything around the missing piece was hand-drawn too.

5. **Promise:** A flow question still gets logic sketches, stacked.
   - **Did:** Asked what happens to an order when the payment is slow, and which states it can be in (X-9).
   - **Saw:** Three stacked logic sketches (wait on the page, confirm later by email, wait briefly then email), each a row of states with arrows, in the same drawing as before. Doodle read no screen parts.
     ![Flow](factory/runs/issue-699-flow.png)
   - **Verdict:** Proven: three logic sketches, no screen parts.

6. **Promise:** The ways still appear in seconds, about as fast as before, with no prototype build or server start.
   - **Did:** Sent each message and looked at the board 20 to 30 seconds later.
   - **Saw:** All four answers were on the board within that time (the empty-state one with 7 steps, the items one with 7). No prototype was started.
   - **Verdict:** Proven: seconds, not minutes. Not timed against main, which this copy cannot run beside it.

7. **Promise:** The board's rules stay: ways stacked, "Pick this way", an open spot marked, words that explain inside the picture, nothing refused for length.
   - **Did:** Looked at the four boards.
   - **Saw:** "Pick this way" on each way; the stack under each other; the words inside the pictures (X-8's red "Open: who sees this button?" spot sits inside way B); no caption outside. `data-choices` and `data-say` spots did not come up and were not tried.
   - **Verdict:** Proven for stacking, "Pick this way" and words inside; the two kinds of click spot were not exercised (see Later).

8. **Promise:** Doodle says in the plan's hand-off note whether the parts came from the gallery or from the code.
   - **Did:** Looked at X-8's plan (the Plan button) and the chat.
   - **Saw:** No plan had been made, so no hand-off note, and the chat says nothing of it ("Now I'll draw both ways with the real card markup", X-10).
   - **Verdict:** Not proven: the plan was not reached in these explorations.
   - **Look at:** The plan of an exploration whose ways were drawn from the product's parts.
   - **Try it:** Pick a way in an exploration about a screen, let Doodle write the plan, and open it.
   - **Should see:** A line saying whether the parts came from the product's gallery or from its code.

### Journeys

1. **A person wants to know how an empty page could look.** Asked in a new exploration (X-8); two ways with the real empty-state structure within about 25 seconds. No console errors, no failed requests.
   ![Empty state](factory/runs/issue-699-empty-state.png)
2. **A person wants to choose between cards and a list for the items.** X-10, two ways, the card grid from the real `item-cards.tsx`, 30 seconds. No console errors.
   ![Items](factory/runs/issue-699-items.png)
3. **A person wants to compare where the delivery day goes in a basket.** X-7, a screen that does not exist yet: drawn whole by hand (see promise 4). No console errors.
   ![Basket](factory/runs/issue-699-doodle-no-answer.png)
4. **A person wants to understand what happens when a payment is slow.** X-9, three logic sketches.
   ![Flow](factory/runs/issue-699-flow.png)

### Change list

1. **Make Doodle read and take the real parts every time a way shows a screen.** Where: `packages/skills/guides/exploration-coach.md` ("Show it, visually") and `component-words.ts`. Evidence: X-7 (basket) had no reading step and no part; the list named `ui/card.tsx` and `ui/button.tsx`, and a basket is built from them. Promise 2 and 4: the basket page should use `Card` and `Button` as the product has them and hand-draw only the basket row and the delivery day.
2. **Give Doodle the real values, not a guess.** Where: the same list (or the guide). Evidence: X-10 and X-8 turned the Tailwind classes of `Card`, `Button` and `Empty` into pixels by eye (`padding:14px` for `py-6`/`px-6`, no `shadow-sm`, `rounded-xl` as the radius token, `0.5rem` for `rounded-md`, a button without `h-9`). For the sketch to be indistinguishable from the page the guide could tell Doodle to read the class strings of the part and the theme file and convert each one literally (spacing steps of 4px, the radius and shadow tokens), or the list could carry each part's class string next to its comment. Promise 3.
3. **Keep to the product's words.** X-8's way A invents the text of the empty state although `home.json` has it ("When there is data, it will show here."). Where: the same guide line; the sample data and real words from the product's own text files. Promise 3.

### Later

- The sketches in X-9 (flow) show their lower text almost invisible: the drawings use `var(--muted)` as a text colour and the frame's `--muted` is a pale ground colour. Not from this card; the draw tool's description names `--muted` without saying it is a ground, not a text colour.
- Products that keep parts outside `components`, `ui`, `parts`, `widgets`, `shared` get no list (checked with a made-up product: a part in `src/lib/buttons/` is not named), so Doodle draws from tokens as before (X-7 looks like it).
- The list cuts at 40 parts with "and N more" (checked with 60 made-up parts: 40 lines and "and 20 more"). Doodle can still open files by itself.
- `data-choices` and `data-say` spots did not come up in any of the four answers and were not tried.
- The guide stays at 1,271 words (the test for under 1,500 passes, as do the two test files near the change: 31 tests).

## Change list from the check, built

1. **Read the parts every time, also around a missing piece.** The list's opening line now says so (read every part a way uses, every time; a piece that does not exist yet is drawn by hand with the product's card, buttons and rows around it); the guide says "Read the parts you use every time, never draw from tokens alone; draw by hand only a missing piece, with real parts around it" (still 1,274 words).
2. **Real values.** Each part's line carries the class strings its code holds (`part-classes.ts`; strings of class names only, not imports, ids or sentences), and the list says a class means what the framework says (a Tailwind step is 0.25rem, radius, shadow and colours from the theme file), never a guess. This puts `py-6 shadow-sm rounded-xl` of `Card` and `h-9 px-4` of `Button` in front of Doodle without a Read.
3. **Words.** The product's words files (`locales`, `messages`, `i18n` json, English first) are named, with "use them, never words of your own".

Checked with tests (`component-words.test.ts`, `exploration-guide.test.ts`) and on Kobble's own dashboard (class strings of real parts, no imports or ids among them). Not run again with the real AI: this copy has none; the check's X-7 to X-10 are the way to see it.
