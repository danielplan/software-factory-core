# Card #674: Sieve tries a new bug out itself, then says what is wrong

Card: https://github.com/danielplan/software-factory-core/issues/674

## Plan (from the card)

When Sieve sorts a new signal as a bug, it tries the bug out by itself in a
copy of the product (the feature check's copy, start and browser), one at a
time, waiting while the builder works, in 15 minutes at most, following the
`try-out` skill (#675) up to its step 8. The signal shows one of: Seen, Not
seen, Could not try; "Sieve is trying it out" with Stop while it runs;
**Try it out** / **Try again** on any bug; other bugs found are listed and
become signals only when the team adds them. Fix starts from the result.

## Status

in progress (session 1)

## Decisions

- A "signal" on the page is Sieve's thing (a group, `G-n` in
  `signals/.sorting.json`). The result is kept on the group (`tryOut`), so it
  sits beside its quotes, which stay as they are. Pictures live in the signals
  folder (`kobble/signals/tryouts/<group>/`, out of git like the quotes).
- Only a thing **made new** in a Sieve run that ends as a bug is tried by
  itself; a bug already on the page (or one that only got another quote) is not.
- The copy comes through the Factory's `work` plug (`inCopy`): the Factory owns
  copies, the start and the stand-ins; Signals never reaches into it.
- A bug found on the way that the team adds becomes a team note of type bug,
  marked `foundBy: "sieve"`, so Sieve does not try that one out by itself.
- Time limit: Claude gets 15 minutes; when it runs out, one short follow-up in
  the same conversation asks it to write what it has.
- A try-out that was waiting or running when the factory stopped reads as
  "Could not try: the factory stopped".

## Reach

(filled in as built)

## Not proven here

(filled in at the end)
