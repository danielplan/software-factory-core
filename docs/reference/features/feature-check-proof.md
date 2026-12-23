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

**The checker's own check.** Proven needs a check the checker made itself in
the current round: the screen, or the product's `verify` command (or the part
of it) where that is what shows the promise. The builder's results, outside
reports and an earlier round only say what to check; a promise that cannot be
checked again stays Not proven. A second round's prompt says so too. This is
an instruction: the factory still reads only the written verdict and adds no
block of its own.

**Present but empty.** A promise about a screen is looked at with real content
from the running product; a part that is there but empty (a line with no steps,
a list with no rows) is Not proven, and the exploration's drawings count as what
was agreed ([what was agreed reaches the builder](agreed-reaches-builder.md)).

**Mocks.** Where the real thing is hard to set up (a release, a remote, a
clock), the check may make its own stand-in for what surrounds the change: a
made-up release, a local git repository as the remote, an answer changed in the
browser. The block names it on a `**Mocked:**` line and the promise is Proven,
the mock shown beside the verdict in Review. What the card itself changes is
never mocked, a reload or an API answer is still no proof, and real keys and
accounts are never looked for.

**The owner's word.** When the owner writes on the card that a proof is not
needed, for all promises or some, the check (an agent, which judges what the
comment means) writes those promises as Not proven with "the owner said no
proof is needed" and a section `### Proof waived by the owner`. That check
passes (`waivedOf` in `builder/not-proven.ts`) and the card goes to Review,
the promises yellow, and Merge asks first as always; a comment about something
else skips nothing.

**Reading it.** The Proof is read after each "**Promise:**" label or, without
one, as a numbered list whose items have a Verdict (`blocksOf`). A Proof under
`### Proof` that still cannot be read is sent back to the checker once, in its
own conversation, with what is wrong (`provenOr` in `builder/check-ends.ts`,
`proofFormatPrompt`): it fixes the text and does not check again. Only a Result
with really no Proof, or one still unreadable after that, stops the card, and
the message says which.

The factory reads the Proof (`builder/not-proven.ts`). A check that ends
`done` with no Proof, with a promise Not proven, or with a "Not proven" list
after its last Proof is stopped as `blocked` (`check-ends.ts`), except that a
[limited check](limited-feature-check.md) is excused all but the Proof, and a
Result with a waiver by the owner is excused all of it. A "Not proven" note
above the Proof was written before the check, by the builder: the check
settled it, so it neither stops the card nor shows. A "Not checked" list
beside a Proof stops nothing: the card goes to Review with the list on its
panel (`notCheckedFor`) and is not merged by itself. A Result with no Proof
keeps every "Not proven" and "Not checked" line as not proven. A branch that
changes nothing has nothing to prove, so its check is skipped. What is
not seen rides on the card's review-ready note. With a Proof, only it decides
what was not proven (`notProvenFor`): its promises Not proven and the owner's
word. The builder's
`### Not proven` lines in the pull request's description go to the check, in
its prompt (`doubtsSection`), to prove or to list as Not proven; one that
touches no promise goes under `### Later`. A card with no feature check keeps
the builder's lines. Each promise Not proven carries two lines the check
writes, **Look at:** (a few words, the product's own) and **Try it:** (one or
two steps), read whole with the rest of the block (`promiseOf`: every part
over however many lines it wraps; a heading directly followed by the same
heading is one). The card in Review says what to do next
([the answer](review-answer.md), written by the check under `### Next step`),
with the list of what, why and how to try it folded under it and "1 of 10 not
seen" on the opened card; the card does not merge on green, and Merge, Merge
all and Sprocket's Merge ask first unless the answer is Merge's own
([merging](merging.md)).
