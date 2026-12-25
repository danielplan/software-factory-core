# Stuck and paused cards

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what happens to a card the builder got stuck on, and how does the owner pause a building card, take a card back or close it from the board?

## Pausing a card

**Pause** (in a building card's panel) stops the builder on that card at the
next safe point, never in the middle of a check: before its next step, or,
while an agent is at work, by ending that session at once, after which the
turn commits what it left as any turn does (`builder/holds.ts`). The card's
work is saved ([the builder's working copies](build-copies.md)), its job ends, so it no longer counts
toward Cards at once, and it waits in Building with a note saying where it
stopped ("Paused at **Implement**"); the panel says "Paused: resume it, or
put it back in To do". **Resume** writes the owner's word on the card and
the builder carries on from the branch, like after the usage limit resets
(a comment written on the card does the same); **Back to To do** puts it in
line again under Cards at once. A card in In progress with no job on it
here is paused at once.

## A card that waits for its pause to end

A card paused by Claude's usage limit, by GitHub's hourly limit, by GitHub
not answering in time, by Claude being out of reach, by a program that still
runs in the folder an older Kobble built it in (`folder-busy`, only that card
waits: `builder/folder-busy.ts`) or by a disk with too
little room (`disk-full`, written with `diskFullPause` in
`builder/disk-pause.ts`: every card waits, the card says so once with how
much is free, and it carries on by itself once there is room; see [room on
the disk](disk-room.md)) says why: its pause
note keeps the reason as a hidden mark beside the time
(`software-factory:reason usage-limit`, `github-slow`, `github-limit` or
`claude-unreachable`, written with `Paused`, `slowPause`, `overLimitPause`
and `unreachablePause` in `builder/usage-limit.ts`), and the page puts it in its own words: "Paused:
Claude's usage limit is reached · carries on by itself at about 17:45". A
pause written before the reason was kept has no reason and says "Paused,
carries on by itself at about 17:45". **Carry on now**, where Resume sits on
a card the owner paused, writes the owner's word on the card, which ends its
pause, and ends the wait every card shares when there is one (Claude's or
GitHub's limit, `BoardWork.wait`), so the factory tries again at once; when
the limit is still reached, it pauses again with a new time. A card that is
not paused refuses it (`builder/card-controls.ts`, `POST /api/work/carry-on`).

Claude out of reach (an address lookup that failed, a connection that
dropped, as after the computer slept) is not a failed build: the turn waits
30 seconds, 2 minutes and 5 minutes and goes on in the same conversation
each time (`builder/turn.ts`); when Claude is still out of reach, the card
pauses for 10 minutes with the work kept, and carries on by itself. Any other
error of a run still stops the build.

A card another computer's factory holds, and cannot work on, is taken over
with **Build here**: [taking over a card](taking-over-a-card.md).

## When git or Claude Code cannot be run

Before a card is taken, before each step and again when a step fails, the
factory asks `git --version` and the builder's agent command (`claude`, or
`codex` when chosen) for theirs (`builder/tools-pause.ts`). When one does not
run (Apple's licence not accepted after an update, a program gone), every card
waits as `tool-missing`, keeping its work: its note says what to do, once, and
the factory carries on by itself, looking again every five minutes. A card not
yet taken waits in To do and its panel says the same, without Carry on now. Each
look that still finds it missing moves the note's time on in place, and the
board is read as a shared wait ends, so the page never loses the reason.

Claude Code is looked for on the PATH, then in its usual install folder
(`~/.local/bin`, `~/.claude/local`); `CLAUDE_PATH` is used as it is.

A branch opened by hand after its card was taken is found at Sync with main:
the card goes to Backlog, stuck, saying where the branch is, with **Take it
back** ([stuck cards](stuck-cards.md)).

## Something went wrong

A step that ends on an error, a program or product that did not start, a failed
install or a session that ended without its word twice over is no question. The
card stays in Building, paused, saying what failed ("Something went wrong:
Kobble tries again"), and is tried again after one minute and after five. The
third time the same thing fails, a person is asked (`builder/retries.ts`). Any
other word on the card starts the count again. Red tests, a change sent back
and a clash have rounds of their own.

A card in Building shows what the builder does on it (also while paused, held
or stuck) as a sign: [the status sign](building-status.md).

## Where it lives

| Part       | Where                                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| The rules  | `packages/server/src/extensions/factory/builder/`: `holds.ts` (Pause), `card-controls.ts`, `by-hand.ts`     |
| The routes | `packages/server/src/extensions/factory/card-control-routes.ts` (`POST /api/work/pause` …)                  |
| The page   | `packages/dashboard/src/extensions/factory/` (`card-controls.tsx`, `stuck-bar.tsx`, `stuck-close-card.tsx`) |

## Checked and not checked

Checked by tests: Pause ending a session at once and the card waiting with
its branch, its place freed; Resume; Back to To do; a card held by hand
going to Stuck with its folder; Carry on now refused on a card that is not
paused and ending the shared wait (`builder-lanes.test.ts`); the reasons on
the sign (`build-sign.test.ts`, `usage-limit.test.ts`); Take it back on a clean copy, refused on one
with changes; Close card (`card-controls.test.ts`); the panel's words
(`card-view.test.ts`, `stuck-view.test.ts` in the page); a missing git or
Claude Code and a branch opened meanwhile (`tools-wait.test.ts`,
`claude-command.test.ts` in the core); trying again (`retries.test.ts`,
`builder-check-blocked.test.ts`). Not tried by a test: the buttons in a browser. A factory that restarts forgets a Pause on
its way ([decision 0071](../../decisions/0071-the-owner-pauses-and-takes-back-cards.md)).
