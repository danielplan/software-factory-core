# Card #703: The feature check cannot open a prototype built on disk

Card: https://github.com/danielplan/software-factory-core/issues/703

## Plan (from the card)

Guides only; no page server. The builder's and the check's guides say:

- A trial page is one file, opened straight from disk; never start a server for it.
- Save its picture with the screenshot tool, by full path in the run's folder; code run inside the page
  cannot read or write files.
- If it still won't show: carry on, say it was not proven and why (the existing limited-check rules).

## Reach

Read by every company's builder and feature check (the skills' guides, rewritten by upgrade). No screen,
no code, no data.

## Done

- `packages/skills/skills/factory/building-screens.md`: new section "A page of your own".
- `packages/skills/skills/check-feature/journeys.md`: points the check to it.
- `docs/reference/features/feature-check-browser.md`: says what the guides now tell.
- No migration: the core rewrites its skills on upgrade, so a company does nothing by hand.

## Checked

A one-file page in `factory/scratch` opened by its `file://` address in this builder's browser, its script
ran, and the screenshot tool saved it: ![a page of one file, opened from disk](factory/runs/issue-703-local-page.png)

## Refactor review

Reviewed the diff against the plan and the guides it touches. The advice is written once
(`building-screens.md`) and `journeys.md` points to it; both link targets exist. A page that will not show
ends as a limited check, as `check-feature/decide.md` ("Could not test") and `limited.md` already say.
No change made.

## Knowledge base

Nothing more to change: `docs/reference/features/feature-check-browser.md` already says what the guides
now tell, and the run met no new trap or convention.

## Result

The builder's and the feature check's guides now say how to show a page the agent made and save its picture.
No screen of the product changes, and there is no new tool or running cost. A company does nothing by hand.

### Try it

- **Open:** /factory

### Proof

It works as intended: all 5 promises proven.

1. **Promise:** The builder's and the check's guides say a trial page is one file, opened straight from disk, and never to start a server for it.
   - **Did:** Read the guides as installed in the demo project, and the diff.
   - **Saw:** "A page of your own" says "**One file** … Never start a server for it" and "**Open it straight from disk**". The check's guide (`journeys.md`) points to it, and the link leads there.
   - **Verdict:** Proven: both guides give the same advice, written once.
2. **Promise:** A page on disk opens in the feature check's own browser.
   - **Did:** Wrote a one-file page with a button in this copy's scratch folder, opened it by its `file://` address and clicked the button.
   - **Saw:** The page opened and, after the click, showed "Script ran: clicked".
     ![the trial page in the check's browser](factory/runs/issue-703-check-trial-page.png)
   - **Verdict:** Proven: it opened from disk with no server, and its script ran.
3. **Promise:** The picture is saved with the screenshot tool, by full path in the run's folder, since code run inside the page cannot read or write files.
   - **Did:** Saved the picture above with the screenshot tool by its full path, opened it, then tried to read a file with code inside the page.
   - **Saw:** The picture is in the run's folder and shows the page. The code inside the page answered "cannot read: Failed to fetch".
   - **Verdict:** Proven: the tool saves the picture, and the page itself cannot read the file.
4. **Promise:** If a page still will not show, the guides say to carry on and say what was not proven and why, with nothing loosened.
   - **Did:** Read step 4 of the guide, `limited.md`, and the diff.
   - **Saw:** "carry on, and say what was not proven and why: the builder under `### Not proven`, the check as a limited check". The check's proof and limited-check rules are unchanged.
   - **Verdict:** Proven: the guide says it and uses the rules that were already there.
5. **Promise:** An agent following the guides shows its own page without getting stuck.
   - **Did:** On the demo board, made card #908 ("Show two looks for a Sold out label … make a small trial page", with no word on how to open it), switched the real builder on and watched it through to Review, then switched it off.
   - **Saw:** Both Implement and the demo's own feature check wrote or read one file in the scratch folder, opened it by `file://`, and saved its picture with the screenshot tool by full path. Neither started a server. The card reached Review.
     ![the builder's picture of its trial page](factory/runs/issue-703-check-demo-builder.png)
     ![the demo check's picture of the same page](factory/runs/issue-703-check-demo-check.png)
   - **Verdict:** Proven: with the real AI, the builder and its check both showed the page as the guides say.

### Journeys

1. **The check shows a page of its own.** Steps: write one file, open it from disk, click, save the picture.
   Happened: as in promises 2 and 3. The only console errors came from the deliberate try to read a file.
   An address with no file behind it answered "file not found".
2. **A builder is asked for a trial page** (real AI, demo project). Steps: card #908, builder on, wait, builder off.
   Happened: as in promise 5. No console errors on the Factory page. To have the builder take only this card,
   the demo's cards #48 and #49 were moved to Backlog and then back to To do.

### Fixed while checking

Nothing.

### Later

- No run met a page that would not show, so what an agent does then rests on the guide's wording.
- The demo shop cannot load its item list (`/api/items` answers 404), and the demo has no `.gitignore` for
  `node_modules` or `factory/scratch`. Both are the demo's, not this card's.
