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
