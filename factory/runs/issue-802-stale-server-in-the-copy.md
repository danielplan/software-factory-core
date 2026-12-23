# #802 The feature check was given a server still running another card's code

Card: https://github.com/danielplan/software-factory-core/issues/802

## The agreed plan

- Before starting the copy's products, the factory stops leftover servers from that copy and starts them
  fresh.
- If a leftover can't be stopped, the step stops and says why, instead of checking old code.
- The owner's running app and other copies are left alone.

How we'll know: with an old server left in the copy, a feature check sees the new behaviour and the old
server is gone.

## Reach

Every start of a copy's products (`builder/copy-servers.ts`): the feature check, Implement, Sieve's
try-out, and a card's Try it (which already cleared its copy and now also refuses a server it did not
start). No screen changes.

## Done

- Cause reproduced: a server answering in the copy was taken as running and never started again.
- Fix in `copy-servers.ts` and `screens-failed.ts`; tests in `test/copy-servers-fresh.test.ts`.
- Not tried: a real factory feature check with a leftover server; Windows.

## Refactor review

- The test built its own one-product copy; it now uses `test/copy-with-shop.ts`.
- Kept: the clearing is called by each of the two starts that have the copy's folder. Moving it into
  `openOwnedScreens` would mean guessing the copy from the factory folder, and clearing the wrong folder
  stops programs.
- Checks: the three new tests, type check, lint, unused code and copy-paste.
