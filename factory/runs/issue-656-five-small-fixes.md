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

## Result

### What was built

Five small fixes: a card on a board with no events follows the builder to Building and Review by itself; Kobble's card view shows the pictures in a card's text, says so when one can't be found and draws a Mermaid diagram; the picture of a drawing ends where the drawing ends (wider ones are scaled to 480); the demo project has the skills and guides, so a card built there reaches Review; the Sprocket bar has no button inside a button.

### How to try it

Open the demo project's Factory page (`http://127.0.0.1:20298/build`). Make a one-line card with the command in `product.json` (`realAi.how`), move it to Ready and switch Bolt on: the card leaves To do, shows each step in its chip and ends in Review, with no press. For the card view, put a card with `![x](factory/kobble/explorations/X-6/pictures/<file>.png)` lines and a ` ```mermaid ` block in its text (press "Read it again" once after making a card with the command) and open it. Sprocket's bar is at the bottom of every page.

### Proof

It works as intended: all 5 promises proven.

1. **Promise:** A card moves from To do to Building by itself on the demo project's board (no code host), with its step in the chip, and to Review, with no press of "Read it again".
   - **Did:** Made card #906 "Add an opening line to the README" in the demo project (Ready, the other To do cards in Backlog), opened the Factory page, switched Bolt on and did nothing else; read the card on the page every 3 seconds (the real builder; an earlier card, #904, went the same way).
   - **Saw:** The card went To do (chip "Building", "Now: Step: Take the card") at 3 s, Building with "Sync with main" at 6 s, "Implement" at 9 s, "Refactor" at 36 s, "Check the feature" at 45 s, "Record learnings" at 96 s, "Run the checks" at 114 s, then Review at 120 s; the chip and the line "Now: …" changed each time. No reload and no "Read it again" in between.
     ![Implement](factory/runs/issue-656-check-building-1.png)
     ![Review](factory/runs/issue-656-check-review.png)
   - **Verdict:** Proven: column, step in the chip and the line follow the builder with no press.
2. **Promise:** Kobble's card view shows the pictures in a card's text, draws a Mermaid diagram instead of its code, and a picture that can't be found says so in a few words.
   - **Did:** Made card #905 with a short, a tall and a wide picture kept under an exploration's pictures folder, a picture that does not exist, a picture outside the factory's folder, a Mermaid block and a TypeScript block; opened it in the panel at 1280 and at 390 wide.
   - **Saw:** The three pictures show (418 wide, 108, 1297 and 62 high in the panel); the missing one and the one outside the folder each say "This picture can't be found."; the Mermaid block is drawn as boxes Signal → Card → Review and the TypeScript block stays code. At 390 wide the page is 390 wide (no sideways scroll), the pictures 348. The failed request of the missing picture shows as one 409 in the console, as for any missing picture. The exploration's board (it uses the moved diagram code) still draws its diagram.
     ![Pictures](factory/runs/issue-656-check-card-text.png)
     ![Missing picture and diagram](factory/runs/issue-656-check-card-text-3.png)
     ![Phone](factory/runs/issue-656-check-card-phone-diagram.png)
     ![Exploration](factory/runs/issue-656-check-exploration.png)
   - **Verdict:** Proven: pictures, the "can't be found" words and the diagram are on screen on both widths.
3. **Promise:** The picture of a short drawing ends where the drawing ends; a tall one stays whole; one wider than 480 is scaled down, not cut off.
   - **Did:** Made the pictures with the product's own code for them (`pictureDrawings` with the real browser) from a 100 px, a 1,465 px and a 960 px wide drawing, and opened each one, then showed them in card #905.
   - **Saw:** 480×124 (100 plus the 12 px frame; no white below), 480×1489 (text at the top and "the very bottom" both there), 480×71 (both "LEFT edge" and "RIGHT edge at 960" there, scaled to half).
     ![Short](factory/runs/issue-656-check-picture-short.png)
     ![Tall](factory/runs/issue-656-check-picture-tall.png)
     ![Wide](factory/runs/issue-656-check-picture-wide.png)
   - **Mocked:** The three drawings are made up and the pictures are made by a small helper script that calls the product's own function, since no hand-off was run; the drawing code is the real one.
   - **Verdict:** Proven: each picture's size and content as the card says.
4. **Promise:** A card built in the demo project can reach Review (it has the skills and guides).
   - **Did:** Cards #904 and #906 built by the real builder in the demo project, on the Factory page.
   - **Saw:** Both ended in Review with "Checks passed" and a Pull request chip, not Stuck; #904's panel says "Ready for your review" and "What was proven: It works as intended: its one promise is proven." The demo folder has `.claude/skills/factory/board.md`, in its first commit.
     ![The card in Review](factory/runs/issue-656-check-card-904.png)
   - **Verdict:** Proven: the card followed the guide to Review.
5. **Promise:** No button inside a button: the console has no button error on Home, Factory and an exploration, and Sprocket's bar and "Meet Sprocket and the team" both still work by mouse and keyboard.
   - **Did:** Loaded Home, Factory and the Board gallery exploration and read the console after each; clicked the face; focused the face, pressed Tab (it goes to the Ask pill) and Enter.
   - **Saw:** No console errors or warnings on all three; no `button` inside a `button`. The face opens "Your kobolds"; Enter on the Ask pill opens Sprocket's chat.
     ![The face opens the team](factory/runs/issue-656-check-face-team.png)
     ![Ask opens the chat](factory/runs/issue-656-check-ask-enter.png)
   - **Verdict:** Proven: both buttons work and the console is free of the error.

### Journeys

1. **A person wants the builder to take a card with no press.** Steps: made card #906, opened Factory, switched Bolt on, waited. Happened: as in promise 1; no console errors. The builder was switched off again afterwards.
2. **A person wants to read a card with pictures.** Steps: opened #905 from the To do column. Happened: as in promise 2; one expected 409 for the missing picture.
3. **A person wants to see a drawing's picture on a card.** Steps: as in promise 3. Happened: right sizes, nothing cut off.
4. **A person wants to ask Sprocket or meet the team.** Steps: Home, face, Escape, Ask pill by keyboard. Happened: both open.
5. **In reach, not in the card:** the exploration board (it draws its diagram with the code that moved to `lib/`): opened the Board gallery, the diagram at the bottom draws, no console errors. Not compared with main side by side (no screenshot of main; the board looks as in the builder's gallery).

### Later

- A card the owner's command wrote into the board's files (not the page's builder) is shown only after "Read it again", as any change from outside; opening `/build?card=<number>` on such a card directly does not open it (the builder noted this too).
- The page logs the missing picture's 409 as a console error; the screen says it in words, so left.

### Fixed while checking

Nothing.

## Knowledge base

Recorded: the features' pages (live steps, agreed-reaches-builder, environment, Sprocket's window), the dashboard's blueprint and three lessons pages in the build; in this step, two lines in the lesson page for what the agreed work brings to the builder (the picture's real size, and a file given from a folder is checked by its real place, with the `..shot.png` case the refactor found). Nothing for the design guide: the card view's picture and diagram use the existing look.
