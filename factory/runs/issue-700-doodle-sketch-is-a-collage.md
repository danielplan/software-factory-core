# Card #700: Sketches are a collage of real pieces, with new things that fit the real ones

Card: https://github.com/danielplan/software-factory-core/issues/700

## Plan (from the card)

1. A screen sketch is a collage: the real pieces the idea touches, kept as the product renders them (live, not screenshots), arranged on the board.
2. A new thing fits the real ones (colours, type, spacing, corners, icons, words, behaviour of its kind); not marked fake; "A new kind of part" when none is close.
3. One picture, not the finished app: the one new or changed thing quietly marked; no browser frame, no page chrome.
4. The end stays: after the pick, one line offers the picked way as a prototype in the real app. One or two sentences in Doodle's guide, wording replaced, guide slim.
5. Tests: a screen way with a new thing (tokens match the real pieces); the prototype still offered after a pick.

## Decisions (builder's, from "Proposed")

- **How "fits" is checked**: plain code, `explorations/new-pieces.ts`, called by `drawnLikeTheProduct` (the last gate before a drawing is saved). A marked piece's `var(--…)` names must be the frame's, the product's or the drawing's own; a colour it writes out must be a token's value or a colour the real pieces (the drawing outside the marked pieces) use. Refused with what to change. Not checked: spacing and type sizes (told to Doodle), a look that comes from a class in a style block. Decision 0102.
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
