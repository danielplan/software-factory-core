# Card #415: the feature check looked for screenshots that were not there

Card: https://github.com/danielplan/software-factory-core/issues/415

## Plan (from the card)

The check step's instructions list the builder's screenshots that are in the
copy (or say there are none), name a picture the run file mentions but that
is not there as missing, and the card's activity says how many the builder
left. Nothing else about the check changes.

## Done

- `builderScreenshots`, `screenshotsActivity` and a new "The builder's
  screenshots" section in `copy-products.ts`; `ownStepPrompt` adds the
  section, `ownStepTurn` reports the count in the card's activity.
- Docs: `docs/reference/features/feature-check.md`.

## Refactor review

Found one defect: the run file was read only from the folder the pictures go
to, but in Kobble's own repository run files are in `runs/` and pictures in
`factory/runs/`, so no missing picture would ever have been named there. The
run file is now read from both folders (test added), and a picture is also
looked for relative to the factory folder before it is called missing.
One small helper replaced the two directory listings. No other change.
