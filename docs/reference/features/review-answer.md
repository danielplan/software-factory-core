# What a card in Review says to do next

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Merging](merging.md)

**Type:** Reference · Answers: what does a card in Review tell its owner to do, and what does each button do?

A card in Review that had a feature check shows one answer on top of its
opened card, and the same words in a small chip on its board card, so the
owner is never left with only "not proven". Five answers, each with one main
button:

| The card says                          | When                                                                     | Main button              |
| -------------------------------------- | ------------------------------------------------------------------------ | ------------------------ |
| Ready to merge                         | Everything was seen working                                              | Merge                    |
| Safe to merge, look at one thing after | Something can only be seen in real use, and little breaks if it is wrong | Merge                    |
| Try this first                         | Only the owner can check it, and it matters                              | I tried it, it works     |
| Check it again                         | The check could have tried it for real and did not                       | Check again              |
| Something is broken                    | A fault was found that the builder could not fix                         | Send back to the builder |

Under it, one or two plain sentences: what is wrong or was not seen, and what
could happen if it is merged anyway. What was not seen (what, why, how to try
it) is folded under that ("1 of 8 not seen"; open for Try this first), and
what was proven under it (`review-answer.tsx`, `not-seen.tsx`, `proof-list.tsx`).
A card with no feature check keeps the builder's list and has no answer.

**Where it is made.** The feature check writes it under `### Next step` in
its Result (`check-feature/answer.md`: `**Answer:**`, `**Say:**` and, for Check
it again, `**Try for real:**`), since it knows what it tried. The factory reads
it beside the Proof (`answerFor`, `decideAnswer` in `builder/review-answer.ts`)
and keeps it on the review-ready note as a hidden mark (`answerMark`). It
corrects an answer that cannot be right: nothing unseen is Ready to merge,
something unseen is never Ready to merge (it becomes Try this first), and
Check it again without what to try for real becomes Try this first. A card
already in Review has no answer written: it is worked out from its kept proof,
all proven Ready to merge, else Try this first with the list as it was
(`notSeenIn` in `builder/not-seen.ts`). A Result whose answer is Something is
broken passes the check with `done` although a promise is not proven
(`leftToTheOwner` in `builder/not-proven.ts`): it is the owner's to send back.
Nothing merges by itself because of an answer; merge on green keeps its rules.

**The buttons** (`answer-routes.ts`):

- **Merge** is always there once the pull request can be merged by Kobble.
  When it is not the main button it is the quieter one and asks first with the
  answer's sentence; the server refuses a merge without `anyway` for every
  answer but the first two (`mergeAsk`, `merge-routes.ts`).
- **I tried it, it works** keeps the owner's word on the card (a `tried` note
  after the review-ready one); the answer becomes Ready to merge and Merge
  stops asking. A new hand-off starts again.
- **Check again** puts the card back in To do with "Please check the feature
  again" and what to try for real. The builder walks the line from the feature
  check on (Implement and Refactor are skipped: `askedToCheckAgain` in
  `builder/pull-requests.ts`, `resumeAt` in `builder/jobs.ts`), so the card
  shows as building while it is checked, and the new answer replaces the old.
- **Send back to the builder** puts the card back in To do with the fault as the
  change to make, and a sentence of the owner's if they wrote one.

The demo project's board holds one card for each answer (#900 to #906,
`scripts/kobble-demo-board.ts`).
