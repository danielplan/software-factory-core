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

## Result (feature check)

**Built:** Doodle's guide opens up (two to four really different ways, no
recommendation), then narrows down (one direction offered, a pick). The board
lays the ways of one choice out itself in one row, or one column when the row
does not fit the board, and a pick removes the other ways and their arrows;
the picked way stays in place as the baseline.

**How to try it:** open an exploration with ways A to D side by side (Doodle
needs a real key to draw them; here made-up drawings were put on a demo
project's board). The ways sit in one row; press **Pick this way** on one: the
others disappear, the picked one shows **Picked** and stays, and Doodle hears
"I pick way B…". The answers Doodle gave here were the stand-in's.

### Journeys

1. **A person wants to see the ways side by side.** Steps: Explorations, open
   "One invoice a month for businesses" with three ways. Happened: A, B, C in
   one row, top aligned, captions under each, arrow from the idea. No console
   errors from this card.
   ![three ways in one row](factory/runs/issue-487-check-row.png)
2. **A person wants to pick a way.** Steps: **Pick this way** on B. Happened:
   A and C disappeared at once, B stayed in place with **Picked**, the chat
   showed "I pick way B: Pay later at checkout.", all requests answered 200.
   ![after the pick](factory/runs/issue-487-check-picked.png)
3. **A person comes back (reload) and Doodle deepens the picked way.** Steps:
   reload the page; add three new ways (A, C, D) beside the picked B (a second
   round). Happened: the pick survived the reload; the new ways and the
   baseline B stand in one row, only the three new ones offer **Pick this
   way**.
   ![a second round beside the baseline](factory/runs/issue-487-check-second-round.png)
4. **A person picks again in a second round.** Steps: **Pick this way** on D.
   Happened: the three others and the old baseline B were removed, D stays as
   the new baseline, Doodle was told. No console errors.
   ![second pick](factory/runs/issue-487-check-second-pick.png)
5. **A person uses a narrow window.** Steps: the same board at 480 wide
   (the page stacks the board over the chat). Happened: the ways stand in one
   column. It is small in the strip the page gives the board there, but
   readable when zoomed. The builder's wider-window column is in
   `factory/runs/issue-487-ways-column.png`.
   ![ways in a column on a narrow window](factory/runs/issue-487-check-column-phone.png)
6. **The screens around it.** Steps: Explorations list, another exploration
   (made before this card, with a choice, prototypes and a diagram). Happened:
   unchanged, no ways, no errors.
   ![an exploration without ways](factory/runs/issue-487-check-other-exploration.png)

The tests near the change pass (32).

### Not checked

What Doodle really does with the new guide (opens with two to four ways and no
recommendation, offers one direction after a few answers, deepens the picked
way): the AI answers were a stand-in's, so the wording of the guide's effect
is for the owner to watch in the first real explorations. The guide's own
text was read against the plan and matches it.

### Later

- A removed baseline takes its arrows with it: when Doodle draws a second
  round linked from the first picked way and the team picks a new way, the new
  one stands without an arrow from the idea (seen in journey 4). Doodle can
  link the new ways from the idea, or the layout could keep the idea as the
  start; not worth a round now.
- To keep the guide's length the builder also cut lines that were not in the
  plan (the HTML and CSS tabs sentence, the Mermaid sentence, the made-up
  world's example, the hand-off's "as the last step"); the first two stay in
  the draw tool's description. Worth a look in the pull request.
- On a narrow window the board is a small strip, so a column of four ways is
  tiny there (the page's layout, not this card).
- The console shows a nested-button warning in Sprocket's dock on every page
  (a button inside a button): not from this card.

## Record learnings

New lessons page `docs/reference/lessons/ways-on-the-board.md` (the board
places the ways; a picked way is skipped by every count of ways; old boards are
still read; the guide's length and pinned phrases) and one lesson on
`trying-kobble-in-a-copy.md` (row or column by the window's width; the
exploration's address). Decision 0082 and the feature pages were written with
the build.

Suggestion for the factory core: none; this is all about Kobble's own
explorations.

## Merge of main

One clash, in `exploration-coach.md`: main rewrote "The made-up world" (only
when the turn's "Situations:" note says there is one) where this card had
trimmed the same paragraph. Main's paragraph is kept whole; the card's trim of
it is dropped. To stay at main's length (1,392 words) two small things went
instead: the "(how known apps do it)" aside and the "Few things on the board"
sentence. The guide's test and the related server and dashboard tests pass.

### Later

- `docs/reference/lessons/doodles-guide-and-tools.md` is now 1,202 words (main's
  lessons plus this card's): a candidate to split by topic.
