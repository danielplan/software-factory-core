# Cards in Building show the builder's status, from any computer (card #445)

## Request

[Card #445](https://github.com/danielplan/software-factory-core/issues/445),
agreed plan on the card. Every card in Building shows one status sign (what
the builder is doing, whether it asks, is paused, held, stuck, or has gone
quiet) and where it is built, the same on every computer on the board.

## Plan and what was built

- **Status comment** (`builder/build-status.ts`, `builder/status-keeper.ts`):
  one comment per card, edited in place through the new optional
  `Cards.keepComment` (GitHub: `github/kept-comments.ts`, GraphQL
  `updateIssueComment`, the comment's id kept after the first lookup).
  Written at each step change (`Jobs.walk`), at each further session of
  Implement (2/3, 3/3) and every 10 minutes (`SIGN_EVERY_MS`) while a job
  works. A failed write is reported and never stops the build.
- **The sign** (`builder/build-sign.ts`): from the card's thread alone
  (held, paused, asks, stuck) plus the step: this factory's own job when
  built here, the status comment (the one whose `builder` is the claim's)
  when built elsewhere; no sign for 30 minutes (`NO_SIGN_AFTER_MS`) shows
  "No sign". `BuildSigns` keeps the cards in In progress as last read;
  `BoardWork.view()` puts `sign` on each card, `factoryView` keeps it only
  in the Building column.
- **Status comments are not conversation**: `snapshot.ts` takes them out of
  the thread (and keeps them as `statuses`); the card's page and the owner's
  controls use `withoutStatus`.
- **Computer name** (core `agents/computer-name.ts`): Settings group "This
  computer" (`FACTORY_COMPUTER_NAME`, in `settings/factory.env`), else the
  host name tidied.
- **Page**: `status-sign.tsx` and `sign-look.ts` (words in en/it/de under
  `factory.sign`); the sign replaces the "Building" badge and the built-by
  line on the card (built-by stays for a server that sends no sign).
- **Docs**: new page `reference/features/building-status.md` (the Factory
  page is far over its size limit), decision 0076.

## Decisions made on the way (cheap to change)

- A card built on **another** computer is read again on every board read
  (`KeptDetails`), instead of trusting its change time: an edited comment
  may not move the issue's `updatedAt`. Cards built here and all other
  cards keep using the cache, so the extra reads are one per such card.
- With both lanes off, the board read still reads the cards in In progress
  (`BuildSigns.watch`) so a computer that only watches shows the signs.
- The status comment names its builder (the factory's id), so the card
  shows the status of the factory that took it, also after the card was
  built on two computers in turn.
- A card in Building whose builder is on this computer but has no job
  running (switched off, waiting for a place) shows "Building" without a
  step.
- To get under the lint limits some code moved out of big files:
  `give-up.ts` and `why-failed.ts` from `jobs.ts`, `kept-comments.ts` from
  the GitHub cards. `packages/core/src/index.ts` was already over the
  300-line lint limit on main (304); the usage settings are now exported
  with `export *` (three more constants become public: `USAGE_KEY`,
  `USAGE_FOLDER_KEY`, `UPDATE_KEY`), which brings it under.
- No migration: nothing in a company's files changes; the computer name is
  optional.

## Tests

- `server/test/build-sign.test.ts`: every state, here and elsewhere, "No
  sign" at 30 minutes, an older factory's start as the last sign.
- `server/test/build-status-shared.test.ts`: two builders on one board (B
  shows A's step after its next read), one comment edited and never
  duplicated, 30 minutes of silence and its return, failed write, no name
  no write, the sign only in Building.
- `server/test/github-keep-comment.test.ts`: edit in place, one lookup.
- `dashboard/test/sign-look.test.ts`: words, tints, where, in every language.
- `core/test/computer-name.test.ts`.

Not tried: the sign in a browser (no second computer here); a real GitHub
edit (the CLI is a stand-in).

## Later

- The card's panel could show the sign too (only the board's card does).
- "Take it over" and stopping another computer's builder (out of this card).
- Flaky here: `builder-github.test.ts` "the checks run through the system's
  shell" waits on the shared checks turn while other copies run their checks.

## Refactor review

Reviewed the whole diff against the plan and its callers (status keeper →
jobs → board work → sign → factory view → page). Responsibilities are
clean: the comment's format, the keeper that writes it, the pure sign rules
and the page's words each sit in a file of their own. Small changes made:

- `snapshot.ts` decided "built elsewhere" with its own claim parsing; it now
  uses `takenByAnother` (claim.ts), the rule the rest of the builder uses.
- `stepWords` is no longer exported (only the comment's own line uses it).
- Undid two unrelated formatting changes my earlier prettier runs made
  (`chat-ask.test.ts`, and the features index table, whose row is now as wide
  as its neighbours so the table is not re-aligned).

Nothing else worth changing: `BuildSigns` and `StatusKeeper` each have one
caller path; no library covers editing a GitHub comment beyond the CLI
already used. Rechecked: type check, lint of the builder folder, 46 tests.

## Result (feature check)

Checked by someone who did not build it, in the running product: this copy's
server (on a demo project) and page (Vite), with the Factory board's data
(`/api/kobble/factory`) replaced in the browser by made-up cards, one for each
sign, since the demo project has no GitHub board and there is no second
computer here.

What holds up:

- Every card in Building starts with its sign (dot + words) and, under it,
  where it is built; To do and Review cards have none. All six signs read in
  words, not only in colour, in their tints.
- Built elsewhere: "Michele's Mac · SebastianoDruda"; a very long computer
  name and account are cut with "…" and the card keeps its shape; the whole
  sentence is on hover.
- A card from a server that sends no sign still shows the account line as
  before.
- At a phone's width the signs fit in the cards.
- The server and page tests of the card pass (build-sign, build-status-shared,
  github-keep-comment, computer-name, sign-look: 29 tests); type check of the
  page is clean.

![The board with every sign](factory/runs/issue-445-board-signs.png)
![The rest of Building: held, stuck, no sign, older server](factory/runs/issue-445-board-signs-more.png)
![At a phone's width](factory/runs/issue-445-board-signs-phone.png)

### Fixed while checking

- The hover sentence read "Building on This computer" (and in German "auf
  Dieser Computer"): the label's capital and case were put into a sentence.
  It now says "this computer" / "diesem Computer" / "questo computer"
  (`hereInSentence` in the three catalogues, used in `sign-look.ts`, tested).

### Not checked

- The sign with data from a real board and a second computer, and a real
  GitHub comment edit: only through the tests' stand-ins (the plan's two-builder
  test passes). To try: run the factory on two computers on one board; a card
  taken on one shows its step on the other after its next board read.
- The Italian and German signs in the browser (their words are in the page's
  language test).

### Later

- A card built on another computer is read again from GitHub on every board
  read (one extra read per such card; the plan said no extra reads). It is
  noted above as a decision and is cheap to change if the shared budget
  suffers.
- The two console errors on the Factory page ("button cannot be a
  descendant of button") come from the Sprocket dock's face, not from this card.

## Knowledge base

New lessons page `docs/reference/lessons/reading-the-board.md` (comments
that are not notes, the cache and edited comments, one status per builder),
a lint-limits lesson in `working-on-the-core.md`; the feature page and
decision 0076 came with the build.

## Bringing main in

The merge clashed only in the knowledge base's lists. Both sides' rows are
kept (features index, lessons index, decisions index). Main took decision
0075 for another card, so this card's decision is now 0076 (file, index and
every link). Main also moved the builder's lessons to their own page
(`the-builder-and-its-checks.md`); the lesson this card added about the lint
limits stays in `working-on-the-core.md`. The code merged without clashes:
type check, lint of the builder folder and 78 tests near it pass.
