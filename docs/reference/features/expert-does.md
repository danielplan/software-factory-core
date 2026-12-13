# The Expert does its point

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what happens when the team presses Do it on an Expert's point, and how is what the Expert changed marked, kept or undone?

## What it does

An Expert point of the [exploration's chat](explorations.md) says in one
sentence what the Expert would change on the board. On the team's go, the
Expert makes that change itself, with the same board tools as Doodle, and
labels what it did
([decision 0074](../../decisions/0074-the-expert-makes-its-own-changes-on-do-it.md),
which replaces the hand-off of
[0050](../../decisions/0050-the-expert-in-the-teams-flow.md)). The team
never reads the plan: the Expert changes board things (notes, diagrams,
choices) and asks Doodle to change the prototype.

## The journey

1. **The point.** Opened, the card shows the problem in one line, **What I'd
   change** in one sentence (`change`, at most 140 letters, "I'd …"), a
   small preview when a diagram shows the result (`preview`), the principle
   as one folded line, and **Do it** · **Leave it** · **Why?**. A point with
   no concrete change is a remark: no Do it (the server refuses it), only
   Leave it and Why?. Tidy up is gone: a small fix to how screens look is a
   point like any other.
2. **Do it** (`expert/do`, `expert-acts.ts`). The point is logged as
   decided and the Expert takes a turn of its own (`expert-does.ts`): its
   guide `expert-does.md`, read-only for files, the board's tools
   `draw`, `choice`, `remove`, `arrange` and `change_prototype` (`expert-tools.ts`, served at
   `/api/kobble/explorations/expert-mcp/<exploration>/<point>`, one token
   per point). It acts only after the press.
3. **Only what the point is about.** It may change or take off the thing
   its point is on, the prototype it names, and what it adds for the point;
   an arrow needs one end there. Any other change is refused with a plain
   message (`checkScope` in `expert-work.ts`).
4. **Its steps tick off** inside the same card: the point keeps `work`, a
   step per tool use (act, kind, name, thing, done), shown as "✓ Changed
   note “Orders”". A change to a prototype stays open ("◌") until Doodle's
   build is done or fails (`told.ts`; `prototypeDone` also ends it when
   Doodle's turn is over and built nothing); when Doodle could not make it,
   the step says so ("⚠ Doodle could not change the prototype “…”", `failed` on the step), its
   label goes, and it is not counted as a change. The Expert never shows or
   proposes a plan edit.
5. **Done.** The point shows **Done**, the chat gets one quiet line
   ("Expert changed 2 things on the board · Show", `changed` on the
   message), and Doodle hears what changed with the team's next words so it
   does not redo it, and keeps the plan card in line. When the Expert needs
   input first it changes nothing: its words go under the point (a reply
   quoting it), the point stays open, and Do it can be pressed again. When
   nothing was made (Doodle could not), the point also goes back to open, with
   no line in the chat, and Do it tries again; what an earlier try did stays.
6. **A restart while it works.** Nothing is doing the point any more, so as
   the explorations start a point left on `doing` goes back to open, keeping
   the steps already done (a step that waited for Doodle's build is dropped), or is
   done, with its quiet line, when all its steps were over
   (`expert-recover.ts`).

## The label, Keep and Undo

Each thing the Expert added or changed is `by: expert` with an `expert`
label (the point, **added** or **changed**, and what it did in the point's
own words). The board draws it as "Expert · added/changed ⌄"
(`board/expert-label.tsx`); opened it says what it did, links back to the
point, and offers:

- **Keep** (`expert/keep-change`): the label goes.
- **Undo** (`expert/undo`): the thing is put back as it was, from the
  version kept on the point (`before`): what the Expert added is taken off
  with its arrows, what it changed or took off returns; where the team moved
  it since, it stays. When every change of a point is undone, the point shows
  **Undone**. A prototype's change has Keep only; going back is the
  prototype's own history. Arrows the Expert drew are steps, not labelled
  things.
- Once the exploration is no longer exploring, what nobody decided counts as
  kept: the labels are not shown and both are refused.

Doodle is told what the team kept or undid.

## Where it lives

`packages/core/src/kobble/conversation.ts` (`change`, `preview`, `work`, the
states `doing`, `done`, `undone`; `fix` still reads in older chats) and
`expert-label.ts`; the server's `expert-does.ts`, `expert-work.ts`,
`expert-tools.ts`, `expert-acts.ts`, `expert-routes.ts`; the page's
`expert/point-*.tsx` and `board/expert-label.tsx`; the words in
`locales/<language>/expert.json`.

## What is checked

`expert-recover.test.ts` (a point left on doing), `expert-does.test.ts` (the turn's tools, scope refusal, labels, steps, the
quiet line, what Doodle hears, Keep, Undo, undone, asking first, remarks,
moved on), `expert-decides.test.ts` (Do it through Doodle, Doodle failing,
Why?, Leave it),
`expert-in-flow.test.ts` and `expert.test.ts` (the point's change and
preview). The page was walked by hand in the browser: there is no browser
test harness in the page's package yet (its blueprint lists that).
