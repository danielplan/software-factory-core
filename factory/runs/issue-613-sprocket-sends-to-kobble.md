# Card #613: Sprocket sends what is wrong with Kobble to Kobble's own repo

Card: https://github.com/danielplan/software-factory-core/issues/613

## Plan and checks

1. `feedback/team-words.ts` (moved out of the Retrospectives extension, which
   the core must not import): the check for what may not go on the public
   board, now also taking out keys and passwords.
2. `feedback/report.ts`: `report()` scrubs, reads the board, gives a 👍 to an
   open post whose title says the same (3 shared words and 60% of the words),
   otherwise sends a post (kind, what, expected, Kobble's version).
3. `POST /api/feedback/report` (`feedback/routes.ts`): the route Sprocket presses.
4. `kobble/support-kobble.ts`: Sprocket's tool `send_to_kobble`; with sending
   switched off on the Retrospectives page and `asked` false, it sends nothing
   and tells Sprocket to ask first. Plugged in with Kobble's own buttons.
5. `packages/skills/guides/support-kobold.md`: the split (Kobble's own
   problems go to Kobble's repo, the product's stay signals), sending on its
   own with a one-line link, writing it clean, asking first when off.
6. Docs: `sprocket.md`, `feedback-board.md`, `retrospectives.md`.

Checks (`packages/server/test/support-kobble.test.ts`): the post has kind,
mark, version; a matching open post gets a 👍 and a closed one does not; a
company name, path, email, address, key, password and quoted code are taken
out; sending on while on or never chosen; asking first when off; the route
posts on the core's repository with the mark. Not checked by a test: how well
Sprocket recognises a problem as Kobble's in a real conversation.

## Reach

- Retrospectives' sending to Kobble: its words check moved to
  `feedback/team-words.ts`; the check now also takes out keys and passwords
  (a finding naming one now waits for the team, as for an email).
- The Retrospectives switch is read by Sprocket through the page's own route
  (`GET /api/kobble/retrospectives`); a factory without Retrospectives never
  chose, which is on (decision 0027).
- Nothing on a screen changed.

## Decisions

- No migration: the guide is read from the skills package, not copied into a
  factory.
- Same-thing matching is by title words, not by a model: cheap and
  predictable; a miss makes a second post, a rare false match a 👍 on a near
  post.
- Sprocket's own sending always takes names out (never refuses, unlike a
  retrospective's own finding), because it is writing in a chat with the team.
- Customers' names are not in the factory's team words, so they rest on the
  tool's and the guide's instructions.

## Refactor

Reviewed the diff against its callers: the shared words check lives in
`feedback/`, so the core imports no extension, and Retrospectives'
`publicPost` keeps only what is its own. Sprocket reaches the sending switch
through the page's own route, as it does for every button; no new coupling.
One defect fixed: a title over 200 characters was cut after the check and
then counted as "something was taken out"; the comparison is now made before
the cut (test added). Nothing else worth changing.

## Result (feature check)

What was built: Sprocket's tool `send_to_kobble`, the route
`POST /api/feedback/report`, the shared scrub (`feedback/team-words.ts`) and a
second guide file `support-kobold-kobble.md` read with `support-kobold.md`.
Nothing on a screen changed (no dashboard file in the diff), so the checked
screen is Sprocket's window.

How to try it: open Sprocket (⌘J), say something is wrong with Kobble itself
and ask it to send it; it answers with the post's link. Say something is wrong
in the product the team builds: it makes a signal.

### Journeys

1. **A person wants Sprocket to send a problem with Kobble to Kobble's repo.**
   Steps: open Sprocket on Home, write that the Factory page's Build button
   does nothing and "please send this to Kobble". Happened: Sprocket answered
   "I sent it to Kobble: post #615." with a link to
   `github.com/danielplan/software-factory-core/issues/615`; it did not say it
   could not file on Kobble's repo and made no signal. No failed requests.
   ![Sprocket after sending](factory/runs/issue-613-sprocket-ask.png)
2. **A person wants a bug in their own product kept as a signal.** Steps: in
   the same chat, say customers see a wrong basket total in "our shop (not
   Kobble)" and ask for a signal. Happened: signal S-0012 "Basket total shows
   the wrong price" was made (Signals count 7 to 8), and nothing was sent to
   Kobble.
   ![Sprocket after the shop bug](factory/runs/issue-613-product-bug-signal.png)
3. **Tests near the change**: `support-kobble.test.ts` and
   `retrospectives.test.ts`, 25 passed (post kind and mark, a 👍 for a match,
   scrubbing, sending off asks first, the route).

### Did not check

- **Sprocket sending on its own** (a Kobble step failing in front of it) and
  **sending switched off**: not clicked through. Staging them would have
  posted again on the real repo (see below); only the unit tests cover them.
- **The 👍 on a matching post and the scrubbing** were not seen in the product
  for the same reason; the board list the server returned did not yet show
  #615 either (cached), so the post's text as sent was not read. Tests cover both.
- The type check was not run by me (the factory's verify does).

### Needs the owner: a real issue was created while checking

The demo server's feedback board is **not** a stand-in: it is the real board of
`danielplan/software-factory-core`. My first journey therefore created a real,
public issue, **#615**, with a made-up bug ("the Build button does nothing").
It is a test post; please close or delete it. I have no way to do it from here
(`gh` is refused) and did not look for one. Journeys that send were stopped
after it for this reason. The feature check should have a stand-in for the
board (`standIns` in `packages/server/product.json` covers only the cards'
board), or any check of this card posts for real.

### Fixed while checking

Nothing.

### Later / Noticed

- The card said the split goes in `support-kobold.md`; the builder put it in a
  new `support-kobold-kobble.md` read together with it (`support.ts` `GUIDES`)
  and the docs name both files. Works; not written in the run file's decisions.
- Console on Home (before the change too, no dashboard file touched): React
  "`<button>` cannot be a descendant of `<button>`" in the closed Sprocket bar
  (`SprocketAsk` holds the Face's "Meet Sprocket" button).
- Sprocket volunteered "your builder is switched off" after the Kobble send,
  unrelated to the card.

## Knowledge base

Decision 0092 records the split (Kobble's problems go to its repo, the
product's stay signals), sending on its own, the switch, and its limits. The
feature pages (`sprocket.md`, `sprocket-window.md`, `feedback-board.md`,
`retrospectives.md`) were brought in line while building. Traps: two pages
(`sprocket.md`, the Sprocket guide) sat at their size limits, so the new text
went into `sprocket-window.md` and `support-kobold-kobble.md`; the core may
not import an extension, so the shared words check moved to `feedback/`.

## Later

- A core setting for "Kobble's problems go to its board by themselves", so
  Sprocket need not read Retrospectives' route.
