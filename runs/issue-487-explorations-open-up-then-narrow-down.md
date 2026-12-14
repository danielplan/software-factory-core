# Explorations open up, then narrow down (card #487)

## Request

[Card #487](https://github.com/danielplan/software-factory-core/issues/487):
Doodle first brainstorms two to four really different ways side by side, in one
row or one column; once a direction stands out, a pick removes the other ways
and Doodle works on the picked one only. The agreed plan is on the card.

## First look

The problem is there: the guide asks for a recommendation from the start, the
board leaves the ways wherever the layout puts them, and a pick folds the other
ways away. #485 (captions) is merged, its guide wording is kept.

## Plan and checks

1. Guide (`exploration-coach.md`): "First open up, then narrow down", the
   Recommend bullet, "Ways side by side" (row or column, others removed). Words
   made up elsewhere (duplicates of the draw tool's text, examples), so the file
   stays 1,391 words (was 1,392). Tests: `exploration-guide.test.ts`.
2. A pick removes the other ways with their arrows and marks, the picked one
   stays (`drawings.ts`, `wayPicked`). Ways A to D (two to four). Tests:
   `drawing-ways.test.ts`, `drawing-captions.test.ts`.
3. The board lays the ways out itself: one row, or one column when the row is
   wider than the board (width, zoomed out to half), top aligned, no frame; a
   way a person moved stays (`group-layout.ts`, `use-board-nodes.ts`). Tests:
   `group-layout.test.ts`.
4. Board UI: the "Not picked" / "Show it" folding is gone (`drawing-way.tsx`,
   words removed in en, it, de); a way folded by an older board is not drawn
   (`nodes.ts`, test in `own-things.test.ts`).
5. Docs: decision 0082, `drawings.md`, `explorations.md`, 0068 points to it.

## Decisions

- Ways are laid out as one cluster per board (all unplaced drawings with a
  `way`): the guide says one choice at a time, so there is one set of ways.
- The room for a row is the board's width divided by 0.5 (how far the view
  zooms out), in hundreds, so a window dragged by a pixel lays nothing out
  again; unknown, 2,000.
- `aside` stays in the stored schema only to read older boards; new picks
  remove instead. No migration: the guide, tool and board ship together.
- The `choice` tool (options that are no picture) is unchanged: two or three
  options, kept once chosen.

## Checked

Unit and server tests above and the type check, lint and format for the
changed folders. By eye, in this copy's page on a demo project with made-up
drawings (Doodle needs a real Claude key to draw): three ways in one row
(`factory/runs/issue-487-ways-row.png`), a pick on B leaving only B, in place,
with its arrow from the idea (`factory/runs/issue-487-ways-picked.png`), four
ways in one column on a narrower window
(`factory/runs/issue-487-ways-column.png`).

![Three ways in one row](factory/runs/issue-487-ways-row.png)

![After a pick on B](factory/runs/issue-487-ways-picked.png)

![Four ways in one column](factory/runs/issue-487-ways-column.png)

## Not checked

What Doodle really does with the new guide (opens with two to four ways and no
recommendation, offers one direction after a few answers, deepens the picked
way): it needs a real Claude key and varies from run to run; to be looked at in
the first real explorations.

## Refactor review

Read the diff against the card and its callers (the pick in `drawings.ts`, the
chat hold in `asks.ts` that reads `waysWaiting`, the draw tool, the layout in
`group-layout.ts` and the hook that feeds it). The row's rule sits once in
`group-layout.ts`; the board only passes the board's width and which things are
ways; the pick's rule sits once on the server. One gap, found by following a
second round of ways: a way picked stays on the board with its letter and its
"yes", so a later set of ways would have been pulled into one row with the old
baseline, and `waysWaiting` would have said nothing waits (the baseline's "yes"
counted). Fixed without new behaviour for the first round: the layout and
`waysWaiting` count only ways not picked (`isOpenWay`; tests in
`drawing-ways.test.ts`, `own-things.test.ts`). `Way` is now one type
(`drawings.ts`) the draw tool reuses. Checks: the four tests, lint on the
touched folders and the type check pass.

### Later

- Drawing a picked way again clears its "yes" (a redraw clears the answer), so
  the picked way shows **Pick this way** again once Doodle deepens it. This was
  so before the card; a redraw of a picked way could keep the pick.
- `drawing-words.ts` still says "set aside" for a way an older board folded:
  only such boards have one, and Doodle reads them as before.
