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

## Result

The builder's and the feature check's guides now say how to show a page the agent made and save its picture.
