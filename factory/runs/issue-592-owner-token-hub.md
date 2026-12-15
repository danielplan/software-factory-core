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
