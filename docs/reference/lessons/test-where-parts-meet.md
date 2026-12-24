# Test where the parts meet

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: where must a test run so that a value handed from one part to another is really tested?

- **Parts that pass alone can fail together.** Sketches were refused in every
  product with a quoted font ([card 514](../../../runs/issue-514-sketches-with-quoted-fonts.md)):
  the reader of the look and the board's rule each had tests with made-up
  values. Keep: a change that hands a value from one part to another gets one
  test that goes all the way through in the real environment
  ([decision 0083](../../decisions/0083-every-factory-tests-in-a-real-environment-it-keeps-working.md)),
  with only the AI and GitHub faked.
- **A hand-made input on the reading side hides what the writer sends.** The
  page's tests gave it an `ask` of their own, the server's tests stopped at the
  comment, and both stayed green while the question was dropped between them.
  Keep: take what the real writer wrote through to what the page shows, as
  `packages/dashboard/test/stuck-questions.test.ts` does (a page test may
  import the server's writers)
  ([card 879](../../../factory/runs/issue-879-stuck-box-whole-question.md)).
- **Two readers of one file need one rule.** The fix of 514 covered the look
  the page shows; the tokens a drawing borrows (core's `designTokens`) kept the
  quote marks, and the first test in the environment found it. A theme file
  the kit's starter writes (`src/theme.css`) was not looked for at all. Keep:
  whatever reads a product's files is tried on a real product of its kit.
- **A part that starts by itself takes your test's turns.** The builder in the
  environment took a To do card and the AI's reply a test had queued. Keep:
  the environment starts with the builder off; a test that wants it starts it.
- **The environment is data too.** A card that adds a record shape, a setting
  or a file updates Acme in the same card; tests that counted Acme's records
  (signals, cards) move with it.
- **Every product of the environment must start on any computer.** Orders
  started with its kit's real command, which waits for a database: on a
  computer with no Docker it stayed "Starting" for ever and the Shop behind it
  waited too. Acme's `orders/product.json` starts `pretend-orders.mjs` (`/health`
  and the world's tables, no packages), and `environment-orders.test.ts`
  starts it with the real launcher ([card 516](../../../runs/issue-516-real-environment.md)).
  Keep: a product of the environment starts without what only a developer's
  computer has, and a test starts it the way the System page does.
- **The environment is made next to its project, and so is what it leaves.**
  A second `npm run acme` found the prototypes' and builder's copies of the
  first run and showed "It started, but did not say where". `make-environment.ts`
  removes them with the project. Keep: whatever a start makes next to a
  project, a new start removes with it.
- **One way to make the demo.** The demo server and its stand-in board once made
  their own project and board file; they now start from `make-environment.ts`
  and only add their paused cards. Keep: no second copy of how the demo is made.
  The one exception is the prototype start (`scripts/kobble-prototype.mjs`),
  which runs from the project's folder in a copy of any age: a copy cut before
  `make-environment.ts` existed has none, and the start made it stop with
  "Cannot find module" until it learned the older way (the copy's
  `examples/acme` copied). Keep: a command the project keeps may use only what
  every copy has, or must fall back
  ([card 520](../../../runs/issue-520-keep-the-prototype-setup-working.md)).
- **A recording is only real when a real run made it.** The first one
  (`recorded/doodle-draws-the-basket.json`) is written from the tool's shape and
  says `"origin": "shape"`; `npm run record` makes real ones. Mark what is not
  recorded.
- **Environment code names a record only through its owner.** `record-owners.test.ts`
  fails when code outside the owning extension names "cards" or "explorations"
  in a store call, so the environment asks small helpers of the local and
  explorations extensions (`stages-filled.ts`, `prototype-branches.ts`).
- **A stand-in tool must check its arguments.** The Whisper test's fake
  `run` read `args[args.indexOf("-of") + 1]`; for ffmpeg, which has no `-of`,
  that was `-y`, and every run left a `-y.txt` in the working folder, which
  then slipped into a commit. Keep: a stand-in acts only on the call it stands
  in for, and the test run is followed by `git status`
  ([card 535](../../../runs/issue-535-one-page-per-stage.md)).
- **A wrong helper name in the `finally` hangs the test run.** `inEnvironment`
  gives `close()`; a test that called `env.stop()` threw inside `finally`, the
  real server stayed open, and the run waited out the shell's ten minutes with
  no message. Keep: copy the shape of `environment-drawing.test.ts` (`read<T>`,
  `press`, `close`), and run a new environment test alone with a `timeout` of
  a few minutes, so a hang shows early
  ([card 690](../../../factory/runs/issue-690-chat-first.md)).
- **The pretend Claude takes a bare tag for a placeholder.** In a call's
  arguments it replaces `<word>` with a saved path, so a sketch written into
  a test loses its `<b>`. Keep: give the tags in such HTML an attribute.
- **A file a command writes can be there and still empty.** The shell makes it
  before it writes into it, so a test that waited for the file read nothing on
  a busy computer and passed alone. Keep: wait for what the command says after
  writing (here the run shown as running), not for the file
  ([card 677](../../../factory/runs/issue-677-checks-that-ran.md)).
- **A `product.json` field has several readers.** `alsoChecks` was read by the
  push hook and not by the builder, so a card on a shared package ran no check
  and said every check passed. A note's kind cannot say a check passed either.
  Keep: search every reader of the field, and every sentence and page word
  that claims the result
  ([card 677](../../../factory/runs/issue-677-checks-that-ran.md)).
- **A sign that says "here" may only mean "nobody else is named".** A card
  with no start that still holds it (never started, asking, given up) reads as
  this computer's, so a card another computer asked about said "On this
  computer", and tests of freshly started cards stayed green. Keep: say where
  a card is from its last start (`startedOn`) or from this computer's own job,
  and test a fact read from a card also with a note after the start
  ([card 894](../../../factory/runs/issue-894-where-a-card-is-built.md)).
