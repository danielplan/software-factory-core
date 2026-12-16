# Five small fixes from trying Kobble for real

Card [#656](https://github.com/danielplan/software-factory-core/issues/656).

## Plan

(The card's agreed plan.)

1. A card moves to Building by itself on a board with no events.
2. Kobble's own card view shows the pictures in a card's text and draws a Mermaid diagram.
3. The picture of a short drawing ends where the drawing ends; a wider one is scaled to fit.
4. A card built in the demo project can reach Review (the skills and guides are installed).
5. No button inside a button (Sprocket's Ask bar and its face).

## Reach

- 1: `builder/board-work.ts` (`begin` passes `onStep`), `builder/jobs.ts` (`run` takes `{ onPause, onStep }`, called at each step of the line), `builder/running.ts` (`freePlace` takes the running map and the lane, to keep `board-work.ts` under the size limit). Every board kind: the reading also happens on GitHub boards, where it joins the readings the live events already cause (readings coalesce).
- 2: `components/markdown.tsx` (`pictures` option; used by the card panel's "What it asks for" and its plan only), new `components/markdown-pictures.tsx`, `lib/card-picture.ts`, `lib/diagram.ts` (moved from `extensions/explorations/board/`, since two areas share it: the explorations' boards, spec and expert preview, and the card panel), words `words.pictureMissing`, `diagramProblem`, `diagram` in en/it/de; server `extensions/factory/card-picture.ts` and the route `GET /api/kobble/factory/picture`.
- 3: core `kobble/drawing-document.ts` (`pictureDocument`, `PICTURE_FIT`; `frameDocument` for the board's frame is unchanged), server `extensions/explorations/drawing-pictures.ts` (window `480,1`; the file's hash follows the size and the script, so pictures kept before are drawn again once). Reaches the hand-off's pictures on cards (GitHub and local).
- 4: `scripts/make-environment.ts` (`installSkills` before the first commit). Reaches the demo server, the demo's portal project and `npm run acme`; not the tests' environment (`makeEnvironment` is unchanged).
- 5: `components/layout/sprocket-dock.tsx` (`SprocketAsk`); `Face` unchanged. Only the Ask pill (`SprocketBar` already had them side by side).
- Docs: `features/live-steps.md`, `features/agreed-reaches-builder.md`, `features/environment.md`, `features/sprocket-window.md`, the dashboard's `BLUEPRINT.md`, three lessons pages.
- No migration: no file or setting a company writes changes. The core's `index.ts` exports gain `pictureDocument` and `PICTURE_FIT` (additive).

## Tried first

On this copy's own demo project (`build-3-demo-server`, port 20299): before the change a card made with `card new` and taken by the builder stayed in To do with the chip until "Read it again" (the card's own account); the five problems are in the card's text and the code showed each (`Markdown` has `disallowedElements={["img"]}`, `SIZE` was `…,800`, `make-environment.ts` had no skills, the face button sat inside the Ask button).

## What was built, in order

1. Test then fix of the button nesting: `SprocketAsk` is a `div` with the face button and the ask button side by side. Console on Home, Factory and an exploration: no errors; the face opens "Your kobolds" by mouse, Tab goes from the face to the Ask button and Enter opens the chat.
2. The picture size: `core/test/drawing-document.test.ts` and `server/test/drawing-pictures.test.ts`; real pictures taken with the factory's command: 100 px drawing → 480×100, tall drawing → 480×1465, 960 px wide drawing → 480×61 (scaled), see ![short](issue-656-picture-short.png) ![wide](issue-656-picture-wide.png).
3. The demo skills: `server/test/make-environment-script.test.ts` runs the script and checks `.claude/skills` and `.agents/skills` are in the first commit.
4. The board follows the builder: `server/test/builder-board-follows.test.ts` (the card is seen in `doing` with a step while the job runs, with no press).
5. The card view: `server/test/card-picture-route.test.ts` (only a picture under the factory's folder, not `..`, not an absolute path, not a link out of it) and `dashboard/test/card-picture-src.test.ts`.

## Checks (in the browser, real builder)

- Demo project, builder switched on on the page, a one-line card (#55 "Add a closing line to the README") in To do: it moved to Building with the chip "Run the checks" and "Now: Step: Run the checks" on its own, then to Review with no press and no Stuck: ![building](issue-656-building.png) ![review](issue-656-review.png). The builder found `board.md`, committed on `factory/issue-55` in the demo's copy, and the check wrote its Proof. Switched off afterwards, the server stopped by its process id. Made in the demo project: cards #54 (the picture card below) and #55; the demo's other To do cards were moved to Backlog so the builder took mine alone.
- Card #54 with a short, a tall and a wide picture, a missing picture, a path outside the factory's folder, a Mermaid block and a TypeScript block, in the panel (![the panel](issue-656-card-text.png) ![further down](issue-656-card-text-2.png)) and at 390 px wide (![phone](issue-656-card-text-phone.png) ![diagram on a phone](issue-656-card-diagram-phone.png), no sideways scroll: the panel and the diagram are 390 and 350 wide). The missing picture says "This picture can't be found." (the browser also logs the failed request, a 409 from the factory, as for any missing picture).
- Sprocket's bar: ![home](issue-656-home.png) ![the face opens the team](issue-656-face-opens-team.png).

## Refactor

Reviewed the whole diff against the card and its callers: the build line's step call, the picture's document and size, the card view's pictures, the demo script and Sprocket's bar.

- Kept as built: `Jobs.run`'s two callbacks are one object (the lint rule allows five parameters); `freePlace` takes the map so the board work file stays under the size limit; the Mermaid drawing lives in `lib/` because two areas now use it and the dashboard's rule says an extension never imports another; the card view's `pictures` is an option of `Markdown`, so no other text (comments, chips) shows a picture. `onStep` calls `refresh()` as the file's other triggers do (one reading at a time, a second asked while reading reads once more), so a step adds no polling and no pile of readings.
- Changed (no new behaviour): `pictureOfFactory` refused a picture whose file name begins with two dots (`..shot.png`) inside the factory's folder, because it tested the path's start for `..`; it now tests for the parent folder itself (`..` or `../`). Test added (`card-picture-route.test.ts`). `CardPicture` is exported where it is declared.
- Left, on purpose: `CardDiagram`'s fallback `<pre>` repeats the class list of `Code` in `markdown.tsx`; sharing it would make the two files import each other, for one line.

Checks after: the picture route's tests (5), lint on the three files, type check.

## Not seen / Later

- The picture of GitHub's card page (the `?raw=true` link) is GitHub's, not tried here (a copy's board is the local one).
- The picture is taken by `npx playwright@1.57.0` with the computer's Chrome; the 1-pixel window was tried only with Chrome here.
- Opening `/build?card=<number>` straight on a card the page has not read yet does not open it (it needs one reading first); noticed, not changed.
- The disk of this computer was full for a moment during the run (749 MB free); the run's own scratch files were removed.
