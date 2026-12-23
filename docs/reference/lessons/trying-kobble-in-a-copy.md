# Lessons: trying Kobble in a factory copy

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: how does a build session look at Kobble's own page in its copy, and which traps did that show?

- **The copy's server serves the page it was last built with.** Kobble's
  server (`packages/server/product.json`, port 4300, started by
  `scripts/kobble-demo-server.mjs` on a fresh copy of `examples/acme`) serves
  the dashboard's `dist/`, so run `npm run build` in `packages/dashboard`
  before opening it, or the screen shows old code. The page's dev server is
  `4301` (`packages/dashboard/vite.config.ts`), not 5173, and sends `/api` to 4300. The Doodle there is the real one
  ([trying the AI in a copy](trying-the-ai-in-a-copy.md)).
- **A server started in the background does survive between commands.** A
  check once wrote that a browser check cannot keep a server running inside
  one command. Starting it as `(node scripts/kobble-demo-server.mjs > log 2>&1
& echo $! > pid)`, waiting with `curl --retry-connrefused`, and stopping it
  by the saved process id at the end worked. Keep: look at the screen when
  the factory named no address, and stop only what you started
  ([card 467](../../../runs/issue-467-doodle-builds-the-prototype.md)).
- **The demo project has no app**, so a prototype made there ends with
  "could not get your app to start". That is the demo, not a defect; a
  running prototype under the situation switch needs a real project.
- **A piece that needs a running prototype can be looked at on its own.**
  Bigger needs an exploration with a live prototype, which the demo has none
  of. A throwaway second entry page (`harness.html` with a small `harness.tsx`
  that renders the real component, a plain responsive page in `public/`, and a
  vite config on a port of the copy's own) showed every size in the browser;
  the files were deleted before the commit, and the server stopped by its
  process id. Keep: use it for a piece with few inputs, and say in the run
  that a real prototype was not tried
  ([card 484](../../../runs/issue-484-prototypes-in-a-device-frame.md)).
- **A harness page's server can run past the command that starts it.**
  Started as `(nohup vite … > log 2>&1 & echo $! > pid)` with a port of the
  copy's own, it kept running for the browser calls that followed; it was
  stopped with `kill $(cat pid)` and its files removed before the commit. Keep
  the process id as soon as it starts
  ([card 486](../../../runs/issue-486-start-over-and-icons.md)).
- **Without a real Claude key, put made-up drawings on a demo board.** The
  demo project (`<copy>-demo-server/factory/kobble/explorations/X-n/board.json`)
  takes a `drawing` thing as the draw tool stores it (`form: "html"`, `way`); the page reads it on the next load, no restart. A board opened
  straight can look empty with one arrow: press Fit view first. The server
  takes `PORT` from the copy's own range (`FACTORY_PORT`). Keep: say in the
  run that these were made-up drawings, not what Doodle draws
  ([card 485](../../../runs/issue-485-sketches-you-can-understand.md)).
- **A board's width decides row or column, so try both.** Four made-up ways
  stand in one row on a wide window and in one column on a narrow one (1,600
  and 1,100 pixels wide, with the side panel open): resize the browser, and
  load the page again. An exploration is at `/explorations/<id>` (not
  `/explorations/<id>`), and a demo exploration with only an
  `exploration.json` takes a `board.json` of made-up things beside it. The
  server was started with `PORT=… nohup node scripts/kobble-demo-server.mjs &`
  in one command and stopped by its process id
  ([card 487](../../../runs/issue-487-explorations-open-up-then-narrow-down.md)).
- **The demo project can be made and started by hand on a port of your own.**
  `node --experimental-strip-types scripts/make-environment.ts ../<copy>-demo-server`
  makes it once; edit a board in it, then start the server on the folder with
  `--port <your port> --no-open` (`kobble-demo-server.mjs` would make it fresh
  again and wipe the board). The page of an exploration is `/explorations/X-1`.
  Stop it by the saved process id. A test that creates an exploration expects
  the next free id after the example's own (`examples/acme` holds X-1 to X-5
  now, and `explorations.test.ts` still expects X-4: that failure was there
  before card 530).
- **A state the demo cannot make is shown by patching the server's answer in
  the browser.** A hold for the new Kobble needs a card under way and an
  update, so the screenshot came from `scripts/kobble-prototype.mjs` (the
  demo project) with the browser's `page.route` changing the answer of
  `/api/kobble/factory` (match it with a regular expression: the page asks it
  with and without a query). The page lives at `/factory`, not `#factory`. The
  data shape stays covered by the server test; say in the run that the
  picture is patched. Stop the script by its process ids (its parent, the
  server and the page server)
  ([card 539](../../../runs/issue-539-build-page-hold-line.md)).
- **A run file and its pictures can be in different folders.** In Kobble's own
  repository a new run file and its pictures go in `factory/runs/`, older run
  files are still in `runs/`, and the factory reads a run file's Proof only
  from `factory/runs/` when that folder exists (`runsFolderOf`): a check that
  wrote it in `runs/` counted as having none (card #775). Code that
  looks for what a run file names reads both folders, and a picture is
  called missing only when it is in none of the places a link can point to
  (the copy's top folder, the factory folder, the pictures' folder). The
  feature check is told which of the builder's pictures are in its copy and
  which the run file names but are not there
  ([card 415](../../../runs/issue-415-check-finds-builders-screenshots.md)).
- **A copy has its own settings, never the owner's.** A copy makes its
  settings files from the project's examples (`.env.example`, `.env.sample`,
  `.env.template`); a product that ignores its `.env` and keeps no example
  leaves the copy without one, and a script that reads it fails on a login.
  The builder's session gets each product's `copyEnv` (its database name,
  ports and data folder) in its environment, and its prompt names the file a
  copy lacks. Because a copy made from an example always has the file, "no
  `.env` in the copy" is enough to say no example exists
  ([card 442](../../../factory/runs/issue-442-copy-settings.md)).
- **A running factory keeps the page it started with.** The server reads
  the dashboard's `dist/` once, when it starts (`PageFiles`), so a page
  built afterwards is not served, and an open page does not reload onto it,
  until the factory starts again. That is the point: an update replaces the
  files before the restart, and the old server must not serve the new page.
  Keep: after `npm run build` in `packages/dashboard`, start the copy's
  factory again before looking; a page built before the first start is
  still picked up. A test that changes the page's files writes them
  before `stage()` (its `pageFiles` argument), not after it
  ([card 561](../../../factory/runs/issue-561-update-page-and-server.md),
  [decision 0087](../../decisions/0087-the-factory-serves-the-page-it-started-with.md)).
- **The demo project has the factory's skills, and a card built there can reach
  Review.** `scripts/make-environment.ts` installs them before the first
  commit; a real builder took a one-line card from To do to Review in a few
  minutes ([card 656](../../../factory/runs/issue-656-five-small-fixes.md)).
  A card made with `card new` is not on the page until "Read it again" (it
  has no event); the builder's own moves are. The browser keeps the window
  size an earlier command set, so resize it before a screenshot.
