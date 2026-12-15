# Card #592: The owner's assistant can press the hub's buttons

Card: https://github.com/danielplan/software-factory-core/issues/592

## Plan and checks

1. `answerRoute` (`app/hub/hub.ts`) asks `mayPress` (`app/presser.ts`) instead of
   the page header alone. Its reach names the factory folder of the project the
   command was started in (`opening`, passed by `start.ts`), else the first
   project on the list. The page header path is unchanged; `OWNER_ONLY` stays
   releases.
2. Check: `hub.test.ts`, "the owner's assistant presses the hub's buttons":
   no header or token 403, wrong token 403, the app token 403, the owner token 200.
3. Docs: one line in `docs/reference/features/projects.md` (the hub).

No new words, no migration (nothing a company must change by hand).

## Refactor review

Reviewed: the diff to `hub.ts` and `start.ts`, its callers (`answer` → `answerRoute`;
`startHub` is the only place that starts the hub server), `presser.ts`
(`mayPress`, reused as is, no second copy of the rule) and the tests.
Findings: none that change the work. The check is one rule in one place
(`presser.ts`); `ownerReach` is a small local helper with one caller, so it
stays in `hub.ts`. A hub with no project falls back to a folder under Kobble's
home, which holds no token, so only the page may press (same as before).
Checks: `hub.test.ts` and `hub-owner-token.test.ts` pass, type check, lint
and format clean.

## Result (check-feature)

**Built:** the hub's buttons (`add`, `start`, `stop`, `remove`) ask `mayPress`
(`presser.ts`), so the owner's assistant on this computer can press them with the
owner token; the page header path is unchanged; releases stay owner-only.
**How to try it:** `software-factory owner-token` in the project the command was
started in, then `POST /api/projects/add` with `Authorization: Bearer <token>`.

### Journeys

1. **An assistant wants to add a project without the token.** `POST /api/projects/add`
   with no header, then with `Bearer wrong`, against the copy's hub (port 20099).
   Happened: both 403 "Only the factory's page may."; the list stayed at three
   projects. `POST /api/projects/stop` with no auth: 403.
2. **The owner's assistant wants to add, start, stop and take a project off the
   list.** Owner token read from the demo project's factory (the same file
   `owner-token` prints). `add` of a new folder: 200, `{"id":"hubadd"}`, the list
   showed it; `start`, `stop`, `remove`: each 200; the list went back to three.
3. **Someone with the owner token wants to make a release.** `POST /api/releases`
   with the owner token: 403 (OWNER_ONLY unchanged).
4. **A person wants to use the hub's buttons on the page** (the screens around it).
   Opened the page, "Switch project", clicked Start on the stopped Notes project.
   Happened: `POST /api/projects/start` 200 through the page header, list
   refreshed, no new console errors from this card.
   ![the page after Start](factory/runs/issue-592-page-start.png)
5. Tests: `hub.test.ts` and `hub-owner-token.test.ts`, 11 pass.

Not tried: the app token on the hub (covered by the builder's test, 403); a
request from another computer (cannot be made here). No design to compare: the
card changes no screen and no words.

### Fixed while checking

Nothing.

### Later

- The page logs a React error on every load: a `<button>` inside a `<button>`
  in the Sprocket dock ("Meet Sprocket and the team" inside "Ask anything",
  `SprocketAsk`). Not from this card.

Knowledge base: a lesson in `several-projects.md` (the hub takes the first project's owner token; a failed hub test hangs until stopped).
