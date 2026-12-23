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

## Result

**What was built:** before the factory starts a copy's products (feature check, Implement, try-out), it
stops what an earlier step left running in that copy. A server it did not start and cannot stop stops
the check with the reason, so older code is not checked.

**How to try it:** leave an old server running in a card's copy and let that card reach the feature
check. The card's Live tab says "Stopped 1 program left running in the copy" before the products start.

### Proof

It works as intended: all 4 promises proven.

1. **Promise:** A server left running in the copy is stopped and the products start fresh.
   - **Did:** In the demo project, built card #909 (a new address on the order service) with the real
     builder. After Refactor, a server with the old code was left running in the card's copy, on the
     copy's own port. Opened the card's Live tab during the feature check.
   - **Mocked:** the left-over server itself (the demo's order service as it was before the card, started
     by hand in the card's copy).
   - **Saw:** "Stopped 1 program left running in the copy", then "Starting the copy's products to try
     them". The old server ended a quarter of a second after the check step began.
     ![the check's live tab](factory/runs/issue-802-stopped-in-check.png)
   - **Verdict:** Proven: the old server was gone before the products started. The same start for a
     try-out is shown by its automated test.

2. **Promise:** A feature check on a card that changes the server sees the new behaviour.
   - **Did:** Let the same feature check of card #909 run to its end.
   - **Saw:** The checker opened `/api/release` and was answered
     `{"says":"new code, card release route"}`, which the old server did not have. The card went to
     Review as "Ready to merge".
     ![what the demo's check saw](factory/runs/issue-802-demo-check-saw.png)
   - **Verdict:** Proven: the check saw the card's own code.

3. **Promise:** When a left-over server cannot be stopped, the step stops and says why, instead of
   checking older code.
   - **Did:** Built card #910 the same way, with a server on the copy's port running from a folder outside
     the card's copy, which the factory does not stop. Opened the card in Review.
   - **Mocked:** the left-over server (it only answers that it is healthy).
   - **Saw:** The feature check did not run. The card says "The feature check could not look at this",
     that the address "is used by a program from another folder", where it runs and to stop it there.
     It is marked "2 not seen" (the second is a note of the demo's own build). The folder path is
     shortened in the pictures.
     ![the card on the board](factory/runs/issue-802-stopped-board-card.png)
     ![the card opened](factory/runs/issue-802-stopped-card-open.png)
   - **Verdict:** Proven: nothing was checked against the old server and the card says why. This case is
     caught by the check for another folder's program; the new message, for a server that answers and was
     still not stopped, is shown by its automated test.

4. **Promise:** The owner's own running app and other copies are left alone.
   - **Did:** During the run for card #909, kept a second server running outside the card's copy on a port
     of its own. During the run for card #910, the server outside the copy stayed on the copy's port.
   - **Mocked:** stand-ins for "someone else's app": two small servers started by hand.
   - **Saw:** Both still answered after the factory had cleared the card's copy. This copy's own Kobble,
     which ran the demo builder, stayed up too.
   - **Verdict:** Proven: only what ran inside the card's copy was stopped.

### Journeys

1. **A card reaches the feature check with an old server left in its copy** (#909). Happened: promises 1
   and 2 above. The AI was the real one. Implement, Refactor and the check of #908, with nothing left
   over, also started the products as before.
2. **The same with a server the factory cannot stop** (#910). Happened: promise 3 above.
3. **Try it on a card in Review** (#909, in reach, not in the card). Pressed Try it: the card's version
   started and opened, `/api/release` answered the new text, and Stop trying ended it. The demo's shop
   page shows "The data could not be loaded", as the demo's order service has no `items` table; this
   branch changes neither. Not compared with main on screen.
   ![Try it](factory/runs/issue-802-try-it.png)

Tests run here: `copy-servers-fresh` 3/3, `copy-leftovers` 3/3, `copy-servers` 6/6, `copy-products` 16/16,
`try-copy` 5/5, `implement-products` 1/2. The one failure wanted port 20199, which this copy's own Kobble
server held during the check.

Made in the demo project: cards #908, #909 and #910, now in Review. #48 and #49 were moved to Backlog
while this ran and then back to To do. The builder is switched off again.

### Later

- Windows was not tried: the factory cannot find left-over programs there, so a server that still answers
  should stop the check with the new message.
- The second report (the server "only later picked up the card's code") gave too little to reproduce; it
  is likely the same cause.
- When the products do not start, the card in Review shows the reason with its Markdown marks (`**Shop**`)
  and cuts it off after a few lines (not changed by this branch).
- The demo's shop cannot load its data from the demo's order service (`/api/items` answers 404).

### Try it

- **Open:** /factory

### Next step

- **Answer:** Ready to merge
- **Say:** With an old server left in a card's copy, the check stopped it and saw the new code. A server
  it could not stop kept the check from running, and the card said why.
