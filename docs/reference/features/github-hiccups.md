# When GitHub hiccups

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what does the builder do when GitHub answers late, with an error page, or not at all, and what does a card that pauses on it keep?

## What counts

GitHub answering late, with an error page (500, 502, 503, 504, an unfinished
query), to its CLI or to git, or the connection dropping, is a hiccup, not a
failure of the card (`hiccup`, `gitHiccup` in `packages/server/src/refused.ts`).
A TLS handshake that timed out, a lookup that failed, a context that ran out
of time and GitHub's own "Internal Server Error" count too. GitHub's hourly
limit is a pause of its own (every card waits), and a refusal (a missing
right, "no commits") is neither: it stays what it is.

## Trying again, then pausing

Each call the take step makes (reading the card, moving it, saying it
started, looking for its pull request) and each call that opens the pull
request is asked up to four times, waiting 5, 15 and 45 seconds in between;
the card's activity says "GitHub did not answer, trying again"
(`codeHostCall` in `packages/server/src/code-host-calls.ts`). Still failing, the card
pauses ten minutes, never stuck, and the factory carries on with it by
itself, like after Claude's usage limit; a comment on the card makes it try
sooner. Its run is closed at once, with the step that failed `stopped`.

The Run the checks step asks the same way for what it needs from GitHub: the
repository's main branch, whether this factory still has the card, and the
push of the checked work. Only the call that got no answer is made again: the
checks run once, and the card's work is committed once. The push of Kobble's
own upgrade is tried again the same way, and goes through the same code as a
card's (`packages/server/src/push.ts`). GitHub hanging up on the connection
("closed by remote host") counts as a hiccup, unless git also says it failed
to push some refs: then a hook only printed those words.

## The time limit

Each try has 60 seconds (four minutes for opening the pull request as a
whole), counted from the call itself, not from an earlier moment: a timer set
before a long stop or a sleep rings early, reads the clock, finds the call
younger than its limit and is set again for the rest (`stopAfter` in
`packages/server/src/time-limit.ts`). `realCli`, which runs `gh`, counts the
same way. In the checks step these tries add no limit of their own: a push
runs the repository's git hooks, which may take long, and `gh` has its limit
already. Three runs once stopped milliseconds after they started, with the
timeout message, because the limit was counted from an earlier moment.

## Keeping what was built

A card that pauses while its pull request is opened keeps what it built: its
run records the commit the checks passed on and the description
(`pullRequestLeft` in `builder/build-runs.ts`). When the pause ends, the next
job takes the card and only opens the pull request: no turn of the builder,
no browser test, no check again (`builder/only-pull-request.ts`). It does
that only while the owner wrote nothing on the card since the factory's last
note and the branch is still the commit the checks passed on; otherwise the
whole line walks, as for any card. A pause is only the factory's: the owner's
Pause stays open for Resume (`builder/holds.ts`).

## Checked

`passing-github-errors.test.ts`: a call tried again with a growing wait and
ending as Slow; the limit counted from the call under a jumping clock; a take
that fails once and is built; a take that keeps failing, paused with its run
closed; a pull request that gets a 502 once and opens without the checks
running again; one still failing, paused, then only opened.
`checks-github-silent.test.ts`: one answer or one push missed during the
checks, and the card goes on; a push that never gets through, paused, carried
on by itself after ten minutes. `slow-github.test.ts`: the words that make a
hiccup.
