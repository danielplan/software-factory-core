# #1041 Kobble merges what works, and asks a person only when one is needed

Card: https://github.com/danielplan/software-factory-core/issues/1041

The agreed plan is on the card (agreed by danielplan, 2026-12-25). Built as
planned. Reasons and numbers: decision 1041.

## Reach

- Every way to merge: the "Can it be merged?" step, a second look after main
  came in, **Merge** on the page, `card merge`, Sprocket's `merge_card`.
- Board cards in Review and Done, the card's panel, en/it/de. Factory cards
  only, not the exploration board's, so not the Board gallery.
- Signals' bugs take the same step. Cards already in Review stay there.
- #1027's "every line is ticked" wording: the text on main was replaced.
- A card Try it calls broken can now be merged by a person after the question.
  Before, it had no Merge. This follows the plan's "a person can always merge".

## What the real AI did (25 and 26 December, Claude)

- Three made-up cards (`word-deletes-data`, `word-cannot-try`,
  `word-planted-fault`, `npm run eval:agents`), three trials each: 9 of 9 right.
- The last ten cards that reached Review, one run each. The AI read the run's
  reports and the files changed with Try it's page. It did not try the product.
  - With the page as it was: all ten `works`, also #921, whose one decision it
    missed. The page named only harm and an untried main thing.
  - "or when there is a real decision to make": still ten `works`.
  - "or when it raises a choice nobody has made yet": #921 `needs you`, the
    other nine `works`. This is the sentence kept.
- Not checked: whether a card it called `works` had a fault found later.

## Checked in the running demo

- Review and Done at computer and phone width, en/it/de, with made-up cards
  (pictures `issue-1041-*.png`).
- `demo:case`: full disk, no internet, a failing step (first try-again pause;
  the question after the third failure was not watched), an interrupted card,
  each ended with `end`.
- `real-github` refused without a settings file. It never reached GitHub: this
  computer names no project. Tests use a pretend `gh` and a folder.
- Codex was not tried: not installed.

## Feature check (26 December)

### Journeys

1. **The board's Review and Done cards** (made-up #899 to #905, computer and
   phone, en/it/de): Works, Works with lines not tried, Needs you with its
   sentence, Broken. A merged card shows "Works, 2 not tried"; a click on a
   line says why. Nothing cut off, no console errors.
   ![Review](issue-1041-try-review-column.png) ![why](issue-1041-try-done-why.png)
2. **A real build with the real AI** (#920, Auto-merge on): one line left open,
   merged by itself, Done says "Works, 1 not tried". #922 with Auto-merge off
   waited in Review and said so.
   ![merged](issue-1041-try-live-merged.png)
3. **A person's Merge** (#918, #919, #926): asks only for Needs you and Broken.
   ![ask](issue-1041-try-panel-needs-ask.png)
4. **demo:case**: full disk (the card waits and says why), no internet ("Claude
   could not..." on the card), failing step (third failure: the card is in
   Stuck), interrupted (the builder carries on), each ended. real-github
   refused: no project named.
   ![stuck](issue-1041-try-failing-asks.png)
5. `npm run eval:agents`, the three word cases once each: all three right.

### Fixed while checking

- A merge of a card this computer never ran Try it for saved no word, so Done
  lost "Works". The merged note now takes the word Review showed
  (`keptPage`, merge-step.ts). Seen in the demo; no test of its own.
- Settings, AI models, "When a card passes its checks" still said a card
  merges only when everything is proven. It now says what decision 1041 says.
  ![settings](issue-1041-try-settings.png)

### Later (not this card)

- A card whose files are in no product, with main moving while it is built,
  fails "Main moved on" four times within seconds and waits (seen on #916).
- A card in To do waiting for disk room shows no reason on the board, has no
  Carry on now, and the card behind it waited too.
- "two cards check at the same time" (merge-step.test.ts) failed once, then
  passed twice, while the demo's builder was running.
