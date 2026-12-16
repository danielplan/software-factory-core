# Card #641: What was agreed in an exploration reaches the builder, and gaps are asked

Card: https://github.com/danielplan/software-factory-core/issues/641

No prototype (`Prototype: none`).

## Plan and checks

1. **Drawings arrive as pictures.** At hand-off every drawing in HTML/SVG that shows what was
   agreed (no way, or the way picked; not set aside; not answered "no") is rendered to a PNG
   with the factory's browser (`playwrightPhotograph`, with a new full-page option), kept in
   the exploration's `pictures/` folder (`store.saveOwn`), and the spec shows it as an image
   with its title, a line on what it shows and its labels as text under it. Drawings of ways
   not picked stay out of the spec (words too). The card names its exploration and the folder
   to read (`factory/kobble/explorations/<id>/`).
2. **The builder looks, then asks.** `implement` and the factory guide: when the card names
   something it doesn't explain, the prototype lacks a part the card describes, or drawing and
   text differ: read the exploration first; if that settles it, build it and say so in the run
   file; if not, ask on the card (`STATUS: blocked`, asking.md) with a suggested answer.
   "When you are not sure, build as asked" stays for "is there something to build" only.
3. **The check compares with the drawings too** (`check-feature` "What you check against" and
   `proof.md`): drawings count as agreed, like the prototype; each promise about a screen is
   looked at with real content; a part present but empty is not proven.
4. The hand-off explains each named part of a screen in one line (`handoff-spec.md`,
   `card-update.md`).

Checks (unit tests): the spec carries a drawing as an image with title, line and labels; a way
not picked is absent; the card text names the exploration and its folder; the picture is kept
in the exploration; a failed render leaves the labels and says so; skill and guide wording
tests where the repository has them.

## Reach

- `cardSpec` (card.ts) is used by `cardWriter` at hand-off only; `drawingsSpec` is also
  what the spec-writer fallback never calls.
- `Photograph` (usage-pictures.ts) has other users: the usage log and prototype looks; the
  new option is optional.
- `Cards` gets one optional member (`pictureLink`), set by the GitHub board.
- The skills are installed copies in each factory: the upgrade brings the changed guides.

## Decisions

- Only drawings of the `html` form are rendered: the other forms (screen, storyboard,
  rules…) are fully carried by `drawingWords`, and a diagram is Mermaid, which GitHub draws.
- A GitHub card's image links to `blob/HEAD/<path>?raw=true`; it shows once the exploration's
  folder is on the default branch (explorations are kept in git). The builder reads the file
  in the folder.

## Built

1. Pictures: `drawing-pictures.ts` (shown/agreed drawings, render with `playwrightPhotograph`,
   full page, 60 s limit, file named from the drawing), `drawingsSpec` in `card-pictures.ts`,
   `cardWriter` in `hand-off-now.ts`, `Cards.pictureLink` (GitHub: `github/picture-link.ts`),
   the card's "Explored in X-…" line in `hand-off-result.ts`.
2. Asking: `implement/unclear.md` (new), `factory/first-look.md`; `implement/checks.md` (moved out
   of SKILL.md for the size limit).
3. Check: `check-feature/drawings.md` (new), `proof.md` ("present but empty").
4. Guides: `handoff-spec.md`, `card-update.md`.
5. Docs: `docs/reference/features/agreed-reaches-builder.md`, `feature-check-proof.md`.

## Checked

- Unit tests: `drawing-pictures.test.ts` (8), `skills.test.ts` (9), the hand-off, card and drawing
  tests near it; tsc, eslint on the changed files, knip, docs check, size check clean.
- A real render with the factory's browser command of a page taller than the screen:
  `factory/runs/issue-641-drawing.png` (whole page, emoji and all).

## Not proven

- The card's page on GitHub showing the picture: the link is
  `blob/HEAD/<path>?raw=true`, which shows once the exploration's folder is on the default
  branch; not opened on GitHub here.
- A hand-off of a copy of X-32 end to end (needs the owner's board and a connected GitHub).
- Only drawings of the `html` form become pictures; the other forms stay words.
- The builder asking and the check refusing an empty part are skill wording, not code: they can
  only be seen in a later run.

## Later

- `npm run check:borders:server` reports 5 violations in `environment/check.ts` and
  `environment/open.ts` (not from this card).

## Refactor

Reviewed the diff against its callers (`cardWriter`, `drawingsSpec`, `githubCards`, the skills'
links). One small change: the options type shared by `drawn` and `pictureDrawings` is now one
`DrawingWork` type. No behaviour change; tests, tsc, eslint clean. Left as is: `shownDrawings`
and `agreedDrawings` (two uses each, different callers), the render's own timeout (the browser
command has none).

## Check (feature check, round 1)

How: in the running page, an exploration "X-7" (a made-up copy of the stage-line exploration, made in
the copy's own demo project: a picked way, a drawing without a way, one set aside, one turned down,
a plan card for the stage line) was handed off through Doodle in the chat (its only way; no direct
route), which made card #902. Doodle is a live AI, so it rewrote part of the board on the way.
The card's text, the kept pictures and the board were then looked at side by side.

### Proof

Not proven: promises 1, 4, 6 and 7.

1. **Promise:** At hand-off every drawing that shows what was agreed goes with the card as a picture, with its title and its labels as text under it.
   - **Did:** Picked Way A on the board, asked Doodle to hand it off; opened the card #902 text (`handoff.md`) and the two kept pictures.
   - **Saw:** Two pictures were kept (`pictures/drawing-1-….png`, `drawing-2-….png`), each under its title with "Labels in the drawing: …" under it. But the picture of Way A is not the drawing: the board draws the current step "Build" as a green rounded chip, the done step grey, the next ones dashed (the drawing says so in its own words: "the current one is green"); the picture shows "Build" in black on white, no green, no round chips, no dashed borders, in another font. The drawing's colours, radius and font come from its `tokens` (`var(--primary)`, `var(--border)` …) and from the board's base look, which the picture's page does not have.
     ![the board](factory/runs/issue-641-x7-after.png)
     ![the kept picture of Way A](factory/runs/issue-641-picture-way-a.png)
   - **Verdict:** Not proven: the picture of an agreed drawing loses the look that was agreed (the very thing the card is about).
2. **Promise:** Drawings of ways that were not picked stay out.
   - **Did:** The same hand-off: a drawing set aside and one turned down ("no") on the board; picking Way A removed the other ways (the board does that).
   - **Saw:** Neither the set-aside nor the turned-down drawing is on the card, in words or as a picture; only the diagram, the drawing without a way and Way A are.
   - **Verdict:** Proven: for what the board allows (a way not picked is removed by the pick; Doodle refuses to hand off before one is).
3. **Promise:** The card names its exploration and where to read it.
   - **Did:** Opened card #902 in the Factory page, scrolled to its end.
   - **Saw:** "Explored in X-7: read `factory/kobble/explorations/X-7/` (conversation.md, board.json, pictures/) when the card leaves something open."
     ![the card](factory/runs/issue-641-card-bottom.png)
   - **Verdict:** Proven.
4. **Promise:** The card's page on GitHub shows the picture.
   - **Did:** The copy's board is the local one, so `pictureLink` is not set; looked at the card in Kobble's Factory page instead.
   - **Saw:** The card text has the path `factory/kobble/explorations/X-7/pictures/…png` as the image; Kobble's own card view draws nothing for it (an empty gap under the drawing's title, and the Mermaid diagram as code). The GitHub link itself (`blob/HEAD/<path>?raw=true`) cannot be opened here.
   - **Verdict:** Not proven: needs a GitHub board with the exploration's folder on the default branch; the owner tries it on a real hand-off.
5. **Promise:** The hand-off explains each named part of a screen in one line.
   - **Did:** Read the card made by the hand-off.
   - **Saw:** "The stage line sits at the top of the Live tab as a row of chips", "The chips: one per step of the card, in order, each with the step's name", one line each for a done, the current and a coming step, and the tabs.
   - **Verdict:** Proven: with a live AI writing it, once; it is the explorer's wording, not code.
6. **Promise:** The builder looks in the exploration first and builds what it settles without asking; asks once, with a suggested answer, when it does not.
   - **Saw:** This is the builder's behaviour from `implement/unclear.md` and `factory/first-look.md`; the copy's installed skills do not have the change yet, and no setup in the running product shows a builder following it.
   - **Verdict:** Not proven: only a later run of a builder with the new skills shows it.
7. **Promise:** The check compares with the drawings, and a part that is there but empty is not proven.
   - **Saw:** Wording in `check-feature/drawings.md` and `proof.md`, not in the product. This check was made with the installed (old) copy of the skill.
   - **Verdict:** Not proven: only a later check with the new skill shows it.

### Change list

1. **The picture of a drawing must look as the board draws it** (promise 1; blocks done).
   - Where: `packages/server/src/extensions/explorations/drawing-pictures.ts` (`page()`), and the board's document in `packages/dashboard/src/extensions/explorations/board/drawing-frame.ts` (`frameDocument`: the base tokens `--bg --text --accent --line --radius --font`, the drawing's own `tokens`, the base style).
   - What: `drawn()` renders `page(html)` with no tokens and no base style, and drops `thing.drawing.tokens`. Give the picture the same document the board shows: one shared function (the dashboard and the server must not each keep a copy of the tokens and the base style; put it where both may import, the core's published API, and let the dashboard use it too), called with the drawing's tokens and `clickable` false. Put the drawing's tokens into the picture's file name hash too, or a picture kept by an earlier hand-off hides a changed look.
   - Evidence: steps above; `issue-641-picture-way-a.png` (black "Build", no chips) against the board's Way A (green rounded "Build", dashed next steps) in `issue-641-x7-after.png`. A drawing that uses only the base tokens (like X-6's basket drawing, `var(--line)`, `var(--accent)`) loses them the same way.
   - Test: a drawing with a token (`--primary:#2f6b3f`) and a `var(--primary)` fill, drawn by the real browser command: a pixel of the picture is green.
2. Small, with it: the card shows "title, labels", but the plan says "its title and one line on what it shows". Either the explorer's line under the title (a field the drawing already has for it: `caption`, now unused) or say in the run file that the title is that line.

### Noticed

- Kobble's own card panel shows no picture for an image in a card's text (an empty gap), and shows a Mermaid diagram as code. Only the GitHub page shows them. Not from this card.
- Promises 6 and 7 are wording in skills: no later round of this check can prove them in the running product either. The owner decides whether they count as proven by reading the skill text (as the unit tests do).
- Console on every page: React "<button> cannot be a descendant of <button>" from Sprocket's closed dock (`SprocketAsk` and its `Face`), before this card.

## Fix after the check (promise 1)

- The picture was made in a page of its own; it now uses the board's own document.
  `frameDocument` and the drawing's width (480) moved from the dashboard's `drawing-frame.ts` to
  the core (`packages/core/src/kobble/drawing-document.ts`, exported); the board's frame
  (`drawing-html.tsx`, `nodes.ts`) and `drawing-pictures.ts` both use it, so a drawing's tokens and
  the base look show in the picture. The picture is not clickable, is 480 wide, and its file name's
  hash follows the whole document, tokens included.
- Tests: `core/test/drawing-document.test.ts` (the frame tests moved there, plus tokens and width),
  `server/test/drawing-look.test.ts` (token colour and base look in the page the browser gets;
  another token is another file name). A real render with a token colour:
  `factory/runs/issue-641-token-drawing.png` (green "Build" chip, dashed next step).
- "Title and one line on what it shows": the title is the line, with the explorer's one line on
  each named part of the screen (the hand-off guides); code writes no line of its own, since
  nothing but an invention could. Said on the feature page.
- Later: the board scales a drawing wider than 480 down to fit; the picture clips it at 480.
- Promises 4, 6 and 7 are not build faults (GitHub page; skill wording): left to the owner.

## Result (feature check, round 2)

Round 1's change list (the picture lost the drawing's look) is made. What was built: at hand-off the
agreed drawings in HTML go with the card as pictures in the board's own look, the card names its
exploration, the builder looks in the exploration and asks when it does not settle a gap, the check
compares with the drawings and does not pass a part that is there but empty.

How to try it: open an exploration with a picked way and drawings, press Hand off (Doodle checks the
plan, then Hand off in its summary); open the card in Factory and the exploration's `pictures/` folder.

### Feature check limited

Needs the code host (a connected GitHub board). The card's page on GitHub showing the picture cannot be
reached in this copy (its board is the local one, with no `pictureLink`). The owner tries it by hand:
hand off an exploration with a drawing from a project on GitHub, push or merge the exploration's folder to
the default branch, open the card on GitHub: the picture shows under its title (`blob/HEAD/<path>?raw=true`).

### Proof

Not proven: promise 5.

1. **Promise:** Every drawing that shows what was agreed goes with the card as a picture, with its title and its labels as text under it.
   - **Did:** Made a copy of the stage-line exploration (X-7: a picked Way A, a drawing without a way, a drawing set aside, one turned down, a diagram; the drawing's own tokens: green primary, round chips, serif font). Pressed Hand off; answered Doodle's question; pressed Hand off in its summary (card #902). Opened `handoff.md` and the kept picture.
   - **Saw:** Under "The stage line when the builder works differently" and "Way A: Chips in a row" there is an image each, then "Labels in the drawing: Live | Plan ✓ | Build | Check | Review | …". The picture of Way A has the look of the board's drawing: "Build" in a green rounded chip, "Plan ✓" grey, "Check" and "Review" with dashed borders, the serif font.
     ![the board](factory/runs/issue-641-r2-x7-board.png)
     ![the kept picture of Way A](factory/runs/issue-641-r2-picture-way-a.png)
   - **Verdict:** Proven: the picture is the drawing as the team saw it (round 1's finding is fixed). The title is the line; the explorer's lines on each part are in the plan lines (see 4).
2. **Promise:** Drawings of ways that were not picked stay out.
   - **Did:** The same hand-off, with a drawing set aside and one turned down.
   - **Saw:** Neither is on the card, in words or as a picture; only the diagram, the drawing without a way and Way A are.
   - **Verdict:** Proven.
3. **Promise:** The card names its exploration and where to read it.
   - **Did:** Opened card #902 in the Factory page, scrolled to its end.
   - **Saw:** "Explored in X-7: read `factory/kobble/explorations/X-7/` (conversation.md, board.json, pictures/) when the card leaves something open."
     ![the card end](factory/runs/issue-641-r2-card-bottom.png)
   - **Verdict:** Proven.
4. **Promise:** The hand-off explains each named part of a screen in one line.
   - **Did:** Read card #902 made by the hand-off.
   - **Saw:** "The stage line is chips in a row: one chip per step, in order (Plan, Build, Check, Review)", "The chips' states: the current step's chip is green, the next ones have a dashed outline, a done step has a ✓ after its name".
   - **Verdict:** Proven (a live AI writes it; once).
5. **Promise:** The card's page on GitHub shows the picture.
   - **Did:** The copy's board is the local one; looked at the card in Kobble's Factory page.
   - **Saw:** The card text holds the image with its path; Kobble's own card panel draws no image (an empty gap), as before this card. The GitHub link cannot be opened here.
   - **Verdict:** Not proven: needs a GitHub board; the owner tries it (see "Feature check limited").
6. **Promise:** A drawing taller than the screen is in the picture whole.
   - **Did:** Handed off a made-up exploration (X-8) with a drawing of 30 rows (card #903).
   - **Saw:** The kept picture is 480 × 1465 and ends with "END OF THE DRAWING".
     ![the tall picture](factory/runs/issue-641-r2-tall-picture.png)
   - **Verdict:** Proven.
7. **Promise:** The builder looks in the exploration first and builds what it settles without asking; asks once, with a suggested answer, when it does not.
   - **Did:** No running product shows a builder. Gave two fresh agents the new guides (`implement`, `factory/first-look`, `asking`) and a made-up card "the stage line" with its exploration: A, where the conversation and drawing explain it; B, where they say nothing.
   - **Mocked:** a stand-in for the builder: a fresh agent reading the same guides, text only, no code, `build nothing` asked.
   - **Saw:** A read the exploration, built from it, asked nothing and wrote what it settled in the run file. B read it, found nothing, wrote a question with three answers and a suggested one (A), built nothing, `STATUS: blocked`.
   - **Verdict:** Proven as far as the wording leads a reader; a real builder run may differ.
8. **Promise:** The check compares with the drawings, and a part that is there but empty is not proven.
   - **Did:** Gave a fresh agent the new `check-feature` guides, the same card and exploration, and "a box labelled Stage line, nothing inside, no console errors".
   - **Mocked:** a stand-in for the checker, text only.
   - **Saw:** It compared with the drawing, gave "Not proven" for all three promises ("an empty frame with a label … is not proof") and ended `STATUS: back`.
   - **Verdict:** Proven as far as the wording leads a reader.

### Journeys

- A person hands off an exploration with a picked way and several kinds of drawings → card #902 (1–4).
- A person hands off an exploration whose drawing is very tall → card #903 (6).
- A person opens the Board gallery (X-6) after the board's frame moved to the shared document → the drawings still draw, no console errors (`factory/runs/issue-641-r2-x6-board.png`).
- A person looks at the card in the Factory page → text, decisions, diagram, the exploration line (3).
- Reload in the middle and cancel: not applicable beyond the hand-off asking again after a change (Doodle did, once).

### Later

- A short drawing's picture is 800 high: the page is as tall as the screen, so a drawing of 100 px has about 700 px of white under it on the card. Cropping to the drawing's height would be better (`drawing-pictures.ts`, the `SIZE` and the full-page option).
- The picture clips a drawing wider than 480 (already noted).
- Kobble's own card panel draws no image and shows Mermaid as code (before this card).
- Console, every page: React "<button> cannot be a descendant of <button>" from Sprocket's dock (before this card).
- The demo copy's explorations X-7 and X-8 and cards #902, #903 are made-up check data in the copy's own demo project, not in the repository.

## Knowledge base (record learnings)

- New lessons page `docs/reference/lessons/agreed-reaches-the-builder.md` (listed in the lessons index): the
  picture is made in the board's own document, check it side by side with the board, a short drawing's
  picture is tall, skill wording is proven only as far as it leads a reader, what the code host shows is not
  Kobble's, a general fallback names its case.
- New row in the features index for `agreed-reaches-builder.md` (the page itself was written with the build).
- Nothing for the design guide, the decisions or a kit; no lesson marked for the core (this is the core).
