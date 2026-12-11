# The Factory

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how do the Factory board and its builder work, from a card in To do to a pull request, and what happens when the builder is stuck?

## What it does

The Factory page (`#build`) shows the agreed work on the team's board, as the
builder last read it, in four columns: To do, Building (the board's In
progress), Review and Done. A card in **To do** is the go-ahead: there is no
planning stage ([decision 0002](../../decisions/0002-no-planning-stage.md)).
The board's Backlog is not agreed work: its open cards wait in
Explorations, and an open card in no column goes there once two reads in a
row find it so (a card just made is added to the board a moment before its
column is set; `builder/unplaced.ts`). The cards the builder got stuck on show in **Stuck**,
above the columns, and the keys the products need from the owner in **Needs
setup** (below). The builder's switch is at the top.

A card says where it came from (an exploration, with its agreed prototype,
or a fixed signal). A card at work shows only its small Building mark and
light, and the page's header says "Building 1 card" (or how many): which step
the builder is on is not said on the board.

The page's words follow the connected board: a board on GitHub (or Jira)
has **Open on GitHub** in the header and on each card's panel; a board kept
on this computer has none, since this page is the board
(`lib/board-place.ts`). Without a board the page says "No board is connected
yet" and leads to connecting one. Connecting a board takes effect at once:
the builder reads it as soon as both board.json and the company file name it
(`builder/connect-work.ts`), with no restart.

A card opens in a side panel in a few parts, top to bottom: its head (number,
the type as a chip that opens the three types, the title and one plain
status line with an icon, such as "Building, session 2 of 3", "Waiting for
your answer" or "Ready for your review"); **Needs you**, only while the
builder asks something, with its suggested answers, an own-answer box, Send
and Talk it through; the pull request; **What it asks for** (and the agreed
plan, folded); and **History**, a timeline by day with one short line per
builder note and a person's words as a bubble. "See what it's doing" in the
History's heading opens the builder's steps inside the panel, and Delete is
at the foot. The status line and the note lines come from the factory's
notes on the card (`note` on each message of the card's read) and the board's
column (`card-view.ts`).

A card's question is answered the same way in the panel and in the box above
the columns (`AskForm`): the answer is posted on the card as if written on
GitHub, and the question leaves both. The box's head is one line (number,
title, **Open card**, which opens the panel).

The builder merges its own pull request once every check passes unless the
team chose Wait for your review
([decision 0067](../../decisions/0067-merge-without-asking.md)). **Merge**
(in the card panel, on a clashing card, and **Merge all** at the head of
Review, `merge-routes.ts`) merges at once when it can; when the pull request
clashes or the code host will not merge it as it is, the card goes back to
the builder with the merge ask, to bring main in, settle the clash and merge
once every check passes. It walks only the runner's steps (take,
sync, the checks, the pull request) with their fixers, not the whole line
again ([decision 0058](../../decisions/0058-resolve-only-brings-main-in.md)). The pull request's button has its
state's colour (see [the design system](../design-system.md#pieces)).

### How it builds

**How it builds**, in the page's header, opens the build line in a large
dialog (`#build/flow`): what the
builder does to a card from To do to Review, step by step, left to right in
five phases (Prepare, Build, Verify, Test, Hand over). An agent step
(Claude Code following one skill) is a blue circle with its skill under its
name; a runner step (the factory's own code) is a grey square. A fixer
(Resolve conflicts, Fix the checks) sits under the step it fixes; red dashed
arrows say what a failure does, and a hand marks a step that can stop and
ask. Choosing a step opens what it is over the chart: who does it, which
extension adds it, its skill, its limit, where it goes when it passes or
fails, and what the runner does. The steps are data the extensions declare
(`flow` in their declaration, core `flow-step.ts`, ordered by `flow.ts`):
Factory's own (`extensions/factory/flow-steps.ts`); Testing adds none, its
personas are for feedback. It is the line the builder walks on every
card (below), and a step's panel shows its skill's text. **Failures, last
10 runs** counts where the last runs failed or stopped, and a card's panel
links to **Run of #N**: its last run on the line, each step passed, failed
(with what it found) or on now. The builder keeps the runs step by step
next to its working copies (`build-runs.json`, the newest 30,
`builder/build-runs.ts`; `GET /api/kobble/factory/runs`).

### The team's own lines

A team can keep other lines beside it, in `factory/lines.json` (core
`lines.ts`, read by the server's `lines.ts`): each has an id, a name, a line
saying what it is for, and the agent steps of the default line it leaves out.

```json
{
  "lines": [
    {
      "id": "short",
      "name": "Short line",
      "about": "Small changes, built and merged quickly.",
      "leaveOut": ["refactor", "record-learnings"]
    }
  ]
}
```

A card carrying the label `line: short` walks that line; every other card
walks the default one. The runner's steps (take the card, sync, the checks,
the pull request) are never left out, so every card is still checked and
goes through a pull request; neither is a step another kept step goes back
to (Check the feature goes back to Implement), and a fixer goes with the step
it fixes. A line that breaks these is left out and said among the factory's
problems. A team's line may also leave out Check the feature itself (nothing
goes back to it): its cards then reach Review without that check, so the
example above keeps it.
"How it builds" then offers **Every card** and each line above the chart,
and draws the one chosen; an opened card says which line it is built on.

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
(`builder/walk.ts`, what each step does in `builder/build-line.ts`). Every
agent step is a turn of the same Claude Code conversation, told which step
it is on and which skill to follow, except the feature check, which keeps a
conversation of its own (`conversation: "own"` on the step). Each new
conversation hears the go-ahead first (`goAhead` in `builder/prompts.ts`):
the card is the owner's approved request, changes it asks for to tests,
checks or git hooks included, reviewed in its pull request; when the
session refuses an action the card needs, the builder stops and asks on the
card instead of looking for a way around it.

1. **Take the card** (In progress, "started") and **sync with main**: the
   latest main is merged into its branch, `factory/issue-<number>`, before
   any work; a clash goes to **Resolve conflicts** (`resolve-conflicts`),
   which gets one more go at what still clashes, and what it cannot settle
   goes back to the team (a run that failed before trying is a failure, not
   a question). A lessons page that clashes (two cards each added a lesson
   at its end) keeps both sides without asking anyone: only the other files
   go to Resolve conflicts (`packages/core/src/copies/main-merge.ts`). A card that is built already and only needs the newest main
   (since it was handed over the owner said only Resolve's or Merge's
   words, or merge on green sent it back)
   walks just the runner's steps and their fixers (`catchUpFlow`,
   `onlyCatchesUp`): sync, Resolve conflicts when it clashes, the checks,
   the pull request. The copy's
   packages follow main's lock file: `npm ci` runs when they are missing or
   were installed from another lock file (its hash is kept in
   `node_modules/.factory-installed`; `installIfStale` in
   `builder/checks.ts`), so the agent never works on an old install, such
   as an old Kobble after main pinned a new one. An install that stops on
   links leading round in a circle (`ELOOP`) removes the copy's
   `node_modules` folders and installs once more. An upgrade card from an
   earlier Kobble ("Upgrade Kobble to 0.15.0") whose release main already
   pins, or a newer one, is said done ("nothing-to-change") and goes to Done
   without a conversation (`builder/upgrade-card.ts`).
2. **Implement** (`implement`), test-first. The card's text is the plan
   ([decision 0004](../../decisions/0004-hand-off-card-is-the-plan.md)); a
   card with a prototype starts from the prototype's code and look
   ([decision 0003](../../decisions/0003-build-from-the-agreed-prototype.md)).
   It is up to three sessions in a row: a session that ends unfinished is
   followed by the next, with a short note on the card; two sessions in a
   row that add no commit end it. What it says when it is done becomes the
   pull request's description.
3. **Refactor** (`refactor`, once per card: work the check sends back
   goes from Implement straight to the check again, `once` on the step),
   then **Check the feature**
   (`check-feature`): every card on the default line is checked once (a
   [team's own line](#the-teams-own-lines) may leave it out), by a checker that did not
   build it, in a conversation of its own, in the running product. With a
   prototype it compares against the agreed variant; without one, against
   what the card says the feature should do and how. It looks at the bigger
   picture first (does it fit the product, do the screens around it still
   work, is anything missing), then at the details that matter, and decides
   by its own judgement. Small things (a word, spacing, a missed
   translation, a few lines in what the branch changed) it changes itself
   and lists in the Result, since a round back costs a whole Implement and
   check again; what needs more goes back to Implement as a change list
   (`STATUS: back`), up to two rounds; on the next round it goes
   on in its conversation and checks that each change was made. It also
   leaves the screenshots and how to try it for the pull request (its
   headless browser runs in the card's copy, so a screenshot named
   `runs/<card>-<what>.png` lands there, `kobble/browser.ts`). When the
   factory closed on a job after its check passed (a restart), the next
   job on the card skips the check as long as Implement and Refactor
   commit nothing new (`build-runs.json` keeps each step's start and end).
4. **Record learnings** (`record-learnings`), and one more round when the
   branch still owes the knowledge base (`knowledge-kept.ts`).
5. **Run the checks**: main again if it moved (`builder/newest-main.ts`),
   each changed product's checks, the knowledge base's and a team
   extension's checks, then a commit and push through the repository's own
   git hooks. A check that runs longer than an hour is stopped with all it
   started (`builder/shell.ts`) and counts as red, so a test waiting on a
   service that no longer answers cannot hold the card in the checks.
   Red goes to **Fix the checks** (`fix-checks`), up to three
   rounds. Only work whose checks pass is pushed; there are no draft pull
   requests ([decision 0007](../../decisions/0007-push-only-passing-work.md)).
6. **Open the pull request** where the code lives (the `code` slot), and the
   card goes to Review. A branch with no change from main has no pull
   request: the builder found the card done already, says so with what it
   found ("nothing-to-change"), and the card goes to Done. It never merges, unless the team chose **merge on
   green** (Settings › Builder, "When a card passes its checks"): then it
   merges its own pull request, the card goes to Done ("merged"), and it
   checks main again at the commit that merged it, with the checks of the
   products the card changed. When main fails there, it takes the change
   back out through a pull request of its own, merged at once
   (`factory/revert-<number>`), and makes a new card, "Again: …", stuck in
   Backlog with what failed, plus a signal when Signals is installed
   (`builder/merge-on-green.ts`,
   [decision 0022](../../decisions/0022-merge-on-green.md)). A code host
   that cannot merge leaves the pull request for review. When the merge
   fails because main moved on while the card was built (cards built side
   by side, another merged first), the card goes back to To do
   ("merge-again") and is built again on the newest main, at most twice;
   then its pull request waits for review.

A step that asks, or rounds used up, stop the card (Stuck cards, below).
So does a step that throws (the code host refuses, say): its run ends as
failed with the error, and the card waits in Backlog, stuck, instead of
being taken again at once.
A card in Review changes only through **Ask for a change** in its panel:
the owner says what to change, the card goes back to To do, and the builder
walks the line again on the same branch (Implement starts from the ask) and
updates the same pull request. Comments written on the pull request start
nothing (`POST /api/kobble/factory/change`, like Resolve).
When Claude's usage limit stops a job, the card says so and waits where it
is, and the factory carries on once the limit resets. When GitHub answers late, with
an error page (500, 502, 503, 504, an unfinished query), to its CLI or to
git, or the connection drops, the card pauses ten minutes the same way,
never stuck (`hiccup`, `gitHiccup` in `packages/server/src/refused.ts`).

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
left to the person working there; a clean copy another factory of the same
project left in its `<project>-factory-copies` folder is not a person's, and
is detached like the factory's own (`packages/core/src/copies/free-branch.ts`).

Two factories may watch one board (the team's computer and the owner's).
Each names itself in its start (`<!-- software-factory:builder <id> -->`,
the id kept in `builder-id` beside its working copies), reads the card
again a few seconds later, and only the first start since the card was last
handed over builds; the other leaves the card, and never resumes a card
another factory started (`packages/server/src/extensions/factory/builder/claim.ts`).
The factory that has the card assigns the account it runs as, so GitHub's
board shows who builds it, and takes it off again once the card leaves In
progress, so the assignees never pile up. The claim itself stays the
comment, since two factories may share one account. Kobble's own board shows
it on each card in Building, from that claim: the account's initials and
name, or "This computer" for this factory's own, with the whole sentence
on hover (`builder/who-builds.ts`, `factory/built-by.tsx`).

## Checks one at a time

Checks run one at a time on a computer: the cards of one factory and of
factories side by side wait for each other (a turn file in the computer's
temporary folder, taken over when the process holding it is gone; the card
says "Waiting for another card's checks"). Several whole suites at once made
tests fail by their time limits at random, and builders then asked the owner
to raise them. A test that fails by its time limit is a builder's to settle
(`fix-checks`): it runs the test alone, brings main in, and gives the suite a
time budget for a busy computer; it never asks the owner about it.

## Checks after a fix

When the checks are red, the builder fixes them and the factory checks again,
up to three rounds. A round after a fix runs only what failed: each failed
product with its `recheck` command from `product.json` (only the tests that
failed, such as Playwright's `--last-failed`; its `verify` when it has none),
and in full only the products changed since the round before (the fix, or the
newest main brought in). Products that passed and did not change are not run
again. A recheck that finds no tests to run (the saved list of failed tests is
empty, so the test tool says "No tests found") is no failure: the factory runs
that product's `verify` in full at once and uses its result. A recheck that
reports a failing test stays red. The library, extension, knowledge and record checks run every round.
The library check counts only the packages the branch adds: a package a
product already had on the base branch without a row is not the card's to
settle.
Browser click-throughs run in one browser (Chromium) in every kit.
What a turn left running in its copy (a server started to look at the
product) is stopped when the turn ends and before each round of checks:
only programs running inside that copy's folder, never another copy's or
the owner's (`packages/server/src/extensions/factory/builder/leftovers.ts`;
not on Windows, which has no `lsof`).

## Stuck cards

When the builder asks a question, cannot finish, or the checks stay red after
three rounds, it says why on the card, labels it `factory: stuck` and moves
it to Backlog. The Factory page shows it in **Stuck**, with why in one line,
for how long, the builder's suggested answers and a box for a hint. Sending
posts the hint and moves the card to To do. Its unfinished work stays on the
branch in the factory's copy.

- **Out of sessions** is not a failure: it has its own note, and its button
  is **Continue**, a hint optional; it gives three more sessions
  ([decision 0008](../../decisions/0008-out-of-sessions-is-not-a-failure.md)).
- **Ask Sprocket** opens Sprocket's conversation about the card: Sprocket
  looks at the card and its branch, and sends the agreed answer on.
- Moving the card to To do on the board hands it back the same way.

## Keys a product needs

A product may need a key that only its owner can get (the keys of a sign-in
with Google, a service's API key). The builder does not stop for it: it
names the key in the product's `product.json` under `setup` (the setting, a
name, why, the owner's steps, the page where it is made, the card), builds
with a stand-in from `.env.example`, and carries on
([decision 0047](../../decisions/0047-the-factory-asks-for-a-products-keys.md)).

Each key not set yet shows above the columns under **Needs setup**, with its
product, its card, its name and why. **Set it up** opens a popup from the
factory itself, with no agent: the steps, a link to the page, and a field
for the key. **Save** keeps it in the product's own `.env` (git is made to
ignore it when it did not), and a running product starts again with it. The
page never gets the value back: a key that is set leaves the list.
**Settings › Connections › Product keys** lists every key, set or not;
**Change** opens the same popup, and a new key replaces the one saved.

- The builder never pushes to main and never skips the git hooks. It merges
  only with merge on green, only its own pull request, and only once every
  check passes.
- Nothing in the builder, the card panel or Resolve names a code host.
- Work whose checks fail is never pushed.
- A product's key never reaches an agent: it is only in the owner's
  `.env`, which no working copy gets, and the page only learns that it is
  set.

## Where it lives

| Part                | Where                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The extension       | `packages/server/src/extensions/factory/` (`index.ts`, `factory-view.ts`, `card-look.ts`)                                                                    |
| The builder         | `packages/server/src/extensions/factory/builder/`: `decide.ts` (the rules), `sessions.ts`, `checks.ts`, `branches.ts` (`publishBranch`), `knowledge-kept.ts` |
| The page            | `packages/dashboard/src/extensions/factory/` (`factory-page.tsx`, `stuck-cards.tsx`, `setup-keys.tsx`, `card-panel.tsx`, `card-history.tsx`, `card-view.ts`) |
| The builder's guide | `packages/skills/skills/factory/board.md`                                                                                                                    |
| The piece of work   | `packages/core/src/work/work.ts`: a card's stage, checks and history                                                                                         |

## Checked and not checked

Checked by tests: the builder's rules (`builder.test.ts`, `board-rules.test.ts`),
branches and pushes through the hooks (`branches.test.ts`), sessions and the
usage limit, stuck cards and answers, the card look, the panel's status and
note lines (`card-view.test.ts`), the kobolds' calm words
(`meet-view.test.ts`), the board's place (`board-place.test.ts`) and a
board connecting without a restart (`builder-github.test.ts`), a product's
keys saved and shown only as set (`product-keys.test.ts` and `setup.test.ts` in the server).
Not tried by a test: the Needs setup popup in a browser. Not built: reading
Jira's cards; a code host on the internet other than GitHub. A board and
code host on this computer only (`local-add-on.test.ts`).
