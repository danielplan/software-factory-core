# The builder's doubts, and what the factory does with the Proof

Read this with [proof.md](proof.md).

Your prompt may list what the builder said it did not prove, numbered. Each is
part of what must be proven: give every one a verdict in `promises` (prove it,
or report it `not-proven` with why) and name its number in that promise's
`doubts`; one promise may answer several. Your finish is refused while one has
none. Only your `promises` decide what the owner is told was not seen, and a
card merges by itself only when all of them are proven.

The factory decides from your finish alone: a `done` with a promise
`not-proven` does not move on, unless it has `limited`, `waived`
([owner.md](owner.md)) or a `next_step` that is `broken`
([answer.md](answer.md)). What you list in `not_checked` does not stop a card:
it shows in Review and the card is not merged by itself, so it is never the
place for a promise of the card. In Review a card with something not proven
says what to do next (your `next_step`), with what was not seen, why and how
to try it folded under it and "1 of 10 not seen" on the opened card; Merge asks
first unless the answer is Ready to merge or Safe to merge.
