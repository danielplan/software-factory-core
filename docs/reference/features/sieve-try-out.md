# Sieve tries a bug out

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Sieve](sieve.md)

**Type:** Reference · Answers: when does Sieve try a bug out in the running product, what does it show, and what does it never do?

## What it does

When Sieve sorts a new signal as a **bug**, it opens the product in a copy,
does what the person did and writes down what it found, so the team reads a
bug that has been seen, not a guess from the words and the code. It follows
the [`try-out` skill](../skills.md) up to its step 8 (the report); the team
decides about cards. The code is `packages/server/src/extensions/signals/try-out.ts`
(the queue and the limits), `try-out-converse.ts` (Claude), `try-out-read.ts`
(its answer read into a result), the guide `packages/skills/guides/try-out.md`
and, on the page, `packages/dashboard/src/extensions/signals/try-out-*.tsx`.

## When it runs

- **By itself** for a signal Sieve **made new in a run** and typed as a bug,
  from people's own words. Not for a wish or feedback, not for a bug already
  on the page before this shipped (or one that only got another quote), not
  for a signal that comes only from an interview, and not for a bug Sieve
  itself found on the way.
- **On request**: any bug has **Try it out**, or **Try again** once it has a
  result. A wish or feedback is refused.
- **One at a time, in the background.** The rest wait their turn, and all
  of them wait while the builder is at work on a card (`work` plug's `busy`),
  so a build is never slowed. The team goes on with the signal meanwhile.
- **Stop** takes a waiting one out of the line or ends the one at work; the
  signal shows what it showed before.
- **15 minutes** (`TRY_OUT_LIMIT_MS`). At the limit Sieve is asked once, in
  the same conversation, to write what it has.
- A try-out left waiting or running when the factory stopped reads as
  "Could not try: the factory stopped".

## Where it runs

In a copy, never the live app: the Factory offers it through its `work` plug
(`inCopy`, `builder/try-copy.ts`), so Signals never reaches into the Factory.
It is the feature check's own start ([the copy](feature-check-copy.md),
[the browser](feature-check-browser.md)): a folder `tryout` beside the
builder's copies, clean from the newest main, its packages following main's
lock file, its products with a page started on the copy's own ports with the
made-up data and stand-ins the feature check uses, and a browser that saves in
the copy. Everything is stopped afterwards and what the try-out left in the
copy is cleaned away. Claude is read-only there (Read, Grep, Glob, the
browser): it never changes the product's code, and its pictures can only be
written into the copy's scratch folder. A product that does not start, or
whose packages do not install, is **Could not try**, with the launcher's words.

## What the signal shows

The result is kept on the thing in `signals/.sorting.json` (`tryOut`, core
`kobble/try-out.ts`), beside its quotes, which stay as they were. Its pictures
are in `kobble/signals/tryouts/<G-n>/`, on this computer like the quotes.

| Result            | Shows                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------- |
| **Seen**          | the steps, what happened, what should, a picture, the likely cause with its file       |
| **Not seen**      | what it tried and what it would need to know; the signal stays a bug, the team decides |
| **Could not try** | why (the product did not start, no account to sign in with); never shown as "Not seen" |

An answer Sieve gives that cannot be read is also **Could not try**. While
it works the row says "Sieve is trying it out" (or that it waits its turn)
with Stop.

**Other bugs found on the way** are listed under the result as found by
Sieve. One becomes a signal only when the team presses **Add as a signal**
(a team note of type bug, marked `foundBy: "sieve"`, so Sieve never tries it
out by itself); until then it is not a signal.

## Hand off and the plan

A bug that was seen has its plan made again from the result (Bolt's guide
`fix-plan.md`): the plan uses the steps and the cause, and "How we'll know" is
the same steps done again. **Hand off** puts the steps, what happened, the
cause and the pictures on the card (`try-out-card.ts`); the pictures are
copied to `factory/kobble/tryouts/<G-n>-<day>/`, which git keeps, and linked
as the board's card pages link pictures (they show once on the default branch).

## Checked and not checked

Checked by tests: the result states, the queue, the builder wait, Stop, the
limit, other bugs, the card text (`try-out*.test.ts` in the server,
`try-out.test.ts` in the core), the copy's start and tidying
(`try-copy.test.ts`) and the page's words (`try-out-words.test.ts`).
Not checked: how well the real AI tries a real bug, and a real copy
started by a real run: that rests on the guide and the feature check's start.
