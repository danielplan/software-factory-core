# Stuck and paused cards

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what happens to a card the builder got stuck on, and how does the owner pause a building card, take a card back or close it from the board?

## Pausing a card

**Pause** (in a building card's panel) stops the builder on that card at the
next safe point, never in the middle of a check: before its next step, or,
while an agent is at work, by ending that session at once, after which the
turn commits what it left as any turn does (`builder/holds.ts`). The card's
copy and its branch stay as they are, its job ends, so it no longer counts
toward Cards at once, and it waits in Building with a note saying where it
stopped ("Paused at **Implement**"); the panel says "Paused: resume it, or
put it back in To do". **Resume** writes the owner's word on the card and
the builder carries on from the branch, like after the usage limit resets
(a comment written on the card does the same); **Back to To do** puts it in
line again under Cards at once. A card in In progress with no job on it
here is paused at once.

## A card that waits for its pause to end

A card paused by Claude's usage limit, by GitHub's hourly limit or by GitHub
not answering in time says why: its pause note keeps the reason as a hidden
mark beside the time (`software-factory:reason usage-limit`, `github-slow`
or `github-limit`, written with `Paused`, `slowPause` and `overLimitPause`
in `builder/usage-limit.ts`), and the page puts it in its own words: "Paused:
Claude's usage limit is reached · carries on by itself at about 17:45". A
pause written before the reason was kept has no reason and says "Paused,
carries on by itself at about 17:45". **Carry on now**, where Resume sits on
a card the owner paused, writes the owner's word on the card, which ends its
pause, and ends the wait every card shares when there is one (Claude's or
GitHub's limit, `BoardWork.wait`), so the factory tries again at once; when
the limit is still reached, it pauses again with a new time. A card that is
not paused refuses it (`builder/card-controls.ts`, `POST /api/work/carry-on`).

## A card another computer's factory holds

Several factories may build from one board, and the claim is the first
`started` note since the factory last let go of the card
([the factory](factory.md)). A pause, a progress line or a held note only
report, so a card another factory paused stays that factory's for as long
as it keeps pausing, and moving it to To do by hand is not enough: the old
start still comes first. When that computer cannot work (its usage limit
is reached, it is switched off), **Build here** in the card's panel, shown
only on a card in Building the board says another factory holds (the same
claim that gives the card its account, known to the page only while this
factory's builder is on), beside the card's other controls, takes it over: it writes a note
marked `moved-back`, "Taken over by \<account\>'s factory, from
\<account\>'s", which lets go of the card, and moves the card to To do, so
the next start, this factory's, is the claim. The other factory leaves it.
When the other factory had pushed the card's branch, the note says so, and
the build carries on from that branch as for any card whose branch is on the
code host. Work that was not pushed, left on the other computer, is not
moved. **Back to To do** on a card the owner paused writes the same mark,
so it lets go of the card too. A card this factory holds, or one nobody
holds, refuses it (`builder/card-controls.ts`, `POST /api/work/build-here`).
A company writes no hidden comment by hand any more.

A card in Building shows what the builder does on it (also while paused, held
or stuck) as a sign: [the status sign](building-status.md).

## Stuck cards

When the builder asks a question, cannot finish, or the checks stay red after
three rounds, it says why on the card, labels it `factory: stuck` and moves
it to Backlog. The Factory page shows it in **Stuck**, with why in one line,
for how long, the builder's suggested answers and a box for a hint. Sending
posts the hint and moves the card to To do. Its unfinished work stays on the
branch in the factory's copy. A plan that still leaves a decision to the owner
puts its card here before the builder takes it: [ready cards](ready-cards.md).

- **Out of sessions** is not a failure: it has its own note, and its button
  is **Continue**, a hint optional; it gives three more sessions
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

| Part       | Where                                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| The rules  | `packages/server/src/extensions/factory/builder/`: `holds.ts` (Pause), `card-controls.ts`, `by-hand.ts`  |
| The routes | `packages/server/src/extensions/factory/card-control-routes.ts` (`POST /api/work/pause` …)               |
| The page   | `packages/dashboard/src/extensions/factory/` (`card-controls.tsx`, `stuck-cards.tsx`, `stuck-close.tsx`) |

## Checked and not checked

Checked by tests: Pause ending a session at once and the card waiting with
its branch, its place freed; Resume; Back to To do; a card held by hand
going to Stuck with its folder; Carry on now refused on a card that is not
paused and ending the shared wait (`builder-lanes.test.ts`); the reasons on
the sign (`build-sign.test.ts`, `usage-limit.test.ts`); Take it back on a clean copy, refused on one
with changes; Close card (`card-controls.test.ts`); Build here on a card
another factory holds, refused on one this factory holds or nobody does, the
branch said when it was pushed, and the claim gone after a take-over or Back
to To do (`card-controls.test.ts`, `claim.test.ts`); Build here shown only on
such a card (`card-view.test.ts`); the panel's words
(`card-view.test.ts`, `stuck-view.test.ts` in the page). Not tried by a
test: the buttons in a browser. A factory that restarts forgets a Pause on
its way ([decision 0071](../../decisions/0071-the-owner-pauses-and-takes-back-cards.md)).
