---
status: accepted
date: 2026-12-23
decision-makers: the maintainer
---

# A card has one owner, one folder, and its work is saved when it stops

[Knowledge base](../index.md) · [Decisions](index.md)

> When a folder goes, and what goes with it, is extended by
> [decision 0114](0114-folders-go-when-their-card-is-done.md).

## Context and Problem Statement

The builder's working copies were places (`build`, `build-2`) switched from
card to card, and a factory took a card by writing a comment and reading the
card again four seconds later. Two builds ended up in one copy: the branch
was switched under a card being built, a `git clean` met packages half copied,
and work not committed was lost. Two computers build from one board, and work
that was not pushed stayed on the computer it was made on. How does a card
always have exactly one builder, and its work always a safe place?

## Considered Options

- More guards around the shared copies and the comment.
- A lock on each computer, and the comment between computers.
- A git ref per card as the claim, a folder per card, and the work saved on a
  second ref each time a build stops.

## Decision Outcome

Chosen: the third.

- **The claim is a git ref on origin**, `refs/kobble/claims/issue-<n>`, on a
  small commit naming the factory and its computer (`builder/claims.ts`). It
  is made with `git push --force-with-lease=<ref>:`, which succeeds only
  while the ref is not there, so of two factories one gets it, at once. It
  goes when the card leaves building. **Build here** moves it, only from the
  value it had, and it stays while the card waits its turn in To do; **Back to
  To do** lets go of it. A claim over ten minutes old on a card in To do was left
  behind, and may be taken. The `started` comment stays, written by the owner
  only, to show who builds. A factory whose card was taken over stops before
  it pushes the branch.
- **One folder per card**, `card-<n>`, made from the card's branch and never
  switched to another (`builder/card-copies.ts`).
- **Every stop saves the work**: pause, question, failure, usage limit, and
  Kobble closing. Everything git does not ignore, committed or not, goes as
  one commit to `refs/kobble/saved/issue-<n>`; the branch, its history and
  the copy are not touched (`builder/saved-work.ts`, core `snapshot.ts`). The
  next build of the card, on any computer, starts from it. A folder moves the
  ref only from the commit it put back or wrote last
  (`builder/saved-marks.ts`); otherwise its work stays in the folder. The ref goes once
  the branch on origin has everything.
- **The folder goes when the card leaves building**, once everything in it is
  pushed or saved. Otherwise it stays, and the log says why.
- These refs skip the git hooks: they are no branches. Pushes of a branch and
  commits run them as before, and
  [decision 0007](0007-push-only-passing-work.md) holds: work whose
  checks fail is never on the card's branch on origin.
- A project without an origin keeps both refs in its own repository.

This replaces the emptying of idle build copies and the lending between
copies of [decision 0099](0099-build-copies-share-packages-and-empty-themselves-when-idle.md):
only the project's own folder lends packages now.

### Coming from an older Kobble

- **Update every computer that builds from the board before it builds
  again.** An older Kobble does not see the new claims, and the new one does
  not take an older start comment for a claim when a card is in To do.
- What is in `build`, `build-2` … on a card's branch is saved for that card,
  then the folder goes. A folder whose work is on no card's branch, or in
  which a program runs, stays as it is, for a person to look at; a card whose
  work is in a folder where a program runs is paused, not stuck.

### Consequences

- Good, because no two cards can meet in a folder, and no two factories on a
  card.
- Good, because a card stopped on one computer goes on on another.
- Bad, because work whose checks fail, and new files git does not ignore,
  are on the code host while a card is stopped, readable by whoever can read
  the repository. Settings files (`.env`) and ignored files never are.
- Bad, because what git ignores (a local database, a build) goes with the
  folder, and each card's first step brings its packages again (a clone's
  seconds, or `npm ci` when its lock file differs from the project's).
- Bad, because a computer that is switched off without closing Kobble saves
  nothing at that moment: its work since the last stop is in its own folder.

## More Information

[The builder's working copies](../reference/features/build-copies.md),
[taking over a card](../reference/features/taking-over-a-card.md).
