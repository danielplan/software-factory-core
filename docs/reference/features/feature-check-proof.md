# The feature check's proof

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The feature check](feature-check.md)

**Type:** Reference · Answers: how does the feature check show that every promise of a card was seen, and what happens when one was not?

The check ends with a typed `finish`
([how a step ends](stuck-cards.md#how-a-step-ends)) whose `promises` list each
promise of the card: what the person must see or do, a **verdict** (`proven` or
`not-proven`, nothing between), what was **done** in the real running product,
what was **seen** and the **screenshots** (before and after when something
changes, and they must really differ). A reload, a version number or an API
answer is never proof of what a person sees (`check-feature/proof.md`;
[lesson](../lessons/prove-every-promise.md)).

The call is refused, and corrected in the same session, when a proven promise
has nothing that was seen, one not proven has no reason, a screenshot is not in
the copy, or there are no promises and the owner waived none
(`builder/check-result.ts`).

**The checker's own check.** Proven needs a check the checker made itself in
the current round: the screen, or the product's `verify` command (or the part
of it) where that is what shows the promise. The builder's results, outside
reports and an earlier round only say what to check; a promise that cannot be
checked again stays not proven. A second round's prompt says so too. This is
an instruction: the factory reads the verdict the check gives.

**Present but empty.** A promise about a screen is looked at with real content
from the running product; a part that is there but empty (a line with no steps,
a list with no rows) is not proven, and the exploration's drawings count as what
was agreed ([what was agreed reaches the builder](agreed-reaches-builder.md)).

**Mocks.** Where the real thing is hard to set up (a release, a remote, a
clock), the check may make its own stand-in for what surrounds the change: a
made-up release, a local git repository as the remote, an answer changed in the
browser. The promise names it as `mocked` and is proven,
the mock shown beside the verdict in Review. What the card itself changes is
never mocked, a reload or an API answer is still no proof, and real keys and
accounts are never looked for.

**The owner's word.** When the owner writes on the card that a proof is not
needed, for all promises or some, the check (an agent, which judges what the
comment means) reports those promises as `not-proven` and gives `waived`, the
owner's words. That check passes and the card goes to Review, the promises
yellow, and Merge asks first as always; a comment about something else skips
nothing.

**What decides.** Only the finish (`provenOrStop` in `builder/not-proven.ts`):

- A promise `not-proven` with a `done` stops the card, naming it. Excused are a
  [limited check](limited-feature-check.md), the owner's waiver, and a fault
  left for the owner (`next_step` is `broken`).
- `not_checked` (a browser, a language) stops nothing: the card goes to Review
  with the list on its panel and is not merged by itself.
- A branch that changes nothing has nothing to prove, so its check is skipped.

**Where it is kept.** The factory, not the check, writes
`issue-<card>-feature-check.md` in the run's folder and commits it
(`builder/check-file.ts`): a Proof for people to read, and the result itself in
a hidden block. Only that block is read back, so a heading, a verdict word or a
sentence in Markdown decides nothing, there or in the run file.

**Which run folder.** A project may hold both `factory/runs/` and `runs/`.
The factory looks for a card's run files in both (for the `Learned:` lines, the
builder's pictures and what Sprocket sees of a card), and tells the builder and
the check the run file's full path under "The run file"
(`builder/run-folder.ts`).

**In Review.** What was not seen rides on the card's review-ready note as hidden
marks: the promises, the check's [answer](review-answer.md) and what it did not
check. A card handed over before the file existed keeps the proof on its note.
Only the check's promises and the owner's word decide what was not proven
(`notProvenFor`). The builder's own doubts (`not_proven` in its finish, listed
in the pull request's description) go to the check in its prompt
numbered (`doubtsSection`); it gives each a verdict in its promises
(`doubts`), and its finish is refused while one has none. A card with no feature check keeps the builder's list.
Each promise not proven has `look_at` (a few words, the product's own), `try_it`
(one or two steps) and `should_see`. The opened card folds them under the
answer, "1 of 10 not seen"; the card does not merge by itself, and Merge, Merge
all and Sprocket's Merge ask first unless the answer is Merge's own
([merging](merging.md)).

## What the pull request says

A card's pull request is laid out by the factory, in this order:

1. **What was built**, in the builder's words (its `finish`), then what is
   still open, made from the check's result: not proven, not checked.
2. **What changed on screen**: a changed screen before and after, side by side
   in a two-column table; a new screen or a state as one picture; a flow step
   by step. Each has a caption.
3. **Proof**: each promise of the card with its verdict, what was seen and its
   own pictures, from the kept result of the check.
4. **More pictures**: the other pictures the branch adds or changes, at most
   12, folded away.

No picture appears twice, also not the same one under two names. A change with
nothing to see has no picture section.
The layout is the factory's (`builder/description.ts`), so it never depends on
how an agent writes it.

### The builder's pictures

The builder gives them as data with its finish: `path`, `caption`, `kind`
(`before`, `after`, `step`, `state`) and `group` for what belongs together
(`builder/pictures.ts`). The finish is refused when a picture is not in the
copy or is in the scratch folder, its caption is a file name, or a `before` or
`step` has no `group`. The before picture is the screen as it is on main, taken
before it is changed.

### Kept for a job that goes on later

A job may stop after Implement and another go on at a later step, or on
another computer. The factory keeps the description, the pictures and
`not_proven` beside the card's run files, committed on its branch
(`issue-<card>-built.md`, `builder/built-file.ts`), and reads them back when
this job did not run Implement. A pull request is never opened without words:
with none kept (a card built before), it says which card it builds, and its
pictures are folded under **More pictures**.

### Built again

The description of an open pull request stays about the card. The comment on it
shows the same layout with what this round made: its pictures, the branch's
pictures that changed since the round started (folded), and the proof. A card
that was only checked again shows only the check's proof. A card that only took
in the newest main (Resolve, Merge), or is handed over a second time because
main moved before [Merge](merging.md), built nothing, so its comment has words
alone.
