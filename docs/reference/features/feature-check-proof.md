# The feature check's proof

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The feature check](feature-check.md)

**Type:** Reference · Answers: how does the feature check show that every promise of a card was seen, and what happens when one was not?

The Result's **Proof** opens with one sentence, "It works as intended: all N
promises proven" or "Not proven: promises 2 and 5", never a mixed "passed, but
not checked". Then one block for each promise: **Promise** (what the person
must see or do, in a line), **Did** (the exact steps, in the real running
product), **Saw** (what happened, with a screenshot, before and after when
something changes, and they must really differ) and **Verdict** (Proven or Not
proven, and why). A reload, a version number or an API answer is never proof
of what a person sees (`check-feature/proof.md`;
[lesson](../lessons/prove-every-promise.md)).

The factory reads the Proof (`builder/not-proven.ts`). A check that ends
`done` with no Proof, with a promise Not proven, or with anything listed under
"Not checked" is stopped as `blocked` (`build-line.ts`), except that a
[limited check](limited-feature-check.md) is excused all but the Proof; the
Result's "Not checked" lines show in Review like "Not proven". A branch that
changes nothing has nothing to prove, so its check is skipped. What is
Not proven (the check's promises and the builder's `### Not proven` lines in the
pull request's description) rides on the card's review-ready note: the card
in Review shows a yellow "Not proven" mark and the proof list (promise,
verdict, screenshots), the card does not merge on green, and Merge, Merge all
and Sprocket's Merge ask first ([merging](merging.md)).
