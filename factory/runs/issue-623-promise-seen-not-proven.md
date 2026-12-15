# The feature check passes only when the card's promise was seen

Card [#623](https://github.com/danielplan/software-factory-core/issues/623).

## Plan

(The card's agreed plan.)

- **The promise first.** check-feature writes in one line what the person must see, from "How we'll know" (else the title), before it checks.
- **Passed only when seen.** `done` only when that was seen on screen; for a change on screen, before and after screenshots that really differ. A setup that cannot show it: make one that can, or `blocked` with the reason. Never `done` with the promise under "Not checked".
- **Not proven shows at merge.** Anything under "Not checked" (the check) or "not tested" (the builder's PR) that touches the promise goes under a `Not proven` heading; the card in Review shows a yellow "Not proven" with the line; Merge, merge all and Sprocket's merge ask first.
- Update the check-feature guide and its lesson.

## Reach

- Server: the review-ready note, the board's card view, the card panel, the merge route (and merge all), Sprocket's merge_card and look_at_card.
- Dashboard: the board card's chip, the card panel, the Merge button (asks first), words in en/it/de.
- Skills: check-feature (SKILL.md, journeys.md), the factory's board.md (the pull request's description), implement if it names the description.
- Docs: a lesson, the feature pages on the board and merging, the Board gallery's hard case.

## Decisions

- "Not proven" is a heading, `Not proven`, in the check's Result (run file) and in the builder's pull request description, like `Feature check limited`: the agent decides what touches the promise, the factory reads the section. It is kept in the card's review-ready note as a hidden mark, so the board, the panel and the merge read it from the card itself.
- The server refuses Merge without `anyway` for a card that is Not proven, with the line; the dashboard asks first and then sends `anyway`; Sprocket's `merge_card` does the same. Merge all skips those cards and says why. Merge on green does not merge them either.

## Handoff

Work in progress.
