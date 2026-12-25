# Stuck cards

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what does a card the builder got stuck on show, and how does a step of the build end?

When the builder asks a question, cannot finish, or the checks stay red after
three rounds, it says why on the card, labels it `factory: stuck` and moves
it to Backlog. The Factory page shows all of them in one list, **Stuck**, with
a count of the questions for you, the cards it could not finish and the paused
ones. A stuck card the board still keeps in Building or Review (a move that
failed, or a move by hand) is listed too, when the builder's last word on it is
a stop; one that is being built is not, nor one handed back to To do.
Each card has its number (a link), how long ago it stopped (`2 h`, `1 d`),
its title, what happened in plain words, and under **Your move** what the
owner does next. It also shows what the finish said: why the builder cannot
decide and what is finished (Needs you, each answer with what it means), what
it tried (Factory problem), what is done and missing (Could not finish). A
coloured chip, icon and left stripe name its kind (one colour per kind, and a
chip means one situation only; `stuck-kind.tsx`):

| Kind                     | When                                        | Your move                                    |
| ------------------------ | ------------------------------------------- | -------------------------------------------- |
| Needs you (blue)         | only the owner can decide                   | a lettered answer (one is Suggested), a hint |
| Needs your answer (blue) | a question with no ready answers            | **Answer it**; the whole question is shown   |
| Factory problem (amber)  | a tool, an install or access failed         | **Retry** once it is fixed                   |
| Could not finish (red)   | it really gave up, or the checks stayed red | a hint, or close                             |
| Paused (grey)            | it only ran out of sessions                 | **Continue**, a hint optional                |

A comment noted `question` is a question to the owner, with or without
answers: the check before To do, a card merged into another, and a card main
fixed already. Any other stop is one only with answers that mean different
things, so a report with an old ask block stays a failure.

Sending posts the answer and moves the card to To do. At the foot of each
card are the button on the left and small icon buttons on the right (Ask
Sprocket, Take it back, Close card). Unfinished work is saved
([the builder's working copies](build-copies.md)). A plan that still leaves a decision to the owner puts its
card here before the builder takes it: [ready cards](ready-cards.md).

## How a step ends

Every session of a build step ends by calling a `finish` tool, served on this
computer for that session only. Its prompt lists the results it may end with
(`builder/endings.ts`), and the call is refused until the fields the result
needs are there, so the agent corrects it in the same session. The factory reads
nothing else: no last line, no heading
([decision 0107](../../decisions/0107-every-step-ends-with-a-typed-finish.md)):

| Result            | Who may give it          | Fields                                                                  |
| ----------------- | ------------------------ | ----------------------------------------------------------------------- |
| `done`            | every step               | description (a build: the pull request's; `already_done`, `not_proven`) |
| `back`            | a check or a team's step | changes: what Implement must do                                         |
| `already_fixed`   | the look at main         | description: which card fixed it                                        |
| `continue`        | a build                  | done, next                                                              |
| `needs_you`       | every step               | question, why, two to four answers, suggested, finished                 |
| `factory_problem` | every step               | failed, tried, instead                                                  |
| `gave_up`         | every step               | done, missing, why                                                      |

The feature check's `done` also carries [its promises](feature-check-proof.md).

The finish is kept in the card's comment as a hidden block, which the page
reads the kind and fields from. A factory problem of the project's or this
computer's (a missing program, or an install or access the build line finds
failing) is also reported in the project's Signals. One with Kobble itself
(the builder then gives `kobble_title`, `kobble_what` and `kobble_expected`,
in general words) goes to Kobble's public
[feedback board](feedback-board.md) instead, with the team's words and
secrets taken out, only while sending Kobble's problems is switched on
([decision 0092](../../decisions/0092-kobbles-own-problems-go-to-kobbles-repo-never-a-signal.md)).
The card says "Already reported to Kobble" only when the post was made. A
missing way to check is no stop at all: [a limited check](limited-feature-check.md). A session that ends without a finish is told so, twice at most; then the card
is Could not finish with "It ended without saying why".

- **Out of sessions** is not a failure: its button is **Continue**, which gives
  five more sessions
  ([decision 0008](../../decisions/0008-out-of-sessions-is-not-a-failure.md)).
- **Ask Sprocket** opens Sprocket's conversation about the card: Sprocket
  looks at the card and its branch, and sends the agreed answer on.
- Moving the card to To do on the board hands it back the same way.
- **Close card** closes it where it is tracked, after a short choice,
  **Already done** (completed) or **Not needed** (not planned), with a line
  on the card saying which, and moves it to Done.
- A card whose branch is open by hand in a copy outside the factory's
  says "Its branch is open in `<folder>`". **Take it back**, shown only
  while that copy has nothing uncommitted, detaches that copy at its commit,
  as the factory does with its own copies, and moves the card to To do: the
  commits stay on the branch, and the builder pushes them with its own work
  once the checks pass ([decision 0007](../../decisions/0007-push-only-passing-work.md)).
  A copy with uncommitted changes is never touched; Close card frees the
  branch only from a clean one (`builder/card-controls.ts`,
  [decision 0071](../../decisions/0071-the-owner-pauses-and-takes-back-cards.md)).

## Where it lives

The finish: `packages/server/src/extensions/factory/builder/`
(`finish.ts`, `finish-tool.ts`, `finish-mark.ts`, `problem-signal.ts`). The
page: `packages/dashboard/src/extensions/factory/` (`stuck-cards.tsx`,
`stuck-kind.tsx`).

## Checked and not checked

Checked by tests: what each result must have (`finish.test.ts`), the kind and
words of a card (`stuck-view.test.ts` in the page). Seen in the running
factory with the real Claude: `needs_you` (then answered, built and in
Review), `factory_problem` (and its signal), `continue` after its last session,
and a session that ended without a finish.
