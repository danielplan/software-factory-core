# The Factory

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how do the Factory board and its builder work, from a card in To do to a pull request, and what happens when the builder is stuck?

## What it does

The Factory page (`/factory`) shows the agreed work on the team's board, as the
builder last read it, in four columns: To do, Building (the board's In
progress), Review and Done. A card in **To do** is the go-ahead: there is no
planning stage ([decision 0002](../../decisions/0002-no-planning-stage.md)).
The board's Backlog is not agreed work: its open cards are
[signals](signals.md), and so is an open card in no column once two reads in
a row find it so (a card just made is added to the board a
moment before its column is set; `builder/unplaced.ts`). The cards that wait
for a person show in the **Stuck** bar above the columns, and the keys the products need from the owner in **Needs
setup** (below). The builder is one small pill at the top: Bolt's face, his
name with what he does ("Building 1 card") and the switch, which answers at
once and holds the asked position until the board confirms it (4 seconds
at most); off, his face is faded with "zz" and it says "Cards in To do wait".
**Read it again** is an icon beside it.

The board is read again each time the factory reads it on GitHub, and the
page keeps the last board on screen while the next comes in: no blank
moment, no board removed and drawn again. Only what changed is drawn again:
a card or column with the same content stays as it is (its hover, its open
panel, no rise-in again). When a read fails the old board stays and a small
quiet note says so; it clears on the next good read.

**Planned** cards wait above To do until **Let in**: see
[planned cards](planned-cards.md).

A board card is quiet: its number, the type as a small icon, its title, and
a small chip only for a special case ([cards and their panel](factory-cards.md)).
The page's words follow the connected board: a board on GitHub (or Jira)
has **Open on GitHub** in the header and on each card's panel; a board kept
on this computer has none, since this page is the board
(`lib/board-place.ts`). Without a board the page says "No board is connected
yet" and leads to connecting one. Connecting a board takes effect at once:
the builder reads it as soon as both board.json and the company file name it
(`builder/connect-work.ts`), with no restart.

A card opens in a side panel with three tabs, Live, Card and Activity: [cards
and their panel](factory-cards.md).

A card's question is answered the same way in the panel and in the box above
the columns (`AskForm`): picking a suggested answer sends it at once (the
others dim until it is on the card), an own answer uses the box and Send. The
answer is posted on the card as if written on GitHub, and the question leaves
both. The box's head is one line (number,
title, **Open card**, which opens the panel).

Merging a card's work into main, by **Merge** or by itself once its checks
pass: [Merging](merging.md).

### How it builds

**How it builds**, at the head of Building, opens the build line in a large
dialog (`/factory/flow`): what the builder does to a card from To do to where
it ends, step by step, left to right in five phases (Prepare, Build, Verify,
Test, Hand over). An agent step is a blue circle, a runner step (the factory's
own code) a grey square. A fixer (Resolve conflicts, Fix the checks) sits
under the step it fixes; red dashed arrows say what a failure does (the one
back from Try it says broken), and a hand marks a step that can stop and ask.
**Can it be merged?** is a diamond; Review and Done are both drawn as ends,
and arrows go back from Open the pull request and Merge to All tests when the
code (or main) changed after the tests passed. With Auto-merge off the map
shows that every card goes to Review; the switch is on the decision step.

Tapping a step shows how it is made: what it does, the skill it follows with
each of its pages to read (the real files), the page it is pointed to, the
tools it has, where it goes, its limit, what Kobble does itself and the code
behind it. The steps are data the extensions declare (`flow` in their
declaration, core `flow-step.ts`, ordered by `flow.ts`): Factory's own
(`extensions/factory/flow-steps.ts`); Testing adds none, its personas are for
feedback. It is the line the builder walks on every card (below). **Failures,
last 10 runs** counts where the last runs failed or stopped, and a card's
panel links to **Run of #N**: its last run on the line, each step passed,
failed (with what it found) or on now. The builder keeps the runs step by step
next to its working copies (`build-runs.json`, the newest 30,
`builder/build-runs.ts`; `GET /api/kobble/factory/runs`).

## The builder

**Bolt**, the builder, works the cards in To do, up to five at once (Settings
› AI models, "Cards at once"), each in a copy of its own next to the project.
A card still marked `factory: hand-off not finished` waits in To do until
its hand-off finishes ([the hand-off](explorations.md#the-hand-off)).
Its notes on each card ("started", "review-ready", …) also tell how long it
was at work: Explorations estimates a hand-off from the last built cards
([the hand-off](explorations.md#the-hand-off)).

It walks the card's build line (the default one, or the team's line its
label chooses), the one "How it builds" shows, step by step
(`builder/walk.ts`, what each step does in `builder/build-line.ts` and `builder/try-step.ts`). Every
agent step is a turn of the same Claude Code conversation, told its short page
and the card ([what Kobble reads](card-page.md)), except Try it, which keeps a
conversation of its own (`conversation: "own"` on the step). Each new
conversation hears the go-ahead first (`goAhead` in `builder/prompts.ts`):
the card is the owner's approved request, changes it asks for to tests,
checks or git hooks included, reviewed in its pull request; when the
session refuses an action the card needs, the builder stops and asks on the
card instead of looking for a way around it.

It takes the card and syncs it with main, then goes through four steps:
**Build**, **All tests**, **Try it** and **Merge**. Each step, the team's own
lines and what is kept for a later job: [the build line](build-line.md).

The line as drawn (**How it builds**) is all the builder does: a step ends a
card only where an arrow goes, Review or Done, and a step that cannot go on
stops it in Backlog.

A step that asks, or rounds used up, stop the card (below). A step that
throws (the code host refuses, say) pauses it and is tried again
([something went wrong](stuck-and-paused-cards.md#something-went-wrong)); only
the third time does it wait in Backlog, stuck.
A card in Review changes only through **Ask for a change** in its panel:
the owner says what to change, the card goes back to To do, and the builder
walks the line again on the same branch (Build starts from the ask) and
updates the same pull request. Comments written on the pull request start
nothing (`POST /api/kobble/factory/change`).
When Claude's usage limit stops a job, the card says so and waits where it
is, no other card starts until the limit resets (the pause holds from the
moment the job stops, before its note is written), and the factory carries
on by itself then. A job that ended while the board was being read is not
taken again on that reading's word: the next reading sees its card as it
is. A card can be paused from its panel: [stuck and paused cards](stuck-and-paused-cards.md).
When GitHub answers late or fails for a moment, the build line tries again
and then pauses the card ten minutes, never stuck: [when GitHub
hiccups](github-hiccups.md).

The board is read every five minutes, and at once after the factory's own
actions. When the code host has live events (`live`), they come as they
happen (a few seconds apart make one reading), and the timed reading is
only the fallback, every fifteen minutes: GitHub's through
`gh webhook forward`, with no public address needed
(`packages/server/src/extensions/github/live.ts`). A card moved on a
personal account's board, whose moves GitHub does not send, shows with the
next reading.

Every factory on a computer asks GitHub as the same account, and they share
its hourly limits (5,000 GraphQL points, 5,000 REST questions, 30 searches a
minute), so a reading asks little. The board's items, with when each issue
last changed and what is left of the limit, come in one question (about two
points per hundred items); a card's text and comments are read again only
once it changed; the pull requests of all cards come from one listing, and
what was said on one is read again only once it changed. Who is signed in
is remembered for an hour, and the feedback board's search for five
minutes. One factory with about twenty cards at work and the builder busy
asks about 250 points and 50 REST questions an hour (idle: under 40 points),
so three or four factories run side by side well within the limits. When
less than a fifth is left, the timed readings come every thirty minutes
until the limit fills up again (signals and the factory's own actions
still read at once), and the board says so. When GitHub refuses for now,
the board waits until the limit opens again (GitHub's own word, or a
quarter of an hour) and says until when
(`packages/server/src/extensions/github/limit.ts`).

The builder keeps to its own cards: a card in In progress is its own only
when its start is the factory's last word on it; a card a person moved there
is left to them. A card's branch open in a copy that is not the factory's is
left to the person working there: the builder says so once, naming the
folder, and the card waits in Stuck (`packages/core/src/copies/free-branch.ts`).

Two factories may watch one board (the team's computer and the owner's).
A card is built by the one whose name is on its claim, a git ref on origin that
only one of them can make ([taking over a card](taking-over-a-card.md)); the
other leaves the card and writes nothing on it. The owner names itself in its
start (`<!-- software-factory:builder <id> -->`, the id kept in `builder-id`
beside its working copies), and no other factory resumes that card
(`packages/server/src/extensions/factory/builder/claim.ts`).
The factory that has the card assigns the account it runs as, so GitHub's
board shows who builds it, and takes it off again once the card leaves In
progress, so the assignees never pile up. Kobble's own board shows
it on each card in Building, from that start: the account's initials and
name, or "This computer" for this factory's own, with the whole sentence
on hover (`builder/who-builds.ts`, `factory/built-by.tsx`).

## The checks

How the checks run, one at a time and again after a fix, and what a refused
push says: [the builder's checks](factory-checks.md).

## Stuck cards

A card waits for a person only when there is something to decide or to grant,
the same thing failed three times or the sessions are used up: it shows in the
**Stuck** bar above the columns ([stuck cards](stuck-cards.md)).

## Keys a product needs

A product may need a key only its owner can get: the builder names it, builds
with a stand-in and carries on, and the key shows above the columns under
**Needs setup**: [keys a product needs](factory-keys.md).

## Where it lives

| Part              | Where                                                                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension     | `packages/server/src/extensions/factory/` (`index.ts`, `factory-view.ts`, `card-look.ts`)                                                                  |
| The builder       | `packages/server/src/extensions/factory/builder/`: `decide.ts` (the rules), `sessions.ts`, `checks.ts`, `branches.ts` (`publishBranch`), `step-tools.ts`   |
| The page          | `packages/dashboard/src/extensions/factory/` (`factory-page.tsx`, `stuck-bar.tsx`, `setup-keys.tsx`, `card-panel.tsx`, `card-history.tsx`, `card-view.ts`) |
| The agents' pages | `packages/skills/skills/build/`, `packages/skills/skills/try-it/`                                                                                          |
| The piece of work | `packages/core/src/work/work.ts`: a card's stage, checks and history                                                                                       |

## Checked and not checked

Checked by tests: the builder's rules (`builder.test.ts`, `board-rules.test.ts`),
branches and pushes through the hooks (`branches.test.ts`), sessions and the
usage limit, stuck cards and answers, the card look, the panel's status and
note lines (`card-view.test.ts`), the kobolds' calm words
(`meet-view.test.ts`), the board's place (`board-place.test.ts`) and a
board connecting without a restart (`builder-github.test.ts`), the last board
kept while the next is read, kept when a read fails, and unchanged cards keeping
their identity (`keep-reads.test.ts` in the page), a product's
keys saved and shown only as set (`product-keys.test.ts` and `setup.test.ts` in the server).
Not tried by a test: the Needs setup popup in a browser, and that `memo` on a
card or column stops its drawing again (the tests have no browser DOM). Not built: reading
Jira's cards; a code host on the internet other than GitHub. A board and
code host on this computer only (`local-add-on.test.ts`).
