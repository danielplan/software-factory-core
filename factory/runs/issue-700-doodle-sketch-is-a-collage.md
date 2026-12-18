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
5. Live check with the real AI in a product (Coval): not done here (see Not proven).

## Refactor

Reviewed the diff against its only caller (`drawnLikeTheProduct`, Doodle's board act) and the frame document shared with the hand-off picture. `new-pieces.ts` has one job (find marked pieces, hold them to the look), each function is short and tested; its small tag scanner repeats the shape of `tagsOf` in `drawing-html.ts` but returns positions and names, so a shared helper would not be simpler. Changed only a stray blank line in the draw tool's description and a long comment line in `drawing-document.ts`. No behaviour changed.

## Not proven

- The card's check (an exploration needing a new part, e.g. a status filter on a list, in a product with components, screenshots next to the real page) needs the real AI and a product like Coval; this builder has neither. What the guide, the list and the refusal make Doodle draw was not seen, nor how the dotted mark looks on a board.
- `packages/server/test/explorations.test.ts` "people agree, choose, add pictures and remove their own" fails with and without this change (`X-7` where `X-6` is expected); not touched.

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
