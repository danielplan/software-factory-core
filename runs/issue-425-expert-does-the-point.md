# The Expert works on the board like Doodle (card #425)

## Request

[Card #425](https://github.com/danielplan/software-factory-core/issues/425),
agreed plan on the card. An Expert point says in one sentence what it would
change; on the team's **Do it** the Expert makes the change itself on the
board, with Doodle's board tools and Tinker, and labels what it did. Keep or
Undo from the label. Tidy up goes away; Leave it and Why? stay.

## Plan and checks

1. Core records: the point gets `change`, `preview`, `work`, states
   `doing | done | undone` (`fix` stays readable); board things may be
   `by: expert` with an `expert` label; the chat gets a `changed` line.
   Check: `packages/core/test/conversation.test.ts`.
2. Server: `expert-does.ts` (the turn), `expert-tools.ts` (MCP), `expert-work.ts`
   (scope, labels, Keep/Undo), `expert-acts.ts`, routes `/expert/do`,
   `/expert/keep-change`, `/expert/undo`; `fix`/`tidy` routes and `smaller` go.
   Checks: `expert-does.test.ts`, `expert.test.ts`, `expert-in-flow.test.ts`.
3. Expert's guide: `change` and `preview` in its answer, new
   `guides/expert-does.md`; decision 0072 supersedes the hand-off parts of 0050.
4. Page: the point card (change, preview, Do it · Leave it · Why?, steps
   ticking), the quiet line with Show, the label on board things with Keep and
   Undo; words in English, Italian, German.
5. Docs (explorations feature page, languages if needed), one browser journey.

## Decisions the plan did not settle

- **The point keeps what the Expert did** (`work`: act, kind, name, thing,
  done, `before`, `decided`), not the things: the thing on the board only
  carries `by: expert` and `expert: {point, act, did, kept}` (the label). The
  previous version for Undo lives in `work[].before`, so the board's strict
  schema stays small. `before` is typed as a board thing, not validated in
  `conversation.ts` (importing the thing schema there makes the records import
  each other in a circle).
- **Scope**: the Expert may change or remove only the thing its point is on,
  the prototype it names, and what it added for that point; arrows need one end
  there; anything else is refused with a plain message (`expert-work.ts`).
- **Arrows (link/unlink) are steps, not labelled things.** Undoing a thing it
  added takes its arrows with it; an arrow alone is not undone.
- **Prototype changes** go to Tinker (`change_prototype`, one tool for the
  point's own prototype). The step stays open until Tinker is done (or failed),
  then the point is done. They carry a label (Keep) but no Undo: going back
  is the prototype's own version history.
- **The plan is not touched by the Expert.** "It updates the plan behind the
  scenes" is done by Doodle: it hears what the Expert changed (and what the
  team kept or undid) with the team's next words and keeps the plan card. The
  Expert has no plan tools and never shows a plan edit.
- **Needs input first**: when its turn changes nothing, its words go under the
  point as a reply and the point stays open (Do it again after answering).
- **"Counts as kept once the exploration moves on"**: once the exploration is
  no longer `exploring`, Undo and Keep are refused ("counts as kept") and the
  page shows no labels.
- **Preview** is a diagram (title + Mermaid) drawn with the board's diagram
  renderer. A prototype screen is not previewed yet (Later).
- Old points: `smaller`, `tidied` and `fixing` stay readable in the schema (older
  conversations), nothing writes them any more; state `fix` shows as done.

## Later

- The follow-up card (what the team decides on the board settles the plan).
- Preview of a prototype screen (a drawing's screen form).
- Undo of a prototype change through its version history.

## What was built and checked

All five stages are built (core records, server, guides and decision, page,
docs). Checked: `expert-does.test.ts` (7 cases with `expert-decides.test.ts`),
`expert.test.ts`, `expert-in-flow.test.ts`, the core conversation test, the
dashboard's i18n test, type checks, lint, knip, borders, duplicates, size.

**Not done, and why:** no browser test. The page's package has no Playwright
harness (its blueprint lists that as a difference from the kit), and adding one
is its own card. The journey was walked by hand in the browser against a demo
project with made-up Expert points (Do it itself needs a real Claude, which
the factory's copy does not have): open point with preview and Do it · Leave it ·
Why?, the steps ticking, the quiet line, the label opened with Keep and Undo.
Undo and Keep through the real routes are covered by the server tests.

![The board with labels, and the chat with points](runs/issue-425-board-and-chat.png)
![An open point: what I'd change, preview, Do it](runs/issue-425-point-open.png)
![A label opened: what it did, See the point, Keep, Undo](runs/issue-425-label-open.png)

## Refactor review

Reviewed the diff against the card and its callers (server turn, work/label
helpers, routes, page). Two small, behaviour-preserving changes: the prototype
label in `expert-does.ts` duplicated `labelled` in `expert-work.ts`, so it now
uses that one; and `start()` registers the point as being done only after it
found the point, so a missing point leaves nothing behind. Nothing else
justified a change; the Expert tests pass.

## Handoff

Nothing left in the plan.

## Feature check (round 1): changes to make

**What I could look at:** the card against the branch's diff (server turn,
scope and label helpers, routes, the page's point card and label) and the
nearby tests, which pass (`expert-does`, `expert-decides`, `expert`,
`expert-in-flow`, core `conversation`: 21 of 21). Tidy up, "Passed on to fix"
and the words said in the team's name are gone from the code and the words.

**What I could not look at:** the running product. My prompt gave no address
for the copy's products and I may not look for servers, so I tried nothing in
the browser and took no screenshots of my own; the builder's three pictures
above are the only ones. Do it itself needs a real Claude, so the owner tries
it with their key: open a point, Do it, watch the steps, see the label on the
board, Undo.

### Change list

1. **A point can stay on "doing" forever.** Where: `expert-does.ts` (`doing`
   is an in-memory map) and the point's `state: "doing"` in the saved
   conversation. Steps: press Do it, restart the server (an upgrade does this)
   or let Claude's turn die with the process, open the point. The record still
   says `doing`, the card shows the spinner, no Do it / Leave it / Why?
   (`expert-said.tsx` shows the buttons only for `open`), and nothing ever
   finishes it. Change: when the conversations are loaded at start, a point in
   `doing` with no run behind it goes back to `open` (keeping the things it
   already did and labelled in `work`, or finishing as `done` when all its steps
   are done), with a test for it.
2. **A failed Tinker change is shown as done.** Where: `prototypeDone` in
   `expert-does.ts`, called from `told.ts`'s `failed` as well as `ready`.
   It marks the step `done: true`, so the point shows "✓ Tinker changed the
   prototype “…”" and the chat says the Expert changed a thing, though Tinker
   failed. Change: tell `prototypeDone` whether Tinker made it; on a failure
   the step says it failed (a plain line in the three languages) and the
   chat's quiet line and the label do not count it as a change. Add a test.

### Later

- Undo and the preview of a prototype change (already in "Later" above).
- Undo pressed while the Expert is still working can set the point to
  `undone` and then `done` again when its turn ends; harmless, but odd.

## Round 2: the change list, done

Test first for both, red, then the fix.

1. **A point on "doing" for ever.** `expert-recover.ts` (`settled`,
   `settlePoints`): once, as the explorations start (`index.ts`, `started`), a
   saved point on `doing` goes back to `open` keeping its done steps (a step
   that waited is dropped), or `done` with its quiet line when all steps were
   over. Tests: `expert-recover.test.ts` (the rule on messages, and on a
   stored conversation read through the page). Not tested: the `started` call
   itself (it needs a second server over the same folder).
2. **A failed Tinker change shown as done.** `prototypeDone(id, key, made)`
   (`told.ts` says which); a failed step is `done` + `failed` (new on the
   step), shows "Tinker could not change the prototype …" in en/it/de, loses its
   label, and is not in the quiet line or what Doodle hears. When nothing was
   made the point is open again (no line in the chat) and Do it tries again:
   a retry keeps the earlier work (and its `before`), and the same decision is
   logged once. Whether the Expert did anything is told by `acted`, not by the step count.
   Test: `expert-decides.test.ts`.

Later: a prototype change Tinker was still making when the server stopped
keeps its label on the prototype while its step is dropped (Tinker carries on
by itself); the team can read the label's point as open.

## Refactor review (round 2)

Reviewed the round-2 diff (recovery at start, failed Tinker step, retry keeping
work) against the card and its callers: `told.ts` → `prototypeDone`, `doPoint` →
`start`/`finish`, `index.ts` → `settlePoints`, and the page's step list. The
files stay under the limits (`expert-does.ts` is the longest, 323 lines with comments; lint and check-size pass);
recovery is its own pure module, `madeOf`/`changedThings` are shared by the
finish path, the recovery and the words, and the page reuses the one step
component. Nothing worth changing without new behaviour; no library fits
(plain records, no framework job). Left as it is: `prototypeDone` is the
longest method but each part (mark, unlabel, finish) is used only there.

## Result (feature check, round 2)

**Both changes are made.** A point left on `doing` when the server stopped is
settled at start (`expert-recover.ts`): open again with what it did, or done
with its quiet line when all its steps were over. A Tinker change that failed
now shows "Tinker could not change the prototype …" with a warning mark (in
English, Italian and German), carries no label, is not counted in the chat's
quiet line or in what Doodle is told, and the point goes back to open to try
again. Tests for both pass (`expert-recover`, `expert-decides`,
`expert-does`, `expert-in-flow`, core `conversation`: 17 of 17).

**What was built:** an Expert point says in one sentence what it would change
(with a preview for a diagram); Do it · Leave it · Why?; on Do it the Expert
works with the board's tools and Tinker, its steps tick off on the point, one
quiet line with Show, a label on each thing with Keep and Undo; Tidy up and
"Passed on to fix" are gone.

**How to try it (needs the owner's key):** raise or open an Expert point with a
change, press Do it, watch the steps, open the label on the board, press Undo
(the point then shows "Undone"); try it on a prototype point and see the label
with Keep only.

**What I did not check:** the running product, in this round either: my prompt
gave no address for the copy's products and I may not look for servers, so I
took no screenshots of my own (the builder's three above are the ones). I
read the diff and ran the tests above instead.

### Later

- Undo and the preview of a prototype change; no browser test for the page
  (its package has no harness yet).

## Knowledge base (round 2)

Decision 0072 and `docs/reference/features/expert-does.md` already say the
behaviour (failed step, restart recovery). Two lessons added to
`docs/reference/lessons/working-on-the-core.md`: a saved "working" state
outlives the work (settle it at start), and `check-size` reads staged files.
Suggestion for the factory core (it is the core: nothing to carry over).
