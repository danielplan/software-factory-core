# The real AI, in a situation made for the feature

Read this with [check-feature](SKILL.md) when the card touches an AI: what
Doodle, the Expert, the builder or the product's own assistant says, asks or
does, or what the page shows while it works. A pretend AI answers what it was
told to answer, so it can never show what the real one does. When your prompt
says **the real AI is there** in a product (its `realAi` in `product.json`),
use it: that is not a stand-in, it is the feature running for real.

## What you do

1. **Make the situation the feature needs**, in your copy's own project, the
   way your prompt says (`realAi`'s "Bring it into a situation"): an
   exploration where someone brings a technical idea, a small card for the
   builder to work on. Through the product's own screens first; the product's
   commands only for what no screen can make. Say in the Result what you made.
2. **Use the AI as a person would and judge what really happens.** Send the
   message, wait for the answer, read it in the page (not in the API), and
   look at the screen meanwhile: what a person sees while it works, after a
   question, when it finishes.
3. **When the promise is about how the AI behaves, try two or three different
   messages**: answers vary, and one good answer proves little. Quote what
   was said in the promise's block under `- **Saw:**`, one quote for each
   message. Promised "it never asks the person to decide something technical"
   and one answer does: that promise is **Not proven because the build is
   wrong**, a change list with the quote, `STATUS: back`.
4. **Keep it small.** One short message, one small card. Never a loop, never
   a second run to see if it changes, and no AI run at all when the card does
   not touch the AI: a card about a button is checked without one.
5. **Only the outside world is made up**: the code host, a release, Claude's
   usage limit being reached ([mocks.md](mocks.md)). Name each in the
   promise's `- **Mocked:**` line. The AI itself is never mocked where the
   real one is there.
6. **Stay in the copy.** Its own board, its local git, its own home folder:
   nothing reaches the owner's projects or GitHub. Stop what you started
   (a session, a card, a switch) before your turn ends, so no server or
   Claude session of yours keeps running.

## When Claude cannot be reached

When the page says Claude's usage limit is reached, or Claude cannot be
reached, the promise is not Not proven and not broken: nothing was shown
either way. Stop the runs you started and switch off what you switched on.
Your own session is on the same account, so the factory pauses the card and
carries on by itself when Claude is back, as it does for any run. Only when
your own session keeps going and the AI stays out of reach, end `STATUS:
blocked`, saying that Claude could not be reached and what you tried.

## What stays "Not proven"

Only what cannot be set up this way, and the Proof says why: a product whose
AI needs a key the copy lacks (it declares no `realAi`; use its stand-ins and
mocks, then [limited.md](limited.md)), a situation that needs a real payment
or a live outside account. "Needs live AI" is no reason when your prompt says
the copy reaches the AI. Real keys and accounts are still never looked for.
