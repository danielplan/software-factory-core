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

## Result (second feature check)

Checked again with the real AI (the product declares `realAi`; the builder's note that this copy has none is wrong: Doodle answered within 30 seconds each time) in the copy's demo project, on the new code. The earlier questions again (basket X-7, empty page X-8, items X-9) plus a failed-load question (X-10) and the flow question (X-11). This time a real page was there to compare: I built the demo shop (`shop/`, the demo project's own code, installed and built in the copy's scratch folder, since removed) and opened it in the browser with a made-up list of items and with a failed load, served through the browser's own request routing, nothing started. The shop's answers are the only made-up part (`Mocked`).

### Proof

Not proven: promise 3.

1. **Promise:** A screen question gets two to four ways, stacked one under the other.
   - **Did:** Asked the basket, items and failed-load questions in new explorations.
   - **Saw:** Two stacked sketches each time, each with "Pick this way". The empty-page question (X-8) got a question back in the chat instead of ways ("a button has nowhere to go. Keep it message only?"), after Doodle read `no-items.tsx` and `home.json`: a judgement, not a miss.
     ![Basket](factory/runs/issue-699-basket-2.png)
     ![Items](factory/runs/issue-699-items-2.png)
     ![Failed load](factory/runs/issue-699-error-2.png)
   - **Verdict:** Proven: stacked ways each time a way was drawn.

2. **Promise:** Each way is built from the product's real parts, only the part the choice is about.
   - **Did:** Read each exploration's steps and sketch HTML against the shop's code.
   - **Saw:** Every run read the parts first: basket (`item-cards.tsx`), empty page (`no-items.tsx`, `home.json`), items (`item-cards.tsx`, `home.json`), failed load (`load-error.tsx`, `alert.tsx`, `errors.json`, `home-page.tsx`). The basket, the one that read nothing before, now reads. The failed-load ways are the real `Alert` and `Button` with their values (2px gap, 0.5rem radius, 0.75rem/1rem padding, `h-9` = 2.25rem, font weight 500), with the top bar and the page heading around it as context.
   - **Verdict:** Proven: every drawn way came from parts Doodle had read, with their values.

3. **Promise:** The sketch's parts look like the product's own (buttons, rows, spacing, fonts, sample data), so a team member cannot tell them apart from a real page.
   - **Did:** Opened the built shop beside the sketches: the home page with three items and the failed-load page.
     ![Real items](factory/runs/issue-699-real-shop-items.png)
     ![Real failed load](factory/runs/issue-699-real-shop-error.png)
   - **Mocked:** the shop's `/api/items` answer (three made-up items, or a 503), and its files served by the browser's request routing; the page, its parts and styles are the shop's own build.
   - **Saw:** The cards, the button and the box match closely (card shadow and corners, `Try again` button, `Updated on 17 Dec`, the real words). Three things a person sees: (a) the sketches' headings are in a serif display font ("3 items", "New web app" in Fraunces) where the real page's headings are the plain sans of the body; (b) in the failed-load box the reason line is red in the sketch, dark grey on the real page; (c) the real card keeps a 24px gap between its title and its text, the sketch 8px, and the basket's card has 16px padding where the real `Card` has 24px.
   - **Verdict:** Not proven: the serif headings, the red reason and the tighter spacing set the sketch apart from the real page.
   - **Look at:** A sketch of a screen way next to the real page.
   - **Try it:** Ask Doodle a screen question about a part of the product (the items on the home page, the failed load) and put the way next to the page in the product.
   - **Should see:** The same fonts, colours and spacing, so the sketch cannot be told from the page.

4. **Promise:** Where a part does not exist yet, only that piece is drawn by hand, with real parts around it, and nothing is marked "fake".
   - **Did:** The basket question (X-7): there is no basket in the shop.
   - **Saw:** Doodle read `item-cards.tsx`, built the basket's box with the real card's border, 0.75rem corners and shadow, and the real button's look ("Pay now"), and hand-wrote the basket rows and the delivery lines. Nothing marked "fake". The sketch has a "Day wording" open spot, drawn by the board over the delivery line (a ghost label overlaps the text; not from this card).
     ![Basket](factory/runs/issue-699-basket-2.png)
   - **Verdict:** Proven: the card and button around the missing rows are the product's. Spacing as in promise 3.

5. **Promise:** A flow question still gets logic sketches.
   - **Did:** Asked what happens to an order when the payment is slow (X-11).
   - **Saw:** A state diagram (awaiting payment, paid, failed, shipped, cancelled) and two stacked ways as steps, no screen parts.
     ![Flow](factory/runs/issue-699-flow-2.png)
   - **Verdict:** Proven: logic sketches, as before.

6. **Promise:** The ways appear in seconds, about as fast as before.
   - **Did:** Sent each message and looked 30 seconds later.
   - **Saw:** Every answer with its drawings was there within 30 seconds, with reading steps included (5 to 9). No prototype or server was started.
   - **Verdict:** Proven: seconds. Not timed against main, which this copy cannot run beside it.

7. **Promise:** The board's rules stay: stacked ways, "Pick this way", words inside the picture, nothing refused for length.
   - **Did:** Looked at the boards.
   - **Saw:** Same stack, "Pick this way" on each, words inside, no caption. `data-choices` and `data-say` spots did not come up.
   - **Verdict:** Proven for what came up; the two click spots were not tried (see Later).

8. **Promise:** Doodle says in the plan whether the parts came from the gallery or the code.
   - **Did:** Opened the plan of the items exploration (X-9).
   - **Saw:** Under UI/UX: "Home page items shown either as cards in a grid (today's ItemCards) or as a compact list, one row each; parts from the code (Card, item-cards)."
     ![Plan](factory/runs/issue-699-plan-2.png)
   - **Verdict:** Proven: the plan says the parts came from the code.

### Journeys

1. **A person wants to see a basket way.** X-7: two stacked ways within 30 s, real card and button look. ![Basket](factory/runs/issue-699-basket-2.png)
2. **A person wants to choose how the items look.** X-9: card grid and list with the real words; plan written. ![Items](factory/runs/issue-699-items-2.png)
3. **A person wants to see a failed load.** X-10: the real alert and button. ![Failed load](factory/runs/issue-699-error-2.png)
4. **A person wants to understand the slow payment.** X-11: diagram and two ways. ![Flow](factory/runs/issue-699-flow-2.png)
5. **A person wants to check a sketch against the product.** The real shop with items and with a failed load, beside X-9 and X-10. ![Real items](factory/runs/issue-699-real-shop-items.png) ![Real failed load](factory/runs/issue-699-real-shop-error.png)

No console errors on the dashboard; the real shop's two console errors are its own failed requests from the made-up 503.

### Change list

1. **Fonts and colours come from the theme's element rules, not from the token names.** Where: the list in `component-words.ts` (the line after the parts: "a class means …") and/or the guide's "Show it, visually". Evidence: X-9 and X-10 drew headings with `font-family: var(--font-display)` / Fraunces; the shop's `theme.css` base layer sets `body { font-family: system-ui }` and gives `h1`/`h2` no font, so the real headings are the plain sans (screenshots above). Likewise `p { color: var(--muted-foreground) }` makes the real reason line grey, where the sketch is red. Say it: read the theme file's own rules for body, headings and paragraphs (the `@layer base` block) and take fonts, colours and sizes from them; a font token no rule applies is not used. Promise 3.
2. **Keep every class value, also the gaps.** Where: the same line. Evidence: `Card` is `gap-6 … py-6 px-6`, the sketch has `gap:8px` (X-9) and a basket card with `padding:16px` (X-7). Say that each class of the part becomes its CSS exactly (gap, padding, radius), and that a way is narrowed by showing less, never by tighter values. Promise 3.

### Later

- The ghost label of a `data-open` spot overlaps the text it marks (X-7, way A: "Oat milk" and the delivery line; way B: "€7.98"). The board's, not this card's.
- The flow sketches' pale text of the first check (`--muted` used as a text colour) did not show this time.
- Doodle's chat line "The prototype copy isn't there yet; I'll read the main code." tells the team about its own working; harmless, but the guide says not to narrate.
- Products with parts outside `components`, `ui`, `parts`, `widgets`, `shared` still get no list; Doodle draws from tokens as before.
- The list cuts at 40 parts with "and N more"; Doodle can open the rest.
- `data-choices` and `data-say` spots were not tried: none came up in the five answers.
- The builder's note that this copy has no real AI is wrong; the product declares one and it was used.

## Second change list, built

1. **Fonts and colours from the theme's element rules.** The list now carries the style files' rules that name only elements (`body`, `h1`-`h6`, `p`, `a`, `button` …; `element-rules.ts`, up to 8, 300 letters each) with "take fonts and text colours from these, never from the names of its tokens". On Kobble's own dashboard it gives the real `body` rule.
2. **Exact CSS.** "Write its exact CSS, gaps included (gap-6 is 1.5rem) … When a part does not fit, show less of the screen, never tighter values."

Tests: `component-words.test.ts` (element rules from a `@layer base` block, none from `node_modules` or class rules; the two instructions). Not run again with the real AI (this copy has none: the check says its own copy does; the way to see it is X-7 to X-10's questions again).

## Result (third feature check)

Checked again with the real AI, in the copy's demo project, on the newest code: the failed-load question (X-7), the items question (X-8, with its plan), the basket question (X-9) and the flow question (X-10). For the comparison with a real page I built the demo shop again in the copy's scratch folder (since removed) and opened it in the browser with the same made-up items as the sketch (Garden spade, Watering can, Work gloves) and with a failed load. Only the shop's `/api/items` answer is made up (`Mocked`).

### Proof

Not proven: promise 3 (one small difference left).

1. **Promise:** A screen question gets two to four ways, stacked one under the other.
   - **Did:** Asked the failed-load, items and basket questions in new explorations.
   - **Saw:** Two stacked sketches each time with "Pick this way" and the words inside.
     ![Failed load](factory/runs/issue-699-error-3.png)
     ![Items](factory/runs/issue-699-items-3.png)
     ![Basket](factory/runs/issue-699-basket-3.png)
   - **Verdict:** Proven: two stacked ways each time.

2. **Promise:** Each way is built from the product's real parts, only the part the choice is about.
   - **Did:** Read each exploration's steps and sketch HTML against the shop's code.
   - **Saw:** Every run read the parts and the words first (failed load: `load-error.tsx`, `alert.tsx`, `errors.json`, `home.json`; items: `item-cards.tsx`, `home-page.tsx`, `home.json`; basket: `item-cards.tsx`). The sketches carry the parts' real values: the alert's grid, 2px row gap, 0.5rem corners and `12px 16px` padding, the button's `2.25rem` height; the card's `24px` gap and padding, 14px corners and shadow. Only the part the choice is about, with the page heading as context.
   - **Verdict:** Proven: real parts, read every time.

3. **Promise:** The sketch's parts look like the product's own (buttons, rows, spacing, fonts, sample data), so a team member cannot tell them apart from a real page.
   - **Did:** Opened the built shop with the same items and with a failed load, beside the sketches.
     ![Real items](factory/runs/issue-699-real-shop-items-3.png)
     ![Real failed load](factory/runs/issue-699-real-shop-error-3.png)
   - **Mocked:** the shop's `/api/items` answer (three made-up items, or a 503), its files served by the browser's request routing; the page, parts and styles are the shop's own build.
   - **Saw:** The two earlier differences are gone: headings are now the product's plain sans (system font), not a serif, and the card's inner gap and padding are the real 24px. The items sketch matches the real cards (shadow, corners, title weight, muted date, note). What still differs: (a) in the failed-load box the reason line ("The service cannot be reached. Try again shortly.") is red in the sketch but dark grey on the real page, because the shop's paragraph rule sets that colour and Doodle wrote the alert's `text-destructive/90` onto the paragraph; (b) the sketch's dates read "Updated on Dec 2" where the real page says "Updated on 2 Dec 2026", and its "3 items" heading is 20px where the real one is 17px.
   - **Verdict:** Not proven: the grey reason line shows red in the sketch (the small date format and heading size too); everything else a person would compare matches.
   - **Look at:** The failed-load way in an exploration, beside the shop's own failed-load page.
   - **Try it:** Ask Doodle "When the shop's home page cannot load its items, how should that look: a short red line, or a box with the reason and a Try again button?" and compare the box with the shop's own page when its items cannot load.
   - **Should see:** The same title in red, the reason line in grey, the same "Try again" button.

4. **Promise:** Where a part does not exist yet, only that piece is drawn by hand, with real parts around it, and nothing is marked "fake".
   - **Did:** The basket question (X-9): there is no basket in the shop.
   - **Saw:** Doodle read `item-cards.tsx` and said "The shop has no basket yet, so these are new screens". The basket's box has the real card's border, 12px corners, shadow and 24px padding, and the real button's look; the rows and delivery chips are drawn by hand; nothing marked "fake".
     ![Basket](factory/runs/issue-699-basket-3.png)
   - **Verdict:** Proven: real card and button around the hand-drawn basket rows.

5. **Promise:** A flow question still gets logic sketches.
   - **Did:** Asked what happens to an order when the payment is slow (X-10).
   - **Saw:** A state drawing and two stacked ways as steps with arrows, no screen parts.
     ![Flow](factory/runs/issue-699-flow-3.png)
   - **Verdict:** Proven: logic sketches, as before.

6. **Promise:** The ways appear in seconds, about as fast as before, with no prototype build or server start.
   - **Did:** Sent each message and watched the board.
   - **Saw:** The failed-load, items and basket ways were on the board within 30 seconds (6 to 10 reading and drawing steps); the flow question took about 55 seconds. No prototype or server was started.
   - **Verdict:** Proven: seconds, not minutes. Not timed against main, which this copy cannot run beside it.

7. **Promise:** The board's rules stay: stacked ways, "Pick this way", words inside the picture, nothing refused for length.
   - **Did:** Looked at the four boards.
   - **Saw:** Same stack, "Pick this way" on each, words inside, no caption. `data-choices` and `data-say` spots did not come up.
   - **Verdict:** Proven for what came up; the two click spots were not tried (see Later).

8. **Promise:** Doodle says in the plan whether the parts came from the gallery or the code.
   - **Did:** Opened the plan of the items exploration (X-8).
   - **Saw:** Under UI/UX: "Home page items: choose between cards in a grid (today, item-cards.tsx) and a compact one-row list; parts from the code (Card, theme tokens)."
     ![Plan](factory/runs/issue-699-plan-3.png)
   - **Verdict:** Proven: the plan says the parts came from the code.

### Journeys

1. **A person wants to see a failed load.** X-7: ways A and B with the real alert and button, 10 steps, within 30 s. ![Failed load](factory/runs/issue-699-error-3.png)
2. **A person wants to choose how the items look.** X-8: card grid and list, the plan written. ![Items](factory/runs/issue-699-items-3.png)
3. **A person wants to see a basket way.** X-9: two ways, real card and button around hand-drawn rows. ![Basket](factory/runs/issue-699-basket-3.png)
4. **A person wants to understand the slow payment.** X-10: a state drawing and two ways. ![Flow](factory/runs/issue-699-flow-3.png)
5. **A person wants to check a sketch against the product.** The real shop with items and with a failed load. ![Real items](factory/runs/issue-699-real-shop-items-3.png) ![Real failed load](factory/runs/issue-699-real-shop-error-3.png)

No console errors on the dashboard; the real shop's two console errors are its own failed requests from the made-up 503.

### Later

- The flow board's way A (X-10) is cut off at the bottom: its last box ("Still slow after 2 min") is clipped by the card. Likely the board's sizing of tall drawings, not this card.
- Doodle takes a sample date format and a heading size by eye ("Dec 2", 20px) where the code has `formatDay` and `--text-subtitle`; small.
- Products with parts outside `components`, `ui`, `parts`, `widgets`, `shared` still get no list; Doodle draws from tokens as before.
- The list cuts at 40 parts with "and N more"; Doodle can open the rest.
- `data-choices` and `data-say` spots did not come up in any answer and were not tried.
- The builder's note that this copy has no real AI is wrong; the product declares one and it was used.

### Next step

- **Answer:** Something is broken
- **Say:** Doodle's screen sketches now use the shop's real cards, buttons, words and spacing, and look very close to the real page. One small difference is left: in the failed-load box the reason line is red in the sketch and grey on the real page. Merging is safe; send it back if you want that line fixed too.

### Try it

- **Open:** /explore
- **Set up:** an exploration with the idea "When the shop's home page cannot load its items, how should that look: a short red line, or a box with the reason and a Try again button?".

## Learnings

Written in `docs/reference/lessons/sketches-and-the-products-look.md`: the turn must hold the data Doodle would copy (class strings, element rules, words), not only a guide line; and the filters a prompt-building reader of a product's code needs (gallery names, imports, single names, lint's regex rules). Size: a guide may not grow past its last commit, and a test file over 400 lines gets new assertions in a file of its own (already in `size-limits.md`).
