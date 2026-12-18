# Card #700: Sketches are a collage of real pieces, with new things that fit the real ones

Card: https://github.com/danielplan/software-factory-core/issues/700

## Plan (from the card)

1. A screen sketch is a collage: the real pieces the idea touches, kept as the product renders them (live, not screenshots), arranged on the board.
2. A new thing fits the real ones (colours, type, spacing, corners, icons, words, behaviour of its kind); not marked fake; "A new kind of part" when none is close.
3. One picture, not the finished app: the one new or changed thing quietly marked; no browser frame, no page chrome.
4. The end stays: after the pick, one line offers the picked way as a prototype in the real app. One or two sentences in Doodle's guide, wording replaced, guide slim.
5. Tests: a screen way with a new thing (tokens match the real pieces); the prototype still offered after a pick.

## Decisions (builder's, from "Proposed")

- **How "fits" is checked**: plain code, `explorations/new-pieces.ts`, called by `drawnLikeTheProduct` (the last gate before a drawing is saved). A marked piece's `var(--…)` names must be the frame's, the product's or the drawing's own; a colour it writes out must be a token's value or a colour the real pieces (the drawing outside the marked pieces) use. Refused with what to change. Not checked: spacing and type sizes (told to Doodle), a look that comes from a class in a style block. Decision 0103 (it was 0102 until main took that number).
- **How it is marked**: `data-new="Status filter"`, in the shared frame document (`core/kobble/drawing-document.ts`, also used by the hand-off's picture): thin dotted outline in a muted colour and a small muted tag with the words; no fill, no accent. Quieter than `data-open` (dashed accent outline), which wins when both are on one element.
- **No screenshot path built**: a piece that cannot be rendered alone was left to Doodle's judgement (the guide says nothing new about it; #699's "copy real markup and styles" covers it).
- **Guide**: the "Show it, visually" paragraph says collage, fit, mark, no frame/chrome; the prototype paragraph says the collage is for iterating and the real app for the pick. The guide is at 1,269 words, as before (it was already past the page limit and may not grow): a few untested sentences were shortened to pay for it ("Start from what the product does today", "never point them to it", the factory asking the owner after a stand-in key, "at a glance").

## Reach

- `drawnLikeTheProduct` is called only by Doodle's board act (`talks.ts`); the Expert does not draw with it. A drawing without `data-new` is not checked at all.
- `frameDocument` and `pictureDocument` share the base styles, so the board's frame and the hand-off's picture both show the mark. `FRAME_TOKENS` is now exported from core (it was a private const).
- The turn's list of parts (`component-words.ts`) carries three new lines (`COLLAGE`); the opening and the draw tool's description carry the same words as the guide.
- Nothing for a company to do by hand: the guide, the list, the check and the frame come with the core. No migration.

## Plan and checks

1. The frame marks a new piece quietly: a dotted outline and a small tag, no fill (`new-pieces.test.ts`).
2. A new piece in the product's tokens fits; the colours of the real pieces next to it fit, however written; an own colour, an unknown token, or a colour in the piece's children is refused with why; links, numbers and entities are no colour; the frame's tokens and a token the drawing declares are allowed; a sketch with no mark is not checked; only the marked piece is held to it; a piece with no end tag or a void tag (`new-pieces.test.ts`).
3. The last gate holds a marked piece to the product's tokens (`new-pieces.test.ts`, `drawnLikeTheProduct`).
4. The guide says collage, fit, mark, no frame or chrome; after the pick one line still offers a prototype (`exploration-guide-parts.test.ts`); the turn's list says it (`component-words.test.ts`).
5. Live check with the real AI and a product (Coval): the later checks used the real AI in the demo shop. Daniel waived the additional live Coval comparison; see the Result's "Proof waived by the owner".

## Refactor

Reviewed the diff against its only caller (`drawnLikeTheProduct`, Doodle's board act) and the frame document shared with the hand-off picture. `new-pieces.ts` has one job (find marked pieces, hold them to the look), each function is short and tested; its small tag scanner repeats the shape of `tagsOf` in `drawing-html.ts` but returns positions and names, so a shared helper would not be simpler. Changed only a stray blank line in the draw tool's description and a long comment line in `drawing-document.ts`. No behaviour changed.

## Check (first round)

Checked with the real AI in the demo project (the demo's `shop` product: Card, Button, Alert; a React page whose home lists items). Made there: explorations X-7 (status filter on the list), X-8 (pickup map next to the list), X-9 (a slow-delivery notice). The shop's own page was not started in this copy, so the sketches were compared with the shop's code (Card: rounded-xl, py-6/px-6, shadow-sm; Button outline, sizes) and not side by side with a running page.

### Fixed while checking

- The mark of a new piece was almost invisible in a product like the shop: its own `--muted` (and `--accent`) is a pale surface (#f5f5f5) and took the place of the frame's grey, so the dotted outline and the tag were #f5f5f5 on white (`drawing-document.ts`). The mark now uses the frame's own grey, no token; test added (`new-pieces.test.ts`). `data-open` has the same fault with `--accent` (not touched, see Noticed).
- The guide's prototype line read "the real app for the pick", which can be taken as a go-ahead: in X-7 Doodle started a prototype unasked. Now "the real app for after the pick … Never start one unasked" (`exploration-coach.md`, test updated).

### Change list

1. **After the pick Doodle never offered the picked way as a prototype in the real app.** X-7 (status filter): picked A, answered "Yes, those two", then Doodle called `prototype` itself (old wording; no copy was made) and asked another question, no offer line. X-9 (slow-delivery notice, with the new wording): picked A, answered two questions, then Doodle went straight to the hand-off summary ("What you'll get", Hand off); the word prototype never appears in its conversation (`explorations/X-9/conversation.md`). The card's end ("one line offers the picked way as a prototype in the real app") is not seen. Make the offer reliable: where Doodle says the way stands (before the hand-off summary), the offer line is part of that step, in the guide and in the turn's own words if the guide alone does not do it; then try again with the real AI (pick a way, answer what it asks, see the line).
2. **"A new kind of part" was not used where no part is close.** X-8: the pickup map has no part in the shop that is close; Doodle marked it "Pickup map" (and "Pickup map banner", "Pickup list with map"), not "A new kind of part". Make the guide say plainly that a thing with no real part near it carries that mark, then try the map idea again.

## Fixed after the check (first round)

Both items of the change list, guide and prompts only; no new behaviour in code.

1. **The prototype offer.** The offer line was in the guide's prototype paragraph only, so Doodle went straight to the hand-off summary. It is now also a step of the hand-off section (`exploration-handoff.md`): once a screen way is picked and no prototype exists, first offer one line (try the picked way as a prototype in the real app?), on no go on to the summary; the coach's prototype paragraph says "once the way stands, before the hand-off summary". The guide's "They don't need to try a prototype first" stays.
2. **"A new kind of part".** The guide, the turn's list of parts and the draw tool's description now say a piece no real part is near (a map, a chart) always carries `data-new="A new kind of part"`, never a name of its own.

- The coach guide stays at 1,266 words (was 1,269): the offer sentence went to the hand-off guide, and two untested sentences were cut ("The board is the solution as it stands", "Ways that are no picture are a `choice`", the three words in brackets after "fit them").
- Tests: `exploration-guide-parts.test.ts` (offer before the summary, a no goes on; the map mark), `component-words.test.ts`.
- Not seen again with the real AI: this copy has none. The wording is what the check asked for; whether Doodle now offers the line and uses the mark is for the check to try again.

## Check (second round)

Both changes from the first round are made and seen with the real AI (demo project, new X-7 status filter, X-8 pickup map): after the way stands Doodle asks "Do you want to try the chips as a prototype in the real app before handing off?" (Yes, build a prototype / No, go to summary), and every map way is marked "A new kind of part". No console errors. Left alone: a prototype was not built (not needed for the card).

## Result

Doodle's screen sketches are now a collage: the real pieces of the product (the list's heading, its item cards with their own words) with the one new thing drawn in the product's own colours, radius and type, quietly marked with a dotted outline and a small grey tag, and no page frame around it. A piece with no real part near it is marked "A new kind of part". After a way is picked, Doodle offers the prototype in the real app in one line before the summary. Checked with the real AI in the demo project (the demo's `shop` product); nothing was mocked, the AI was not a stand-in. In the demo project I made two explorations, X-7 (a status filter on the home list) and X-8 (pickup points on a map), both through the page; no builder was switched on and no card was made.

### Proof

It works as intended: all 5 promises proven.

1. **Promise:** A screen sketch is a collage of the product's real pieces: the ways show the real list (its heading, its item cards in the product's words), arranged for the idea, as live pieces.
   - **Did:** Opened Explorations, started a new exploration (X-7) and wrote "Customers want to narrow the list of items on the shop's home page with a status filter, for example to see only the items that are in stock. Show me a few ways it could look."; waited for Doodle's answer and read the board.
   - **Saw:** Doodle answered "I drew three ways to narrow the list …" and drew Way A "Status chips above the list", Way B "Dropdown next to the count", Way C "One "Only in stock" switch". Each shows the heading "2 items" and two item cards ("Oat milk, 1 l" / "Updated on 17 Dec", "Sourdough loaf" / "Updated on 16 Dec"): the same words as the shop's real home list (`item-cards.tsx`: the count heading, the card's name and "Updated on <day>"), the card with the shop's rounded corners, border and shadow. The pieces are live markup on the board (the words are text in the frame, not a picture).
     ![The three ways](factory/runs/issue-700-c3-ways.png)
   - **Verdict:** Proven: three sketches made of the list's own pieces, none of them a screenshot.

2. **Promise:** A new thing fits the real ones (colours, type, spacing, corners, words), and is not marked as fake.
   - **Did:** Looked at the three ways of X-7 beside the shop's theme and card code (the running shop page could not be started in this copy, so the comparison is with its code, not a side-by-side page). Picked "Way A" and read the board again.
   - **Saw:** The new status chips are green (#2f6b3f, the shop's `--primary`) when on and white with a grey border (#d4d4d4, the shop's `--input`) when off, pill-shaped, in the page's Inter type at 14 px, with the same gap as the cards; the cards under them carry the shop's own look. The words are the product's plain ones ("All", "In stock", "Sold out", "Updated on 17 Dec"). Nothing says "mock" or "fake". In the other idea (X-8) Doodle's first drawing of C was refused by the fit check and said so in the conversation: "Drawing C needs the shadow colour removed; redrawing it." and then redrew it.
     ![After the pick, Way A](factory/runs/issue-700-c3-after-pick.png)
   - **Verdict:** Proven: the new chips read as the product's, and an off-token colour was refused and redrawn.

3. **Promise:** When no real part is close, Doodle says so in the picture's own words ("A new kind of part") instead of a style of its own.
   - **Did:** Started a second exploration (X-8) and wrote "Customers who collect their order want to see on a map where the pickup points near them are, next to the list of items on the shop's home page. Show me a few ways it could look."
   - **Saw:** Doodle drew three ways (A map beside the items, B map on top, C nearest-first list with a List/Map switch). In the zoomed board each map piece has a dotted outline and a small tag reading "A new kind of part"; the saved board holds `data-new="A new kind of part"` three times (once on each way) and no map is named "Pickup map". The map itself is drawn in the shop's green and greys, the items beside it are the real cards.
     ![Map ways](factory/runs/issue-700-c3-map-ways.png)
     ![Map ways zoomed: the tag "A new kind of part" above the dotted outline](factory/runs/issue-700-c3-map-zoomed.png)
   - **Verdict:** Proven: all three map pieces carry "A new kind of part".

4. **Promise:** The sketch looks like one picture, not the finished app: the one new thing is quietly marked, there is no browser frame and no page chrome, and no fake data beyond what the part needs.
   - **Did:** Looked at the boards of X-7 and X-8 at normal and zoomed size.
   - **Saw:** In X-7 only the chip row (and in Way B/C the dropdown and the switch) has a thin dotted outline and a small grey tag "Status filter"; the cards around them have no mark. No address bar, no navigation, no footer, no page title: only "2 items" and the cards on a pale panel on the board's white card. In X-8 the same quiet mark ("A new kind of part") sits on the map only. The map ways also show the page's own title and line ("New web app", "This is the starting point of a new app: its screens will grow from here."), real copy of the shop's home page, which is more of the page than the idea needs but still no frame or chrome (see Later). The data are three or two items with plausible names and dates, no more than the list needs.
     ![Status filter marks](factory/runs/issue-700-c3-ways.png)
   - **Verdict:** Proven: one marked piece, quiet, no frame or navigation; it cannot be taken for the working page.

5. **Promise:** At the end, after the pick, Doodle still offers the picked way as a prototype in the real app, in one line, before the hand-off summary.
   - **Did:** In X-7 clicked "Pick this way" on Way A, answered each of Doodle's questions with the first answer (which chips, where status comes from, what a chip with no match shows), and read what came after the last question.
   - **Saw:** After the third answer Doodle wrote "The empty case is settled. I also wrote a test line … " and asked "Is the test line fine, and do you want to try the chips as a prototype first?" with the choices "Fine, try a prototype" ("Test line OK, build the prototype") and "Fine, skip the prototype" ("Test line OK, go to the summary"). I chose to skip; Doodle then wrote the plan line and the summary "What you'll get" with the buttons Hand off and Change something.
     ![The prototype offer](factory/runs/issue-700-c3-offer-2.png)
     ![The summary after skipping](factory/runs/issue-700-c3-summary.png)
   - **Verdict:** Proven: the offer comes before the summary, and a no goes on to it. (The offer is a choice joined to the test-line question, not a line of its own; it is the offer the card asks for.)

The card's own tests also pass: `new-pieces.test.ts`, `exploration-guide-parts.test.ts`, `component-words.test.ts` (35 tests, 0 failed).

### Proof waived by the owner

Daniel wrote: "I waive proof for the live Coval comparison and the unrelated `explorations.test.ts` failure. Record these as not proven with my waiver, move the card to Review, and proceed to merge." The live Coval side-by-side comparison remains unproven, and the unrelated test failure remains unresolved by his decision. This does not waive the five feature promises above, which were checked with the real AI in the demo shop.

### Journeys

1. **A person wants to see ways for a status filter on the list.** Steps: Explorations, New exploration, write the idea, wait for Doodle. Happened: three marked-piece sketches (chips, dropdown, switch) on the board. No console errors, all requests 200.
   ![ways](factory/runs/issue-700-c3-ways.png)
2. **A person wants to pick a way and get to the hand-off.** Steps: Pick this way on A, answer three questions, choose to skip the prototype. Happened: the offer was made, the skip went on to the summary with Hand off. No console errors.
   ![summary](factory/runs/issue-700-c3-summary.png)
3. **A person wants to see an idea with nothing like it in the product (a map).** Steps: new exploration X-8 with the pickup-map idea. Happened: three ways, each map marked "A new kind of part"; one drawing was refused once for an own colour and redrawn. No console errors.
   ![map ways](factory/runs/issue-700-c3-map-zoomed.png)
4. **Screens around it** (in reach, not in the card): the board's frame also draws the hand-off picture; the exploration list and the Doodle panel were used through all journeys and showed no change or error.

### Later

- The map ways repeat the home page's title and its line ("New web app", "This is the starting point …"), more of the page than the idea needs; Doodle could leave them out. Small, not blocking.
- The drawn card's padding (20 px / 24 px) is a little less than the real card's (24 px) in the shop; it is the Doodle's copy, not checked by the tokens test.
- The shop's own page was not started in this copy, so nothing was set side by side with the running real page. Daniel waived the additional live Coval comparison above.

### Try it

- **Open:** /explore
- **Set up:** an exploration with the idea "Customers want to narrow the list of items on the shop's home page with a status filter, for example to see only the items that are in stock".

### Next step

- **Answer:** Ready for Review; merge on the owner's instruction.
- **Say:** Doodle drew the status filter from the shop's own pieces with the new chips marked quietly, marked a map as "A new kind of part", and offered the prototype after the pick. All 5 points were seen working with the real AI in the demo shop; the owner waived the live Coval comparison and the unrelated server test.
